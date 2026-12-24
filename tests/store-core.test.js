#!/usr/bin/env node
/**
 * Automated Unit Tests for Jan Aushadhi Dongra Ahir E-Commerce Core Rules
 * Run: node tests/store-core.test.js
 */
const assert = require('assert');
const JAStore = require('../js/store-core.js');

const products = new Map([
  ['p1', { id: 'p1', drugCode: 'PMBI-220', name: 'Calcium + D3', category: 'Vitamins', price: 250, mrp: 400, inStock: true, prescriptionRequired: false, schedule: 'OTC' }],
  ['p2', { id: 'p2', drugCode: 'PMBI-39', name: 'Amoxyclav 625', category: 'Antibiotics', price: 300, mrp: 500, inStock: true, prescriptionRequired: true, schedule: 'H' }],
  ['p3', { id: 'p3', drugCode: 'RETAIL-ARB', name: 'Aurthot Rib Belt', category: 'Ortho & Supports', price: 350, mrp: 624, inStock: true, prescriptionRequired: false, schedule: 'Ortho' }],
  ['px', { id: 'px', drugCode: 'TEST-X', name: 'Controlled Item', category: 'Other', price: 600, mrp: 700, inStock: true, prescriptionRequired: true, schedule: 'X' }],
]);

// Test coordinates (synthetic test fixture ONLY — NOT the store's real GPS pin)
const ecoTest = {
  onlineOrdersEnabled: true,
  minOrderSubtotal: 500,
  maxDeliveryKm: 5,
  codEnabled: false,
  deliveryMode: 'distance',
  deliveryBaseKm: 2,
  deliveryBaseFee: 20,
  deliveryPerKmFee: 10,
  deliveryMaxFee: 80,
  shopLat: 28.0000,
  shopLng: 76.0000,
};

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`PASS: ${name}`);
}

test('Haversine distance at same point is 0 km', () => {
  assert.strictEqual(JAStore.haversineKm(28.0, 76.0, 28.0, 76.0), 0);
});

test('Haversine distance ~4.45 km is serviceable', () => {
  const d = JAStore.haversineKm(28.0, 76.0, 28.04, 76.0);
  assert.ok(d > 4.0 && d < 5.0, `Expected ~4.45 km, got ${d}`);
  const ev = JAStore.evaluateCart([{ id: 'p1', qty: 2 }], products, ecoTest, d);
  assert.strictEqual(ev.areaStatus, 'serviceable');
  assert.strictEqual(ev.canSubmitToBackend, true);
});

test('Haversine distance >5 km is rejected as out_of_area', () => {
  const d = JAStore.haversineKm(28.0, 76.0, 28.05, 76.0);
  assert.ok(d > 5.0, `Expected >5 km, got ${d}`);
  const ev = JAStore.evaluateCart([{ id: 'p1', qty: 2 }], products, ecoTest, d);
  assert.strictEqual(ev.areaStatus, 'out_of_area');
  assert.strictEqual(ev.canSubmitToBackend, false);
});

test('₹500 minimum subtotal is checked BEFORE delivery fee', () => {
  const ev = JAStore.evaluateCart([{ id: 'p1', qty: 1 }], products, { ...ecoTest, deliveryMode: 'fixed', deliveryFixedFee: 300 }, 1.0);
  assert.strictEqual(ev.subtotal, 250);
  assert.strictEqual(ev.total, 550);
  assert.strictEqual(ev.meetsMinimum, false);
  assert.strictEqual(ev.remainingForMin, 250);
  assert.strictEqual(ev.canSubmitToBackend, false);
});

test('Exactly ₹500 subtotal passes minimum order check', () => {
  const ev = JAStore.evaluateCart([{ id: 'p1', qty: 2 }], products, ecoTest, 1.5);
  assert.strictEqual(ev.subtotal, 500);
  assert.strictEqual(ev.meetsMinimum, true);
  assert.strictEqual(ev.deliveryFee, 20);
  assert.strictEqual(ev.total, 520);
  assert.strictEqual(ev.codAllowed, false);
});

test('No minimum order (minOrderSubtotal: 0) allows small order with delivery fee added', () => {
  const noMinCfg = { ...ecoTest, minOrderSubtotal: 0, deliveryMode: 'fixed', deliveryFixedFee: 30 };
  const ev = JAStore.evaluateCart([{ id: 'p1', qty: 1 }], products, noMinCfg, 1.5);
  assert.strictEqual(ev.minSubtotal, 0);
  assert.strictEqual(ev.subtotal, 250);
  assert.strictEqual(ev.deliveryFee, 30);
  assert.strictEqual(ev.total, 280);
  assert.strictEqual(ev.meetsMinimum, true);
  assert.strictEqual(ev.remainingForMin, 0);
  assert.strictEqual(ev.canSubmitToBackend, true);
});

test('Distance-based delivery charge scales correctly above baseKm', () => {
  assert.strictEqual(JAStore.calculateDeliveryFee(1.8, ecoTest).fee, 20);
  assert.strictEqual(JAStore.calculateDeliveryFee(2.1, ecoTest).fee, 30);
  assert.strictEqual(JAStore.calculateDeliveryFee(4.9, ecoTest).fee, 50);
});

test('Fixed delivery charge mode applies flat fee', () => {
  const fixed = { ...ecoTest, deliveryMode: 'fixed', deliveryFixedFee: 35 };
  assert.strictEqual(JAStore.calculateDeliveryFee(4.2, fixed).fee, 35);
});

test('Safety gate blocks submission when onlineOrdersEnabled is false', () => {
  const ev = JAStore.evaluateCart([{ id: 'p1', qty: 2 }], products, { ...ecoTest, onlineOrdersEnabled: false }, 1.0);
  assert.strictEqual(ev.canSubmitToBackend, false);
});

test('Schedule X / controlled product is blocked from online cart', () => {
  const ev = JAStore.evaluateCart([{ id: 'px', qty: 1 }], products, ecoTest, 1.0);
  assert.strictEqual(ev.blockedItems.length, 1);
  assert.strictEqual(ev.canSubmitToBackend, false);
});

test('Rx flag activates only when prescription medicine is present', () => {
  const otcOnly = JAStore.evaluateCart([{ id: 'p1', qty: 2 }], products, ecoTest, 1.0);
  const withRx = JAStore.evaluateCart([{ id: 'p1', qty: 1 }, { id: 'p2', qty: 1 }], products, ecoTest, 1.0);
  assert.strictEqual(otcOnly.requiresPrescription, false);
  assert.strictEqual(withRx.requiresPrescription, true);
});

test('Returnability distinguishes non-medicine vs medicine', () => {
  assert.strictEqual(JAStore.isReturnableNonMedicine(products.get('p3')), true);
  assert.strictEqual(JAStore.isReturnableNonMedicine(products.get('p2')), false);
  assert.strictEqual(JAStore.isReturnableNonMedicine(products.get('p1')), false);
});

test('All 11 required order lifecycle states exist', () => {
  const expected = [
    'pending_payment', 'payment_verification', 'prescription_review',
    'confirmed', 'preparing', 'out_for_delivery', 'delivered',
    'rejected', 'cancelled', 'refund_pending', 'refunded',
  ];
  for (const s of expected) assert.ok(JAStore.ORDER_STATUSES[s], `Missing state: ${s}`);
});

console.log(`\nALL ${passed} TESTS PASSED!`);
