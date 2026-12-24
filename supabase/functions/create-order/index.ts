// ============================================================================
// Supabase Edge Function: create-order
// Authoritative SERVER-SIDE validation before creating any order:
//   1. Checks store_settings.online_orders_enabled & verified coordinates
//   2. Loads authoritative medicine prices, stock, Rx & restricted flags from DB
//   3. Blocks Schedule X / restricted products
//   4. Enforces configurable minimum subtotal (0 = no minimum; delivery added)
//   5. Enforces 5 km Haversine radius from verified shop GPS pin
//   6. Calculates fixed or distance-based delivery charge server-side
//   7. Deduplicates via client_request_id idempotency key
//   8. Returns opaque guest_tracking_token (stored only as SHA-256 hash)
// Deploy: supabase functions deploy create-order
// ============================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': 'https://realpradex-creator.github.io',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371.0;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return Math.round(R * 2 * Math.asin(Math.sqrt(a)) * 1000) / 1000;
}

async function sha256Hex(value: string): Promise<string> {
  const data = new TextEncoder().encode(value);
  const hash = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(hash)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, serviceKey);

  try {
    const body = await req.json();
    const {
      client_request_id,
      customer,
      address,
      items,
      consent_accepted,
      customer_note,
    } = body ?? {};

    if (!client_request_id || String(client_request_id).length < 8) {
      return json({ error: 'Invalid idempotency key.' }, 400);
    }
    if (!consent_accepted) {
      return json({ error: 'Checkout consent is required.' }, 400);
    }
    if (!customer?.full_name || !/^\+?[0-9]{10,13}$/.test(String(customer.phone || '').replace(/[\s-]/g, ''))) {
      return json({ error: 'Valid customer name and phone number are required.' }, 400);
    }
    if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
      return json({ error: 'Cart must contain 1 to 50 items.' }, 400);
    }

    // 1. Check store settings & operational readiness
    const { data: settings, error: setErr } = await supabase
      .from('store_settings')
      .select('*')
      .eq('id', 1)
      .single();
    if (setErr || !settings) return json({ error: 'Store settings unavailable.' }, 500);
    if (!settings.online_orders_enabled) {
      return json({ error: 'Online ordering is temporarily paused pending compliance & store verification.' }, 503);
    }
    if (settings.shop_lat == null || settings.shop_lng == null) {
      return json({ error: 'Store GPS coordinates are not configured yet.' }, 503);
    }
    if (!settings.merchant_upi_id || !settings.merchant_upi_verified) {
      return json({ error: 'Verified merchant UPI details are not configured yet.' }, 503);
    }

    // 2. Idempotency check (prevent duplicate orders on double click / retry)
    const { data: existingOrder } = await supabase
      .from('orders')
      .select('id, order_number, status, subtotal, delivery_fee, total_amount, distance_km, requires_prescription')
      .eq('client_request_id', String(client_request_id))
      .maybeSingle();
    if (existingOrder) return json({ order: existingOrder, duplicate: true }, 200);

    // 3. Authoritative 5 km geolocation radius check
    const lat = Number(address?.latitude);
    const lng = Number(address?.longitude);
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return json({ error: 'Valid delivery GPS location (latitude/longitude) is required to verify the 5 km service area.' }, 400);
    }
    if (!address?.line1 || !/^[0-9]{6}$/.test(String(address?.pincode || ''))) {
      return json({ error: 'Complete street address and 6-digit PIN code are required.' }, 400);
    }
    const distanceKm = haversineKm(settings.shop_lat, settings.shop_lng, lat, lng);
    if (distanceKm > Number(settings.max_delivery_km)) {
      return json({
        error: `Delivery is available only within ${settings.max_delivery_km} km of the shop. Your pin is ${distanceKm.toFixed(2)} km away.`,
        distance_km: distanceKm,
      }, 422);
    }

    // 4. Authoritative medicine lookup (NEVER trust client price, stock, or Rx flag)
    const requestedCodes = items.map((it: { drug_code?: string }) => String(it.drug_code || '').trim());
    const { data: dbMeds, error: medErr } = await supabase
      .from('medicines')
      .select('*')
      .in('drug_code', requestedCodes)
      .eq('is_archived', false);
    if (medErr || !dbMeds) return json({ error: 'Failed to load catalog.' }, 500);

    const medMap = new Map(dbMeds.map((m) => [m.drug_code, m]));
    let subtotal = 0;
    let requiresRx = false;
    const verifiedItems: Array<Record<string, unknown>> = [];

    for (const reqItem of items) {
      const code = String(reqItem.drug_code || '').trim();
      const qty = Math.floor(Number(reqItem.quantity));
      if (!Number.isInteger(qty) || qty < 1 || qty > 50) {
        return json({ error: `Invalid quantity for ${code}.` }, 400);
      }
      const med = medMap.get(code);
      if (!med) return json({ error: `Product not found or archived: ${code}` }, 400);
      if (!med.online_order_allowed || ['X', 'NDPS', 'NARCOTIC'].includes(String(med.schedule_class).toUpperCase())) {
        return json({ error: `Product ${med.name} is restricted from online ordering.` }, 422);
      }
      if (!med.in_stock) {
        return json({ error: `${med.name} is currently out of stock.` }, 422);
      }
      if (med.stock_qty > 0 && qty > med.stock_qty) {
        return json({ error: `Only ${med.stock_qty} unit(s) available for ${med.name}.` }, 422);
      }
      const unitPrice = Number(med.selling_price);
      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      subtotal = Math.round((subtotal + lineTotal) * 100) / 100;
      if (med.prescription_required) requiresRx = true;

      verifiedItems.push({
        medicine_id: med.id,
        drug_code: med.drug_code,
        name: med.name,
        composition: med.composition,
        pack_size: med.pack_size,
        unit_mrp: Number(med.mrp),
        unit_price: unitPrice,
        quantity: qty,
        line_total: lineTotal,
        prescription_required: Boolean(med.prescription_required),
        is_returnable: Boolean(med.is_returnable),
      });
    }

    // 5. Enforce configurable minimum subtotal before delivery fee (0 = no minimum order)
    const minOrderSubtotal = Number(settings.min_order_subtotal || 0);
    if (minOrderSubtotal > 0 && subtotal < minOrderSubtotal) {
      return json({
        error: `Minimum order value is ₹${minOrderSubtotal} (before delivery charge). Current subtotal: ₹${subtotal.toFixed(2)}.`,
      }, 422);
    }

    // 6. Authoritative delivery fee calculation
    let deliveryFee = Number(settings.delivery_fixed_fee);
    if (settings.delivery_mode === 'distance') {
      const extraKm = Math.max(0, Math.ceil(distanceKm - Number(settings.delivery_base_km)));
      deliveryFee = Math.min(
        Number(settings.delivery_max_fee),
        Number(settings.delivery_base_fee) + extraKm * Number(settings.delivery_per_km_fee)
      );
    }
    deliveryFee = Math.round(deliveryFee * 100) / 100;
    const totalAmount = Math.round((subtotal + deliveryFee) * 100) / 100;

    // 7. Resolve authenticated user (optional) or create guest customer
    let authUserId: string | null = null;
    const authHeader = req.headers.get('Authorization');
    if (authHeader?.startsWith('Bearer ')) {
      const { data: userData } = await supabase.auth.getUser(authHeader.slice(7));
      authUserId = userData?.user?.id ?? null;
    }

    const cleanPhone = String(customer.phone).replace(/[\s-]/g, '');
    const { data: custRow, error: custErr } = await supabase
      .from('customers')
      .insert({
        auth_user_id: authUserId,
        is_guest: !authUserId,
        full_name: String(customer.full_name).trim().slice(0, 120),
        phone: cleanPhone,
        email: customer.email ? String(customer.email).trim().slice(0, 180) : null,
      })
      .select('id')
      .single();
    if (custErr || !custRow) return json({ error: 'Could not save customer record.' }, 500);

    const { data: addrRow } = await supabase
      .from('addresses')
      .insert({
        customer_id: custRow.id,
        label: String(address.label || 'Delivery').slice(0, 40),
        line1: String(address.line1).trim().slice(0, 260),
        landmark: address.landmark ? String(address.landmark).trim().slice(0, 140) : null,
        village_city: String(address.village_city || 'Dongra Ahir').slice(0, 100),
        district: String(address.district || 'Mahendragarh').slice(0, 100),
        state: String(address.state || 'Haryana').slice(0, 60),
        pincode: String(address.pincode),
        latitude: lat,
        longitude: lng,
        calculated_distance_km: distanceKm,
        is_serviceable: true,
      })
      .select('id')
      .single();

    // 8. Generate order number & opaque guest tracking token (hashed in DB)
    const orderNumber = `PMBJK-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
    const rawTrackingToken = crypto.randomUUID() + crypto.randomUUID().replace(/-/g, '');
    const trackingHash = await sha256Hex(rawTrackingToken);

    const { data: orderRow, error: ordErr } = await supabase
      .from('orders')
      .insert({
        order_number: orderNumber,
        client_request_id: String(client_request_id),
        customer_id: custRow.id,
        address_id: addrRow?.id ?? null,
        shipping_address_snap: {
          line1: String(address.line1).trim(),
          landmark: address.landmark || '',
          village_city: address.village_city || 'Dongra Ahir',
          district: address.district || 'Mahendragarh',
          state: address.state || 'Haryana',
          pincode: String(address.pincode),
          distance_km: distanceKm,
        },
        status: 'pending_payment',
        subtotal,
        delivery_fee: deliveryFee,
        total_amount: totalAmount,
        distance_km: distanceKm,
        requires_prescription: requiresRx,
        checkout_consent_at: new Date().toISOString(),
        guest_tracking_hash: trackingHash,
        customer_note: customer_note ? String(customer_note).trim().slice(0, 500) : null,
      })
      .select('*')
      .single();

    if (ordErr || !orderRow) return json({ error: 'Failed to create order.' }, 500);

    await supabase.from('order_items').insert(
      verifiedItems.map((vi) => ({ ...vi, order_id: orderRow.id }))
    );

    await supabase.from('payments').insert({
      order_id: orderRow.id,
      method: 'merchant_upi_manual',
      status: 'pending',
      expected_amount: totalAmount,
    });

    await supabase.from('delivery').insert({
      order_id: orderRow.id,
      distance_km: distanceKm,
      delivery_fee: deliveryFee,
      status: 'pending',
    });

    return json({
      order: {
        id: orderRow.id,
        order_number: orderRow.order_number,
        status: orderRow.status,
        subtotal,
        delivery_fee: deliveryFee,
        total_amount: totalAmount,
        distance_km: distanceKm,
        requires_prescription: requiresRx,
      },
      payment_instructions: {
        method: 'merchant_upi_manual',
        upi_id: settings.merchant_upi_id,
        upi_name: settings.merchant_upi_name,
        note: 'Order stays Pending Payment until store verifies actual bank/merchant receipt.',
      },
      guest_tracking_token: rawTrackingToken,
    }, 201);
  } catch (err) {
    console.error('create-order error', (err as Error)?.message);
    return json({ error: 'Unexpected error while creating order.' }, 500);
  }
});
