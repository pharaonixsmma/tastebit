-- TapBite NFC Café Platform — Initial Schema (7 Tables + RLS)
-- Enable UUID extension
create extension if not exists "pgcrypto";

-- 1. venues
create table if not exists public.venues (
  id uuid primary key default gen_random_uuid(),
  owner_email text not null,
  name text not null,
  slug text unique not null,
  city text not null,
  address text not null,
  wifi_ssid text,
  wifi_password text,
  google_review_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- 2. nfc_tags
create table if not exists public.nfc_tags (
  id uuid primary key default gen_random_uuid(),
  uid text unique not null,
  venue_id uuid not null references public.venues(id) on delete cascade,
  table_label text not null,
  card_type text not null check (card_type in ('pre_programmed', 'blank')),
  action_type text not null default 'menu' check (action_type in ('menu', 'review', 'wifi', 'custom')),
  custom_url text,
  status text not null default 'active' check (status in ('active', 'damaged', 'inactive')),
  taps_today integer not null default 0,
  total_taps integer not null default 0,
  last_tapped_at timestamptz,
  created_at timestamptz not null default now()
);

-- 3. menu_categories
create table if not exists public.menu_categories (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  name text not null,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

-- 4. menu_items
create table if not exists public.menu_items (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  category_id uuid not null references public.menu_categories(id) on delete cascade,
  name text not null,
  description text not null default '',
  price_inr integer not null check (price_inr >= 0),
  is_veg boolean not null default true,
  is_available boolean not null default true,
  is_bestseller boolean not null default false,
  spice_level text default 'medium' check (spice_level in ('mild', 'medium', 'spicy')),
  prep_minutes integer not null default 8,
  image_url text,
  created_at timestamptz not null default now()
);

-- 5. orders
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  order_number text unique not null,
  venue_id uuid not null references public.venues(id) on delete cascade,
  nfc_uid text not null references public.nfc_tags(uid),
  table_label text not null,
  customer_name text not null,
  customer_phone text not null,
  notes text,
  subtotal_inr integer not null,
  gst_inr integer not null default 0,
  total_inr integer not null,
  status text not null default 'paid' check (status in ('pending_payment', 'paid', 'preparing', 'ready', 'served', 'cancelled')),
  razorpay_order_id text,
  razorpay_payment_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 6. order_items
create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  menu_item_id uuid references public.menu_items(id) on delete set null,
  item_name text not null,
  quantity integer not null check (quantity > 0),
  unit_price_inr integer not null,
  line_total_inr integer not null
);

-- 7. razorpay_payments
create table if not exists public.razorpay_payments (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  razorpay_order_id text not null,
  razorpay_payment_id text not null,
  razorpay_signature text,
  amount_paise integer not null,
  currency text not null default 'INR',
  method text default 'upi',
  status text not null default 'captured' check (status in ('created', 'authorized', 'captured', 'failed')),
  created_at timestamptz not null default now()
);

-- Helpful Indexes
create index if not exists idx_nfc_tags_venue on public.nfc_tags(venue_id);
create index if not exists idx_nfc_tags_uid on public.nfc_tags(uid);
create index if not exists idx_menu_items_venue on public.menu_items(venue_id);
create index if not exists idx_orders_venue_created on public.orders(venue_id, created_at desc);
create index if not exists idx_order_items_order on public.order_items(order_id);

-- Row Level Security (RLS)
alter table public.venues enable row level security;
alter table public.nfc_tags enable row level security;
alter table public.menu_categories enable row level security;
alter table public.menu_items enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.razorpay_payments enable row level security;

-- Public read access for customer NFC tap-to-order flow
create policy "Public read active venues" on public.venues
  for select using (is_active = true);

create policy "Public read active nfc tags" on public.nfc_tags
  for select using (true);

create policy "Public read menu categories" on public.menu_categories
  for select using (true);

create policy "Public read available menu items" on public.menu_items
  for select using (is_available = true);

-- Public order creation & status read by order_number/nfc_uid via server service role or anon insert
create policy "Public insert orders" on public.orders
  for insert with check (true);

create policy "Public read orders" on public.orders
  for select using (true);

create policy "Public insert order items" on public.order_items
  for insert with check (true);

create policy "Public read order items" on public.order_items
  for select using (true);

create policy "Public insert razorpay payments" on public.razorpay_payments
  for insert with check (true);

-- Owner full access (authenticated / service role)
create policy "Authenticated manage venues" on public.venues
  for all using (auth.role() = 'authenticated' or auth.role() = 'service_role');

create policy "Authenticated manage nfc_tags" on public.nfc_tags
  for all using (auth.role() = 'authenticated' or auth.role() = 'service_role');

create policy "Authenticated manage orders" on public.orders
  for all using (auth.role() = 'authenticated' or auth.role() = 'service_role');
