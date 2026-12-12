-- =============================================================
-- DineSmart 360 - Supabase / PostgreSQL schema
-- Run this whole file once in Supabase: SQL Editor -> New query -> Run
-- =============================================================

-- ---------- Tables ----------

create table if not exists categories (
  id    serial primary key,
  name  text not null,
  sort  int  not null default 0
);

create table if not exists menu_items (
  id            serial primary key,
  category_id   int references categories(id) on delete set null,
  name          text not null,
  description   text,
  price         numeric(10,2) not null check (price >= 0),
  prep_minutes  int not null default 10,
  icon          text,
  image_url     text,
  is_available  boolean not null default true,
  created_at    timestamptz not null default now()
);

create table if not exists restaurant_tables (
  id        serial primary key,
  table_no  int unique not null,
  seats     int not null default 4
);

create table if not exists orders (
  id          uuid primary key default gen_random_uuid(),
  table_no    int not null references restaurant_tables(table_no),
  status      text not null default 'pending'
              check (status in ('pending','preparing','ready','served','cancelled')),
  note        text,
  total       numeric(10,2) not null default 0,
  created_at  timestamptz not null default now()
);

create table if not exists order_items (
  id            serial primary key,
  order_id      uuid not null references orders(id) on delete cascade,
  menu_item_id  int references menu_items(id) on delete set null,
  name          text not null,          -- copied so old orders keep their names
  price         numeric(10,2) not null, -- price at the time of ordering
  qty           int not null check (qty > 0)
);

create table if not exists waiter_requests (
  id          serial primary key,
  table_no    int not null references restaurant_tables(table_no),
  reason      text not null,
  status      text not null default 'open' check (status in ('open','done')),
  created_at  timestamptz not null default now()
);

create table if not exists bills (
  id           serial primary key,
  table_no     int not null references restaurant_tables(table_no),
  order_ids    uuid[] not null,
  split_count  int not null default 1,
  total        numeric(10,2) not null,
  paid         boolean not null default false,
  created_at   timestamptz not null default now()
);

-- customer ratings, one per served order
create table if not exists feedback (
  id          serial primary key,
  order_id    uuid not null unique references orders(id) on delete cascade,
  table_no    int not null,
  rating      int not null check (rating between 1 and 5),
  comment     text check (char_length(comment) <= 500),
  created_at  timestamptz not null default now()
);

-- one row per staff member, linked to Supabase Auth users
create table if not exists profiles (
  id         uuid primary key references auth.users(id) on delete cascade,
  full_name  text,
  role       text not null check (role in ('admin','kitchen','waiter'))
);

-- ---------- Helper: is the current user staff? ----------
create or replace function is_staff() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid());
$$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'admin');
$$;

-- ---------- Place order (prices taken from the database) ----------
create or replace function place_order(p_table_no int, p_items jsonb, p_note text default null)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  v_order uuid;
  v_item  jsonb;
  v_menu  menu_items%rowtype;
  v_qty   int;
  v_total numeric := 0;
begin
  if jsonb_array_length(p_items) = 0 then
    raise exception 'Order is empty';
  end if;

  insert into orders (table_no, note) values (p_table_no, p_note) returning id into v_order;

  for v_item in select * from jsonb_array_elements(p_items) loop
    v_qty := least(greatest((v_item->>'qty')::int, 1), 20);
    select * into v_menu from menu_items where id = (v_item->>'menu_item_id')::int and is_available;
    if not found then
      raise exception 'A dish in your cart is no longer available';
    end if;
    insert into order_items (order_id, menu_item_id, name, price, qty)
    values (v_order, v_menu.id, v_menu.name, v_menu.price, v_qty);
    v_total := v_total + v_menu.price * v_qty;
  end loop;

  update orders set total = v_total where id = v_order;
  return v_order;
end;
$$;

grant execute on function place_order(int, jsonb, text) to anon, authenticated;

-- ---------- Row Level Security ----------
alter table categories        enable row level security;
alter table menu_items        enable row level security;
alter table restaurant_tables enable row level security;
alter table orders            enable row level security;
alter table order_items       enable row level security;
alter table waiter_requests   enable row level security;
alter table bills             enable row level security;
alter table profiles          enable row level security;
alter table feedback          enable row level security;

-- everyone can read the menu and tables
create policy "public read categories" on categories for select using (true);
create policy "public read menu"       on menu_items for select using (true);
create policy "public read tables"     on restaurant_tables for select using (true);

-- admin manages menu, categories and tables
create policy "admin write categories" on categories for all using (is_admin()) with check (is_admin());
create policy "admin write menu"       on menu_items for all using (is_admin()) with check (is_admin());
create policy "admin write tables"     on restaurant_tables for all using (is_admin()) with check (is_admin());

-- orders: customers create them through place_order(); anyone with the
-- order id can read it (ids are random UUIDs); staff update the status
create policy "read orders"        on orders      for select using (true);
create policy "read order items"   on order_items for select using (true);
create policy "staff update order" on orders      for update using (is_staff()) with check (is_staff());

-- waiter calls and bill requests come from customers (no login)
create policy "customer call waiter" on waiter_requests for insert with check (true);
create policy "staff read calls"     on waiter_requests for select using (is_staff());
create policy "staff update calls"   on waiter_requests for update using (is_staff()) with check (is_staff());

create policy "customer request bill" on bills for insert with check (true);
create policy "staff read bills"      on bills for select using (is_staff());
create policy "staff update bills"    on bills for update using (is_staff()) with check (is_staff());

-- customers can rate an order only after it has been served; staff read ratings
create policy "customer rate served order" on feedback for insert
  with check (exists (select 1 from orders o where o.id = order_id and o.status = 'served'));
create policy "staff read feedback" on feedback for select using (is_staff());

-- staff can read their own profile, admin can read all
create policy "read own profile" on profiles for select using (id = auth.uid() or is_admin());
create policy "admin manage profiles" on profiles for all using (is_admin()) with check (is_admin());

-- ---------- Table access for the website ----------
-- Newer Supabase projects do not give the website roles access to new
-- tables automatically. These grants open the door; the RLS policies
-- above still decide which rows each person can see or change.
grant usage on schema public to anon, authenticated;
grant select on categories, menu_items, restaurant_tables, orders, order_items to anon, authenticated;
grant insert on waiter_requests, bills, feedback to anon, authenticated;
grant select, update on orders, waiter_requests, bills to authenticated;
grant select on feedback to authenticated;
grant select, insert, update, delete on categories, menu_items, restaurant_tables, profiles to authenticated;
grant usage on all sequences in schema public to anon, authenticated;

-- ---------- Realtime (live kitchen screen and order tracking) ----------
alter publication supabase_realtime add table orders, waiter_requests, menu_items;
-- waiter dashboard: live bill requests; admin dashboard: live ratings
alter publication supabase_realtime add table bills, feedback;

-- ---------- Seed data ----------
insert into categories (id, name, sort) values
  (1,'Starters',1),(2,'Main Course',2),(3,'BBQ',3),(4,'Breads & Rice',4),(5,'Drinks',5),(6,'Desserts',6)
on conflict (id) do nothing;
select setval('categories_id_seq', (select max(id) from categories));

insert into menu_items (id, category_id, name, description, price, prep_minutes, icon, image_url) values
  (1,1,'Chicken Corn Soup','Classic thick soup with shredded chicken and sweet corn.',450,8,'🍲','images/menu/chicken-corn-soup.jpg'),
  (2,1,'Samosa Platter','Four crispy potato samosas with mint and tamarind chutney.',380,10,'🥟','images/menu/samosa.jpg'),
  (3,1,'Fries','Golden fries with house masala seasoning.',300,7,'🍟','images/menu/fries.jpg'),
  (4,2,'Chicken Karahi (Half)','Tomato and green chilli karahi cooked fresh in the wok.',1450,25,'🍛','images/menu/chicken-karahi.jpg'),
  (5,2,'Mutton Karahi (Half)','Tender mutton in a rich, ginger-forward karahi gravy.',2400,30,'🍖','images/menu/mutton-karahi.jpg'),
  (6,2,'Daal Mash','Butter tarka white lentils, slow cooked.',650,12,'🥣','images/menu/daal-mash.jpg'),
  (7,2,'Chicken Handi','Creamy boneless chicken handi with fresh coriander.',1350,20,'🍲','images/menu/chicken-handi.jpg'),
  (8,3,'Seekh Kebab (4 pcs)','Charcoal grilled minced beef kebabs.',900,18,'🍢','images/menu/seekh-kebab.jpg'),
  (9,3,'Chicken Tikka','Leg piece marinated overnight, grilled on coals.',650,20,'🍗','images/menu/chicken-tikka.jpg'),
  (10,3,'Malai Boti','Soft, creamy boneless chicken cubes.',950,18,'🍢','images/menu/malai-boti.jpg'),
  (11,4,'Chicken Biryani','Fragrant basmati rice layered with spiced chicken.',750,10,'🍚','images/menu/chicken-biryani.jpg'),
  (12,4,'Garlic Naan','Tandoor naan brushed with garlic butter.',120,5,'🫓','images/menu/garlic-naan.jpg'),
  (13,4,'Roghni Naan','Soft naan topped with sesame seeds.',100,5,'🫓','images/menu/roghni-naan.jpg'),
  (14,5,'Mint Margarita','Fresh mint, lemon and crushed ice.',350,4,'🍹','images/menu/mint-margarita.jpg'),
  (15,5,'Sweet Lassi','Chilled yoghurt drink, lightly sweet.',280,3,'🥛','images/menu/sweet-lassi.jpg'),
  (16,5,'Doodh Patti Chai','Strong milk tea brewed the desi way.',150,5,'☕','images/menu/chai.jpg'),
  (17,5,'Mineral Water','500 ml bottle.',90,1,'💧','images/menu/mineral-water.jpg'),
  (18,6,'Gulab Jamun (2 pcs)','Warm milk dumplings in rose syrup.',250,4,'🍮','images/menu/gulab-jamun.jpg'),
  (19,6,'Kheer','Slow cooked rice pudding with pistachio.',300,3,'🍨','images/menu/kheer.jpg')
on conflict (id) do nothing;
select setval('menu_items_id_seq', (select max(id) from menu_items));

insert into restaurant_tables (table_no, seats) values
  (1,2),(2,4),(3,4),(4,6),(5,6),(6,8)
on conflict (table_no) do nothing;

-- ---------- Staff accounts ----------
-- 1. Supabase -> Authentication -> Users -> Add user (email + password)
-- 2. Copy the user's UID and run, for example:
--    insert into profiles (id, full_name, role) values ('<uid>', 'Kitchen Demo', 'kitchen');
