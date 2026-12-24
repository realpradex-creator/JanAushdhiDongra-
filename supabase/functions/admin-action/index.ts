// ============================================================================
// Supabase Edge Function: admin-action
// Protected admin workflow endpoint:
//   - Verifies JWT + active admin_users row + MFA aal2 (when mfa_required=true)
//   - Enforces strict order status state machine
//   - Records every sensitive action in immutable audit_logs
//   - Generates short-lived (120s) signed URLs for private prescription review
// Deploy: supabase functions deploy admin-action
// ============================================================================
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const CORS = {
  'Access-Control-Allow-Origin': 'https://realpradex-creator.github.io',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

const ALLOWED_TRANSITIONS: Record<string, string[]> = {
  pending_payment: ['payment_verification', 'cancelled', 'rejected'],
  payment_verification: ['prescription_review', 'confirmed', 'rejected', 'refund_pending'],
  prescription_review: ['confirmed', 'rejected', 'refund_pending'],
  confirmed: ['preparing', 'cancelled', 'refund_pending'],
  preparing: ['out_for_delivery', 'cancelled', 'refund_pending'],
  out_for_delivery: ['delivered', 'refund_pending'],
  delivered: ['refund_pending'],
  refund_pending: ['refunded'],
  rejected: ['refund_pending'],
  cancelled: ['refund_pending'],
  refunded: [],
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const authHeader = req.headers.get('Authorization') || '';
  if (!authHeader.startsWith('Bearer ')) return json({ error: 'Unauthorized' }, 401);
  const jwt = authHeader.slice(7);

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
  const adminClient = createClient(supabaseUrl, serviceKey);
  const userClient = createClient(supabaseUrl, anonKey, {
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });

  const { data: { user }, error: userErr } = await userClient.auth.getUser();
  if (userErr || !user) return json({ error: 'Invalid session' }, 401);

  const { data: adminRow } = await adminClient
    .from('admin_users')
    .select('*')
    .eq('user_id', user.id)
    .eq('is_active', true)
    .maybeSingle();
  if (!adminRow) return json({ error: 'Forbidden: admin access required' }, 403);

  // Decode AAL claim only after Supabase verified signature via getUser()
  const payload = JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
  if (adminRow.mfa_required && payload?.aal !== 'aal2') {
    return json({ error: 'MFA verification (AAL2) required for admin actions.' }, 403);
  }

  try {
    const body = await req.json();
    const { action, order_id, payment_id, prescription_id, next_status, reason, verified_amount } = body ?? {};

    if (action === 'verify_upi_payment') {
      const { data: pay } = await adminClient.from('payments').select('*').eq('id', payment_id).single();
      const { data: ord } = await adminClient.from('orders').select('*').eq('id', pay?.order_id).single();
      if (!pay || !ord) return json({ error: 'Payment or order not found' }, 404);
      const amt = Number(verified_amount);
      if (!Number.isFinite(amt) || Math.abs(amt - Number(pay.expected_amount)) > 0.01) {
        return json({ error: 'Verified bank receipt amount must match expected order total.' }, 400);
      }

      const targetStatus = ord.requires_prescription ? 'prescription_review' : 'confirmed';
      await adminClient.from('payments').update({
        status: 'verified',
        verified_amount: amt,
        verified_by: user.id,
        verified_at: new Date().toISOString(),
      }).eq('id', payment_id);

      await adminClient.from('orders').update({ status: targetStatus }).eq('id', ord.id);
      await adminClient.from('audit_logs').insert({
        actor_id: user.id,
        actor_role: adminRow.role,
        action: 'verify_upi_payment',
        entity_type: 'orders',
        entity_id: ord.id,
        old_data: { order_status: ord.status, payment_status: pay.status },
        new_data: { order_status: targetStatus, payment_status: 'verified', verified_amount: amt },
        reason: reason || 'Verified actual merchant bank receipt',
      });
      return json({ ok: true, order_status: targetStatus });
    }

    if (action === 'update_order_status') {
      const { data: ord } = await adminClient.from('orders').select('*').eq('id', order_id).single();
      if (!ord) return json({ error: 'Order not found' }, 404);
      const allowed = ALLOWED_TRANSITIONS[ord.status] || [];
      if (!allowed.includes(next_status)) {
        return json({ error: `Transition not allowed: ${ord.status} -> ${next_status}` }, 400);
      }
      if (['rejected', 'cancelled'].includes(next_status) && !String(reason || '').trim()) {
        return json({ error: 'A clear reason is required when rejecting or cancelling an order.' }, 400);
      }

      const patch: Record<string, unknown> = { status: next_status };
      if (next_status === 'rejected') patch.reject_reason = String(reason).trim();
      if (next_status === 'cancelled') patch.cancel_reason = String(reason).trim();

      await adminClient.from('orders').update(patch).eq('id', order_id);
      await adminClient.from('audit_logs').insert({
        actor_id: user.id,
        actor_role: adminRow.role,
        action: 'update_order_status',
        entity_type: 'orders',
        entity_id: order_id,
        old_data: { status: ord.status },
        new_data: patch,
        reason: reason || null,
      });
      return json({ ok: true, order_status: next_status });
    }

    if (action === 'get_prescription_signed_url') {
      if (!['owner', 'pharmacist'].includes(adminRow.role)) {
        return json({ error: 'Only owner or registered pharmacist can view prescriptions.' }, 403);
      }
      const { data: rx } = await adminClient
        .from('prescriptions')
        .select('id, storage_path, order_id')
        .eq('id', prescription_id)
        .single();
      if (!rx) return json({ error: 'Prescription not found' }, 404);

      const { data: signed, error: signErr } = await adminClient
        .storage
        .from('prescriptions')
        .createSignedUrl(rx.storage_path, 120); // 2-minute temporary URL
      if (signErr || !signed) return json({ error: 'Could not generate signed URL.' }, 500);

      await adminClient.from('audit_logs').insert({
        actor_id: user.id,
        actor_role: adminRow.role,
        action: 'view_prescription_signed_url',
        entity_type: 'prescriptions',
        entity_id: rx.id,
        reason: 'Clinical verification review',
      });
      return json({ signed_url: signed.signedUrl, expires_in_seconds: 120 });
    }

    return json({ error: `Unknown action: ${String(action)}` }, 400);
  } catch (err) {
    console.error('admin-action error', (err as Error)?.message);
    return json({ error: 'Admin action failed.' }, 500);
  }
});
