# Online Pharmacy E-Commerce Setup Guide (PMBJK23694 — Dongra Ahir)

This repository keeps your **free GitHub Pages URL**:
`https://realpradex-creator.github.io/JanAushdhiDongra-/`

Because GitHub Pages only hosts static files, **server-side order validation, private prescription storage, authentication, audit logs, and secure admin actions** are powered by **Supabase** (free tier available for starting).

> **CRITICAL SAFETY GATE:** By default, `onlineOrdersEnabled` in `data/config.json` and `store_settings.online_orders_enabled` in PostgreSQL are set to **`false`**. Do **NOT** flip this to `true` until **every legal, licensing, GPS, merchant UPI, and security step below** is completed and verified.

---

## 1. Create Your Supabase Project
1. Sign up at https://supabase.com and create a new project in the **Mumbai (`ap-south-1`)** region.
2. Copy your **Project URL** and **public `anon` key** from **Settings → API**.
3. **NEVER** copy `service_role` key into GitHub, `js/`, `data/config.json`, or any frontend file.

## 2. Run Database Migrations (in SQL Editor or Supabase CLI)
Run these 3 files **in exact order**:
1. `supabase/migrations/001_initial_schema.sql` — creates all 14 normalized tables, constraints, indexes, Haversine distance function, MFA-aware admin checks, and strict RLS policies.
2. `supabase/migrations/002_storage_policies.sql` — creates the strictly **private** `prescriptions` storage bucket (max 10 MB, JPG/PNG/WEBP/PDF) with folder-scoped RLS.
3. `supabase/migrations/003_seed_from_existing.sql` — imports all 16 categories and 76 existing products from `data/products.json` (zero fake orders or fake reviews).

## 3. Configure Shop GPS, Delivery Pricing & Verified Merchant UPI
Inside Supabase **Table Editor → `store_settings`** (row `id = 1`):
- Set exact `shop_lat` and `shop_lng` from your physical store pin on Google Maps (Shop No. 62, Near Dongra Chowk, Dongra Ahir).
- Set `delivery_mode`: `'fixed'` (uses `delivery_fixed_fee`) or `'distance'` (uses `delivery_base_km`, `delivery_base_fee`, `delivery_per_km_fee`, `delivery_max_fee`).
- Confirm `min_order_subtotal = 0.00` (no minimum order; extra delivery charge added), `max_delivery_km = 5.00`, `cod_enabled = false`.
- Enter **ONLY your verified business/merchant UPI ID** in `merchant_upi_id` and `merchant_upi_name`, then mark `merchant_upi_verified = true`. Do **not** hardcode a personal UPI ID or upload a fake QR.

## 4. Deploy Server-Side Edge Functions
Using Supabase CLI locally:
```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase functions deploy create-order
supabase functions deploy admin-action
```
*(Supabase automatically injects `SUPABASE_URL`, `SUPABASE_ANON_KEY`, and `SUPABASE_SERVICE_ROLE_KEY` securely inside the Edge Function runtime — never in GitHub!)*

## 5. Create Owner Admin Account & Enable MFA
1. In **Authentication → Users**, create the store owner account (e.g. `janaushadhidongra@gmail.com`).
2. Enroll **TOTP MFA** (Google Authenticator / Authy) for that admin user so JWT reaches `aal2`.
3. Insert their UUID into `public.admin_users`:
   ```sql
   insert into public.admin_users (user_id, role, full_name, mfa_required, is_active)
   values ('YOUR_AUTH_USER_UUID', 'owner', 'Sarla Yadav', true, true);
   ```

## 6. Optional: Mobile OTP Login
Enable **Authentication → Providers → Phone** in Supabase and connect an approved Indian SMS provider (DLT-registered MSG91 / Twilio / etc.). Until configured, Checkout safely operates with Guest Checkout.

## 7. Connect Frontend (Public Keys Only)
Update `js/supabase-config.js` (or `data/config.json` → `ecommerce`):
- `url`: `https://YOUR_PROJECT_REF.supabase.co`
- `anonKey`: your **public `anon` key**
- Commit & push to `main` — GitHub Pages automatically redeploys!

## 8. Indian Pharmacy Legal & Compliance Checklist (Mandatory Before Go-Live)
Before enabling `online_orders_enabled = true`:
- [ ] Verify with **FDA Haryana / Mahendergarh Licensing Authority** and a qualified legal/compliance advisor whether your Form 20 (`RLF20HR2026003684`) & Form 21 (`RLF21HR2026003667`) permit local online/home-delivery ordering and prescription recordkeeping workflows.
- [ ] Verify compliance with the **Drugs and Cosmetics Act, 1940 & Rules, 1945**, **Consumer Protection (E-Commerce) Rules, 2020**, and **Digital Personal Data Protection Act, 2023**.
- [ ] Confirm **PMBI** guidelines for online promotion/pricing of PMBJK23694 products.
- [ ] Do **NOT** integrate an automated payment gateway until the gateway explicitly approves this pharmacy business in writing.
- [ ] Upload verified PDF copies of Drug Licenses & Pharmacist Registration Certificate before marking them `available: true` in `data/config.json`.
- [ ] Configure automated **Supabase database backups** and test restoring a backup.

## 9. Automated Unit Tests
Run locally anytime (requires Node.js):
```bash
node tests/store-core.test.js
```
Tests verify Haversine 5 km boundary, no-minimum-order default (and configurable minimum subtotal), fixed & distance-based delivery fees, Schedule X/restricted block, Rx flagging, non-medicine 3-day returnability, and zero COD enforcement.
