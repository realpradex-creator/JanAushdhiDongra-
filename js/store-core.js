/* ==========================================================================
   Jan Aushadhi Kendra Dongra Ahir — Shared E-Commerce Core
   Cart state, configurable min order (default: none), ~5 km Haversine radius, delivery fee calculator,
   11-state order flow labels, and safe Supabase integration helper.
   Works both in Browser (window.JAStore) and Node.js (module.exports) for tests.
   ========================================================================== */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.JAStore = factory();
  }
})(typeof window !== 'undefined' ? window : globalThis, function () {
  const CART_KEY = 'ja_cart_v1';
  const LANG_KEY = 'ja_lang';

  const DEFAULT_ECO = {
    onlineOrdersEnabled: false,
    minOrderSubtotal: 0,
    maxDeliveryKm: 5,
    codEnabled: false,
    deliveryMode: 'fixed',
    deliveryFixedFee: 30,
    deliveryBaseKm: 2,
    deliveryBaseFee: 20,
    deliveryPerKmFee: 10,
    deliveryMaxFee: 80,
    shopLat: null,
    shopLng: null,
    merchantUpiId: '',
    merchantUpiName: '',
    supabaseUrl: '',
    supabaseAnonKey: '',
    nonMedicineReturnDays: 3,
  };

  const ORDER_STATUSES = {
    pending_payment:      { hi: 'भुगतान लंबित (Pending Payment)', en: 'Pending Payment', step: 1, tone: 'amber' },
    payment_verification: { hi: 'भुगतान सत्यापन (Verifying Receipt)', en: 'Payment Verification', step: 2, tone: 'blue' },
    prescription_review:  { hi: 'पर्चा समीक्षा (Prescription Review)', en: 'Prescription Review', step: 3, tone: 'blue' },
    confirmed:            { hi: 'ऑर्डर कन्फर्म (Confirmed)', en: 'Confirmed', step: 4, tone: 'green' },
    preparing:            { hi: 'पैक हो रहा है (Preparing)', en: 'Preparing', step: 5, tone: 'green' },
    out_for_delivery:     { hi: 'डिलीवरी हेतु निकला (Out for Delivery)', en: 'Out for Delivery', step: 6, tone: 'green' },
    delivered:            { hi: 'डिलीवर हो गया (Delivered)', en: 'Delivered', step: 7, tone: 'green' },
    rejected:             { hi: 'अस्वीकृत (Rejected)', en: 'Rejected', step: 0, tone: 'red' },
    cancelled:            { hi: 'रद्द (Cancelled)', en: 'Cancelled', step: 0, tone: 'red' },
    refund_pending:       { hi: 'रिफंड लंबित (Refund Pending)', en: 'Refund Pending', step: 0, tone: 'amber' },
    refunded:             { hi: 'रिफंड पूर्ण (Refunded)', en: 'Refunded', step: 0, tone: 'info' },
  };

  function haversineKm(lat1, lng1, lat2, lng2) {
    if (![lat1, lng1, lat2, lng2].every((v) => typeof v === 'number' && Number.isFinite(v))) {
      return null;
    }
    const R = 6371.0;
    const toRad = (deg) => (deg * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return Math.round(R * 2 * Math.asin(Math.sqrt(a)) * 1000) / 1000;
  }

  function calculateDeliveryFee(distanceKm, ecoCfg) {
    const eco = { ...DEFAULT_ECO, ...(ecoCfg || {}) };
    if (eco.deliveryMode === 'distance') {
      if (distanceKm == null || !Number.isFinite(distanceKm)) {
        return { known: false, fee: Number(eco.deliveryBaseFee) };
      }
      const extraKm = Math.max(0, Math.ceil(distanceKm - Number(eco.deliveryBaseKm)));
      const fee = Math.min(
        Number(eco.deliveryMaxFee),
        Number(eco.deliveryBaseFee) + extraKm * Number(eco.deliveryPerKmFee)
      );
      return { known: true, fee: Math.round(fee * 100) / 100 };
    }
    return { known: true, fee: Math.round(Number(eco.deliveryFixedFee) * 100) / 100 };
  }

  function isRestrictedProduct(p) {
    if (!p) return false;
    const sched = String(p.schedule || '').toUpperCase();
    return p.onlineOrderAllowed === false || ['X', 'NDPS', 'NARCOTIC'].includes(sched);
  }

  function isReturnableNonMedicine(p) {
    if (!p) return false;
    if (typeof p.isReturnable === 'boolean') return p.isReturnable;
    const nonMedCats = ['Baby & Adult Care', 'Ortho & Supports', 'Medical Devices', 'Personal Care'];
    return nonMedCats.includes(p.category) && !p.prescriptionRequired;
  }

  function evaluateCart(cartItems, productsById, ecoCfg, distanceKm) {
    const eco = { ...DEFAULT_ECO, ...(ecoCfg || {}) };
    const lines = [];
    let subtotal = 0;
    let totalMrp = 0;
    let requiresPrescription = false;
    const blockedItems = [];

    for (const ci of cartItems || []) {
      const prod = productsById instanceof Map ? productsById.get(ci.id) : productsById[ci.id];
      if (!prod) continue;
      const qty = Math.max(1, Math.min(50, Math.floor(Number(ci.qty) || 1)));
      const unitPrice = Number(prod.price) || 0;
      const unitMrp = Math.max(unitPrice, Number(prod.mrp) || unitPrice);
      const lineTotal = Math.round(unitPrice * qty * 100) / 100;
      const restricted = isRestrictedProduct(prod);
      if (restricted) blockedItems.push(prod.name);
      if (prod.prescriptionRequired) requiresPrescription = true;
      subtotal = Math.round((subtotal + lineTotal) * 100) / 100;
      totalMrp = Math.round((totalMrp + unitMrp * qty) * 100) / 100;
      lines.push({
        id: prod.id,
        drugCode: prod.drugCode,
        name: prod.name,
        nameHi: prod.nameHi || prod.name,
        composition: prod.composition || '',
        packSize: prod.packSize || '',
        category: prod.category || '',
        image: prod.image || 'assets/prod-tablets.svg',
        unitPrice,
        unitMrp,
        qty,
        lineTotal,
        inStock: prod.inStock !== false,
        prescriptionRequired: Boolean(prod.prescriptionRequired),
        schedule: prod.schedule || 'OTC',
        isReturnable: isReturnableNonMedicine(prod),
        restricted,
      });
    }

    const rawMin = eco.minOrderSubtotal == null ? 0 : Number(eco.minOrderSubtotal);
    const minSubtotal = Number.isFinite(rawMin) && rawMin > 0 ? rawMin : 0;
    const maxKm = Number(eco.maxDeliveryKm) || 5;
    const meetsMinimum = minSubtotal <= 0 ? subtotal > 0 : subtotal >= minSubtotal;
    const remainingForMin = minSubtotal <= 0 ? 0 : Math.max(0, Math.round((minSubtotal - subtotal) * 100) / 100);
    const hasOutOfStock = lines.some((l) => !l.inStock);

    let areaStatus = 'location_required';
    if (eco.shopLat == null || eco.shopLng == null) {
      areaStatus = 'shop_pin_unconfigured';
    } else if (distanceKm != null && Number.isFinite(distanceKm)) {
      areaStatus = distanceKm <= maxKm ? 'serviceable' : 'out_of_area';
    }

    const deliv = calculateDeliveryFee(distanceKm, eco);
    const deliveryFee = deliv.fee;
    const total = Math.round((subtotal + deliveryFee) * 100) / 100;

    return {
      lines,
      itemCount: lines.reduce((s, l) => s + l.qty, 0),
      subtotal,
      totalMrp,
      estimatedSavings: Math.max(0, Math.round((totalMrp - subtotal) * 100) / 100),
      minSubtotal,
      meetsMinimum,
      remainingForMin,
      maxKm,
      distanceKm: distanceKm ?? null,
      areaStatus,
      deliveryFee,
      deliveryFeeKnown: deliv.known,
      total,
      requiresPrescription,
      blockedItems,
      hasOutOfStock,
      codAllowed: false,
      canSubmitToBackend:
        lines.length > 0 &&
        meetsMinimum &&
        blockedItems.length === 0 &&
        !hasOutOfStock &&
        areaStatus === 'serviceable' &&
        Boolean(eco.onlineOrdersEnabled),
    };
  }

  function hasLocalStorage() {
    try { return typeof localStorage !== 'undefined'; } catch { return false; }
  }

  function getCart() {
    if (!hasLocalStorage()) return [];
    try {
      const raw = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
      return Array.isArray(raw) ? raw.filter((x) => x && x.id && Number(x.qty) > 0) : [];
    } catch {
      return [];
    }
  }

  function saveCart(items) {
    if (!hasLocalStorage()) return;
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    syncCartBadge();
  }

  function addToCart(productId, qty = 1) {
    const items = getCart();
    const existing = items.find((x) => x.id === productId);
    const addQty = Math.max(1, Math.min(50, Math.floor(Number(qty) || 1)));
    if (existing) {
      existing.qty = Math.min(50, existing.qty + addQty);
    } else {
      items.push({ id: productId, qty: addQty });
    }
    saveCart(items);
    return items;
  }

  function updateCartQty(productId, qty) {
    const n = Math.floor(Number(qty) || 0);
    let items = getCart();
    if (n <= 0) {
      items = items.filter((x) => x.id !== productId);
    } else {
      const ex = items.find((x) => x.id === productId);
      if (ex) ex.qty = Math.min(50, n);
    }
    saveCart(items);
    return items;
  }

  function removeFromCart(productId) {
    return updateCartQty(productId, 0);
  }

  function clearCart() {
    saveCart([]);
  }

  function getCartCount() {
    return getCart().reduce((s, x) => s + (Number(x.qty) || 0), 0);
  }

  function syncCartBadge() {
    if (typeof document === 'undefined') return;
    const count = getCartCount();
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      el.textContent = String(count);
      el.hidden = count === 0;
    });
  }

  function getLang() {
    if (!hasLocalStorage()) return 'hi';
    return localStorage.getItem(LANG_KEY) || 'hi';
  }

  function getSupabaseConfig(cfg) {
    const winCfg = (typeof window !== 'undefined' && window.JA_SUPABASE_CONFIG) || {};
    const eco = cfg?.ecommerce || {};
    const url = String(winCfg.url || eco.supabaseUrl || '').trim().replace(/\/$/, '');
    const anonKey = String(
      winCfg.publishableKey || winCfg.anonKey || eco.supabasePublishableKey || eco.supabaseAnonKey || ''
    ).trim();
    return {
      url,
      anonKey,
      publishableKey: anonKey,
      configured: Boolean(url && anonKey && /^https:\/\//.test(url)),
    };
  }

  function esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtRs(val) {
    const n = Number(val) || 0;
    return `₹${n.toFixed(n % 1 === 0 ? 0 : 2)}`;
  }

  async function loadStoreData() {
    const [cfgRes, prodRes] = await Promise.all([
      fetch('data/config.json', { cache: 'no-store' }),
      fetch('data/products.json', { cache: 'no-store' }),
    ]);
    const config = await cfgRes.json();
    const products = await prodRes.json();
    const productsById = new Map(products.map((p) => [p.id, p]));
    return { config, products, productsById };
  }

  return {
    DEFAULT_ECO,
    ORDER_STATUSES,
    haversineKm,
    calculateDeliveryFee,
    isRestrictedProduct,
    isReturnableNonMedicine,
    evaluateCart,
    getCart,
    saveCart,
    addToCart,
    updateCartQty,
    removeFromCart,
    clearCart,
    getCartCount,
    syncCartBadge,
    getLang,
    getSupabaseConfig,
    esc,
    fmtRs,
    loadStoreData,
  };
});
