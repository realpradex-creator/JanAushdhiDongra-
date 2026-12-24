-- ============================================================================
-- Pradhan Mantri Bhartiya Jan Aushadhi Kendra — Dongra Ahir (PMBJK 23694)
-- Migration 001: Core Pharmacy E-Commerce Schema, Constraints, Indexes & RLS
-- Target: Supabase PostgreSQL 15+
-- SECURITY: Zero secrets here. RLS enabled on EVERY sensitive table.
-- ============================================================================

create extension if not exists pgcrypto;
create extension if not exists pg_trgm;

-- ----------------------------------------------------------------------------
-- 1. ENUM / DOMAIN CHECKS (Explicit State Machines)
-- ----------------------------------------------------------------------------
do $$ begin
  create type public.order_status as enum (
    'pending_payment',
    'payment_verification',
    'prescription_review',
    'confirmed',
    'preparing',
    'out_for_delivery',
    'delivered',
    'rejected',
    'cancelled',
    'refund_pending',
    'refunded'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.payment_status as enum (
    'pending',
    'submitted_for_verification',
    'verified',
    'rejected',
    'refund_pending',
    'refunded'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type public.admin_role as enum ('owner', 'pharmacist', 'staff');
exception when duplicate_object then null; end $$;

-- ----------------------------------------------------------------------------
-- 2. UTILITY FUNCTIONS
-- ----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Server-side Haversine great-circle distance in kilometers
create or replace function public.haversine_km(
  lat1 double precision,
  lng1 double precision,
  lat2 double precision,
  lng2 double precision
) returns numeric language sql immutable as $$
  select round((
    6371.0 * 2.0 * asin(sqrt(
      power(sin(radians(lat2 - lat1) / 2.0), 2) +
      cos(radians(lat1)) * cos(radians(lat2)) *
      power(sin(radians(lng2 - lng1) / 2.0), 2)
    ))
  )::numeric, 3);
$$;

-- ----------------------------------------------------------------------------
-- 3. CORE TABLES
-- ----------------------------------------------------------------------------
create table if not exists public.store_settings (
  id                     smallint primary key default 1 check (id = 1),
  store_name_en          text not null default 'Pradhan Mantri Bhartiya Jan Aushadhi Kendra',
  store_name_hi          text not null default 'प्रधानमंत्री भारतीय जनऔषधि केंद्र',
  pmbjk_code             text not null default 'PMBJK23694',
  phone                  text not null default '+91-7703935931',
  email                  text not null default 'janaushadhidongra@gmail.com',
  address_en             text not null default 'Shop No. 62, Near Dongra Chowk, Narnaul Road, Village Dongra Ahir, Tehsil Kanina, Mahendragarh, Haryana - 123021',
  shop_lat               double precision check (shop_lat between -90 and 90),
  shop_lng               double precision check (shop_lng between -180 and 180),
  max_delivery_km        numeric(5,2) not null default 5.00 check (max_delivery_km > 0 and max_delivery_km <= 5.00),
  min_order_subtotal     numeric(10,2) not null default 0.00 check (min_order_subtotal >= 0.00),
  cod_enabled            boolean not null default false check (cod_enabled = false),
  delivery_mode          text not null default 'fixed' check (delivery_mode in ('fixed', 'distance')),
  delivery_fixed_fee     numeric(10,2) not null default 30.00 check (delivery_fixed_fee >= 0),
  delivery_base_km       numeric(5,2) not null default 2.00 check (delivery_base_km >= 0),
  delivery_base_fee      numeric(10,2) not null default 20.00 check (delivery_base_fee >= 0),
  delivery_per_km_fee    numeric(10,2) not null default 10.00 check (delivery_per_km_fee >= 0),
  delivery_max_fee       numeric(10,2) not null default 80.00 check (delivery_max_fee >= 0),
  -- Never hardcode a personal UPI ID; admin configures verified merchant UPI only
  merchant_upi_id        text,
  merchant_upi_name      text,
  merchant_upi_verified  boolean not null default false,
  -- Safety gate: keep FALSE until Haryana licensing, coordinates & merchant UPI are verified
  online_orders_enabled  boolean not null default false,
  updated_at             timestamptz not null default now()
);

insert into public.store_settings (id) values (1) on conflict (id) do nothing;

create table if not exists public.admin_users (
  user_id      uuid primary key references auth.users(id) on delete cascade,
  role         public.admin_role not null default 'staff',
  full_name    text not null,
  mfa_required boolean not null default true,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid() and is_active = true
  );
$$;

-- Enforces MFA (aal2) for sensitive actions where mfa_required is true
create or replace function public.is_admin_verified()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admin_users
    where user_id = auth.uid()
      and is_active = true
      and (
        mfa_required = false
        or coalesce(auth.jwt()->>'aal', 'aal1') = 'aal2'
      )
  );
$$;

create table if not exists public.categories (
  id          uuid primary key default gen_random_uuid(),
  slug        text not null unique,
  name_en     text not null,
  name_hi     text,
  sort_order  integer not null default 0,
  is_active   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.medicines (
  id                    uuid primary key default gen_random_uuid(),
  legacy_id             text unique,
  drug_code             text not null unique,
  name                  text not null,
  name_hi               text,
  composition           text not null,
  strength              text,
  dosage_form           text,
  category_id           uuid references public.categories(id) on delete set null,
  category_name         text not null,
  pack_size             text not null,
  mrp                   numeric(10,2) not null check (mrp >= 0),
  selling_price         numeric(10,2) not null check (selling_price >= 0 and selling_price <= mrp),
  stock_qty             integer not null default 0 check (stock_qty >= 0),
  in_stock              boolean not null default false,
  is_medicine           boolean not null default true,
  is_returnable         boolean not null default false,
  prescription_required boolean not null default false,
  schedule_class        text not null default 'OTC',
  -- Block controlled / Schedule X / habit-forming categories from online ordering
  online_order_allowed  boolean not null default true,
  image_url             text,
  manufacturer          text,
  storage_note          text,
  description           text,
  compare_brand         text,
  is_featured           boolean not null default false,
  is_archived           boolean not null default false,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),
  constraint no_schedule_x_online check (
    not (upper(schedule_class) in ('X', 'NDPS', 'NARCOTIC') and online_order_allowed = true)
  )
);

create table if not exists public.customers (
  id           uuid primary key default gen_random_uuid(),
  auth_user_id uuid unique references auth.users(id) on delete set null,
  is_guest     boolean not null default false,
  full_name    text not null check (char_length(trim(full_name)) >= 2),
  phone        text not null check (phone ~ '^\+?[0-9]{10,13}$'),
  email        text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create table if not exists public.addresses (
  id                     uuid primary key default gen_random_uuid(),
  customer_id            uuid not null references public.customers(id) on delete cascade,
  label                  text not null default 'Home',
  line1                  text not null,
  landmark               text,
  village_city           text not null default 'Dongra Ahir',
  district               text not null default 'Mahendragarh',
  state                  text not null default 'Haryana',
  pincode                text not null check (pincode ~ '^[0-9]{6}$'),
  latitude               double precision check (latitude between -90 and 90),
  longitude              double precision check (longitude between -180 and 180),
  calculated_distance_km numeric(6,3),
  is_serviceable         boolean not null default false,
  created_at             timestamptz not null default now()
);

create table if not exists public.orders (
  id                      uuid primary key default gen_random_uuid(),
  order_number            text not null unique,
  client_request_id       text not null unique, -- Idempotency key to prevent duplicate orders
  customer_id             uuid not null references public.customers(id) on delete restrict,
  address_id              uuid references public.addresses(id) on delete set null,
  shipping_address_snap   jsonb not null,
  status                  public.order_status not null default 'pending_payment',
  subtotal                numeric(10,2) not null check (subtotal > 0.00),
  delivery_fee            numeric(10,2) not null check (delivery_fee >= 0),
  total_amount            numeric(10,2) not null check (total_amount = subtotal + delivery_fee),
  distance_km             numeric(6,3) not null check (distance_km >= 0 and distance_km <= 5.000),
  requires_prescription   boolean not null default false,
  checkout_consent_at     timestamptz not null,
  checkout_consent_ver    text not null default 'v1-2026-12',
  guest_tracking_hash     text, -- SHA-256 hash of random guest token (never store raw token)
  estimated_delivery_note text not null default 'Subject to store confirmation after payment & Rx verification',
  reject_reason           text,
  cancel_reason           text,
  customer_note           text,
  created_at              timestamptz not null default now(),
  updated_at              timestamptz not null default now()
);

create table if not exists public.order_items (
  id                    uuid primary key default gen_random_uuid(),
  order_id              uuid not null references public.orders(id) on delete cascade,
  medicine_id           uuid references public.medicines(id) on delete set null,
  drug_code             text not null,
  name                  text not null,
  composition           text not null,
  pack_size             text not null,
  unit_mrp              numeric(10,2) not null check (unit_mrp >= 0),
  unit_price            numeric(10,2) not null check (unit_price >= 0),
  quantity              integer not null check (quantity > 0 and quantity <= 50),
  line_total            numeric(10,2) not null check (line_total = round((unit_price * quantity)::numeric, 2)),
  prescription_required boolean not null default false,
  is_returnable         boolean not null default false
);

create table if not exists public.payments (
  id               uuid primary key default gen_random_uuid(),
  order_id         uuid not null references public.orders(id) on delete restrict,
  method           text not null check (method in ('merchant_upi_manual', 'approved_gateway')),
  status           public.payment_status not null default 'pending',
  expected_amount  numeric(10,2) not null check (expected_amount > 0.00),
  -- Customer-entered UTR/reference is ONLY a hint for admin bank statement lookup
  upi_utr_ref      text,
  -- Screenshot URL (if ever attached) is NEVER accepted as proof of payment
  submitted_at     timestamptz,
  verified_amount  numeric(10,2),
  verified_by      uuid references public.admin_users(user_id) on delete set null,
  verified_at      timestamptz,
  rejection_reason text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- Prevent duplicate UTR / transaction ref reuse
create unique index if not exists idx_payments_utr_unique
  on public.payments (upper(trim(upi_utr_ref)))
  where upi_utr_ref is not null and status <> 'rejected';

create table if not exists public.prescriptions (
  id              uuid primary key default gen_random_uuid(),
  order_id        uuid not null references public.orders(id) on delete cascade,
  customer_id     uuid not null references public.customers(id) on delete cascade,
  storage_path    text not null unique, -- Private Supabase Storage bucket path ONLY
  original_name   text,
  mime_type       text not null check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  file_size_bytes integer not null check (file_size_bytes > 0 and file_size_bytes <= 10485760),
  sha256_hash     text,
  review_status   text not null default 'pending' check (review_status in ('pending', 'approved', 'rejected')),
  reviewed_by     uuid references public.admin_users(user_id) on delete set null,
  reviewed_at     timestamptz,
  review_note     text,
  created_at      timestamptz not null default now()
);

create table if not exists public.delivery (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null unique references public.orders(id) on delete cascade,
  distance_km  numeric(6,3) not null,
  delivery_fee numeric(10,2) not null,
  status       text not null default 'pending' check (status in ('pending', 'packed', 'out_for_delivery', 'delivered', 'failed_attempt')),
  assigned_to  text,
  dispatched_at timestamptz,
  delivered_at timestamptz,
  notes        text,
  updated_at   timestamptz not null default now()
);

create table if not exists public.returns (
  id            uuid primary key default gen_random_uuid(),
  order_id      uuid not null references public.orders(id) on delete restrict,
  order_item_id uuid references public.order_items(id) on delete set null,
  customer_id   uuid not null references public.customers(id) on delete restrict,
  request_type  text not null check (request_type in (
    'non_medicine_3day_return',
    'wrong_item',
    'damaged',
    'defective',
    'expired',
    'quality_complaint'
  )),
  description   text not null check (char_length(trim(description)) >= 10),
  status        text not null default 'requested' check (status in ('requested', 'under_review', 'approved', 'rejected', 'resolved')),
  resolution    text,
  handled_by    uuid references public.admin_users(user_id) on delete set null,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create table if not exists public.refunds (
  id           uuid primary key default gen_random_uuid(),
  order_id     uuid not null references public.orders(id) on delete restrict,
  payment_id   uuid references public.payments(id) on delete restrict,
  amount       numeric(10,2) not null check (amount > 0),
  status       text not null default 'pending' check (status in ('pending', 'processing', 'completed', 'rejected')),
  refund_ref   text,
  reason       text not null,
  processed_by uuid references public.admin_users(user_id) on delete set null,
  processed_at timestamptz,
  created_at   timestamptz not null default now()
);

-- Immutable append-only audit log for sensitive admin actions
create table if not exists public.audit_logs (
  id          bigserial primary key,
  actor_id    uuid references auth.users(id) on delete set null,
  actor_role  text,
  action      text not null,
  entity_type text not null,
  entity_id   text,
  old_data    jsonb,
  new_data    jsonb,
  reason      text,
  created_at  timestamptz not null default now()
);

-- ----------------------------------------------------------------------------
-- 4. INDEXES
-- ----------------------------------------------------------------------------
create index if not exists idx_medicines_name_trgm on public.medicines using gin (name gin_trgm_ops);
create index if not exists idx_medicines_comp_trgm on public.medicines using gin (composition gin_trgm_ops);
create index if not exists idx_medicines_cat on public.medicines (category_id) where is_archived = false;
create index if not exists idx_orders_customer on public.orders (customer_id, created_at desc);
create index if not exists idx_orders_status on public.orders (status, created_at desc);
create index if not exists idx_order_items_order on public.order_items (order_id);
create index if not exists idx_payments_order on public.payments (order_id);
create index if not exists idx_prescriptions_order on public.prescriptions (order_id);
create index if not exists idx_returns_order on public.returns (order_id);
create index if not exists idx_audit_logs_entity on public.audit_logs (entity_type, entity_id, created_at desc);

-- Triggers for updated_at
create or replace trigger trg_settings_upd before update on public.store_settings for each row execute function public.set_updated_at();
create or replace trigger trg_admin_upd before update on public.admin_users for each row execute function public.set_updated_at();
create or replace trigger trg_meds_upd before update on public.medicines for each row execute function public.set_updated_at();
create or replace trigger trg_cust_upd before update on public.customers for each row execute function public.set_updated_at();
create or replace trigger trg_ord_upd before update on public.orders for each row execute function public.set_updated_at();
create or replace trigger trg_pay_upd before update on public.payments for each row execute function public.set_updated_at();
create or replace trigger trg_del_upd before update on public.delivery for each row execute function public.set_updated_at();
create or replace trigger trg_ret_upd before update on public.returns for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 5. ROW LEVEL SECURITY (RLS) ON EVERY TABLE
-- ----------------------------------------------------------------------------
alter table public.store_settings enable row level security;
alter table public.admin_users    enable row level security;
alter table public.categories     enable row level security;
alter table public.medicines      enable row level security;
alter table public.customers      enable row level security;
alter table public.addresses      enable row level security;
alter table public.orders         enable row level security;
alter table public.order_items    enable row level security;
alter table public.payments       enable row level security;
alter table public.prescriptions  enable row level security;
alter table public.delivery       enable row level security;
alter table public.returns        enable row level security;
alter table public.refunds        enable row level security;
alter table public.audit_logs     enable row level security;

-- Public read-only catalog & non-sensitive store configuration view
create policy "Public read categories" on public.categories for select using (is_active = true);
create policy "Public read active medicines" on public.medicines for select using (is_archived = false);
create policy "Public read store settings" on public.store_settings for select using (true);

-- Admin writes (require active admin + MFA where required)
create policy "Admin manage settings" on public.store_settings for all using (public.is_admin_verified()) with check (public.is_admin_verified());
create policy "Admin read own row" on public.admin_users for select using (user_id = auth.uid() or public.is_admin_verified());
create policy "Admin manage categories" on public.categories for all using (public.is_admin_verified()) with check (public.is_admin_verified());
create policy "Admin manage medicines" on public.medicines for all using (public.is_admin_verified()) with check (public.is_admin_verified());

-- Customers: own records ONLY
create policy "Customer read own profile" on public.customers for select using (auth_user_id = auth.uid() or public.is_admin_verified());
create policy "Customer update own profile" on public.customers for update using (auth_user_id = auth.uid()) with check (auth_user_id = auth.uid());

create policy "Customer own addresses" on public.addresses for all
  using (customer_id in (select id from public.customers where auth_user_id = auth.uid()) or public.is_admin_verified())
  with check (customer_id in (select id from public.customers where auth_user_id = auth.uid()) or public.is_admin_verified());

-- Orders: created strictly by server-side Edge Function (service role) to enforce prices, ~5km limit & delivery fee
create policy "Customer read own orders" on public.orders for select
  using (customer_id in (select id from public.customers where auth_user_id = auth.uid()) or public.is_admin_verified());
create policy "Admin update orders" on public.orders for update
  using (public.is_admin_verified()) with check (public.is_admin_verified());

create policy "Customer read own order items" on public.order_items for select
  using (order_id in (select id from public.orders where customer_id in (select id from public.customers where auth_user_id = auth.uid())) or public.is_admin_verified());

create policy "Customer read own payments" on public.payments for select
  using (order_id in (select id from public.orders where customer_id in (select id from public.customers where auth_user_id = auth.uid())) or public.is_admin_verified());
create policy "Admin update payments" on public.payments for update
  using (public.is_admin_verified()) with check (public.is_admin_verified());

create policy "Customer read own prescriptions" on public.prescriptions for select
  using (customer_id in (select id from public.customers where auth_user_id = auth.uid()) or public.is_admin_verified());
create policy "Customer insert own prescription" on public.prescriptions for insert
  with check (customer_id in (select id from public.customers where auth_user_id = auth.uid()));
create policy "Admin review prescriptions" on public.prescriptions for update
  using (public.is_admin_verified()) with check (public.is_admin_verified());

create policy "Customer read own delivery" on public.delivery for select
  using (order_id in (select id from public.orders where customer_id in (select id from public.customers where auth_user_id = auth.uid())) or public.is_admin_verified());
create policy "Admin manage delivery" on public.delivery for all
  using (public.is_admin_verified()) with check (public.is_admin_verified());

create policy "Customer read own returns" on public.returns for select
  using (customer_id in (select id from public.customers where auth_user_id = auth.uid()) or public.is_admin_verified());
create policy "Customer request return" on public.returns for insert
  with check (customer_id in (select id from public.customers where auth_user_id = auth.uid()));
create policy "Admin manage returns" on public.returns for update
  using (public.is_admin_verified()) with check (public.is_admin_verified());

create policy "Customer read own refunds" on public.refunds for select
  using (order_id in (select id from public.orders where customer_id in (select id from public.customers where auth_user_id = auth.uid())) or public.is_admin_verified());
create policy "Admin manage refunds" on public.refunds for all
  using (public.is_admin_verified()) with check (public.is_admin_verified());

-- Audit logs: append-only (no update/delete allowed for anyone via RLS)
create policy "Admin read audit logs" on public.audit_logs for select using (public.is_admin_verified());
create policy "Admin append audit logs" on public.audit_logs for insert with check (public.is_admin());
