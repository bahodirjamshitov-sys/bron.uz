-- Bron.uz — ma'lumotlar bazasi sxemasi (Supabase / PostgreSQL)
-- Supabase → SQL Editor → New query → shu faylni to'liq joylab Run bosing.
-- Qayta ishga tushirish xavfsiz (idempotent).

create extension if not exists btree_gist;

-- ========== PROFILLAR ==========
create table if not exists public.profiles(
  id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'client' check (role in ('client','owner')),
  name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  insert into public.profiles(id,role,name,phone)
  values(new.id,
    case when new.raw_user_meta_data->>'role'='owner' then 'owner' else 'client' end,
    coalesce(new.raw_user_meta_data->>'name',''),
    coalesce(new.raw_user_meta_data->>'phone',''))
  on conflict (id) do nothing;
  return new;
end $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- ========== JOYLAR ==========
create table if not exists public.venues(
  id bigint generated always as identity primary key,
  owner_id uuid not null references public.profiles(id) on delete cascade,
  cat text not null check (cat in ('computer','ps','billiard','tennis','football','restaurant','sauna')),
  name text not null,
  city text not null default 'Samarqand',
  address text not null default '',
  phone text not null default '',
  data jsonb not null default '{}'::jsonb,   -- ish vaqti, rasm, qo'shimcha sozlamalar
  active boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists venues_owner_idx on public.venues(owner_id);

create table if not exists public.units(      -- kompyuter, stol, xona, maydon...
  id bigint generated always as identity primary key,
  venue_id bigint not null references public.venues(id) on delete cascade,
  label text not null,
  cap int not null default 1 check (cap>0),
  price numeric not null default 0 check (price>=0),   -- soatiga yoki joy uchun
  data jsonb not null default '{}'::jsonb,              -- teglar, basseyn o'lchami, joylashuv
  active boolean not null default true
);
create index if not exists units_venue_idx on public.units(venue_id);

create table if not exists public.menu_items(
  id bigint generated always as identity primary key,
  venue_id bigint not null references public.venues(id) on delete cascade,
  name text not null,
  price numeric not null check (price>=0),
  grp text not null default '',
  active boolean not null default true
);
create index if not exists menu_venue_idx on public.menu_items(venue_id);

-- ========== BRONLAR ==========
create table if not exists public.reservations(
  id bigint generated always as identity primary key,
  venue_id bigint not null references public.venues(id) on delete cascade,
  client_id uuid references public.profiles(id) on delete set null,   -- null = joy egasi qo'lda kiritgan
  client_name text not null default '',
  client_phone text not null default '',
  start_at timestamptz not null,
  end_at timestamptz not null,
  guests int not null default 1 check (guests>0),
  deposit numeric not null default 0,
  refund numeric not null default 0,
  status text not null default 'booked'
    check (status in ('booked','arrived','seated','closed','cancelled','noshow')),
  data jsonb not null default '{}'::jsonb,   -- ovqat oldindan buyurtmasi, kechikish, vaqt tanlovi
  created_at timestamptz not null default now(),
  check (end_at>start_at)
);
create index if not exists res_venue_idx on public.reservations(venue_id,start_at);
create index if not exists res_client_idx on public.reservations(client_id);

-- Qo'sh bron bo'lmasligi uchun: har bir birlik uchun vaqt oralig'i kesishmasligi shart
create table if not exists public.reservation_units(
  reservation_id bigint not null references public.reservations(id) on delete cascade,
  unit_id bigint not null references public.units(id) on delete cascade,
  during tstzrange not null,
  active boolean not null default true,
  primary key(reservation_id,unit_id),
  constraint no_double_booking exclude using gist
    (unit_id with =, during with &&) where (active)
);

create table if not exists public.orders(
  id bigint generated always as identity primary key,
  venue_id bigint not null references public.venues(id) on delete cascade,
  reservation_id bigint references public.reservations(id) on delete set null,
  client_id uuid references public.profiles(id) on delete set null,
  items jsonb not null default '[]'::jsonb,
  total numeric not null default 0,
  status text not null default 'new' check (status in ('new','cooking','served','cancelled')),
  created_at timestamptz not null default now()
);
create index if not exists orders_venue_idx on public.orders(venue_id,created_at desc);

create table if not exists public.messages(     -- mijoz ↔ joy egasi chati
  id bigint generated always as identity primary key,
  venue_id bigint not null references public.venues(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (length(body) between 1 and 2000),
  created_at timestamptz not null default now()
);
create index if not exists msg_thread_idx on public.messages(venue_id,client_id,created_at);

create table if not exists public.notifications(
  id bigint generated always as identity primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  kind text not null default 'info',
  title text not null,
  body text not null default '',
  read boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists notif_user_idx on public.notifications(user_id,created_at desc);

create table if not exists public.reviews(
  id bigint generated always as identity primary key,
  venue_id bigint not null references public.venues(id) on delete cascade,
  client_id uuid not null references public.profiles(id) on delete cascade,
  reservation_id bigint unique references public.reservations(id) on delete set null,
  rating int not null check (rating between 1 and 5),
  body text not null default '',
  created_at timestamptz not null default now()
);

-- ========== YORDAMCHI FUNKSIYALAR ==========
create or replace function public.owns_venue(v bigint) returns boolean
language sql stable security definer set search_path=public as $$
  select exists(select 1 from venues where id=v and owner_id=auth.uid())
$$;

create or replace function public.notify(u uuid,k text,t text,b text) returns void
language sql security definer set search_path=public as $$
  insert into notifications(user_id,kind,title,body) select u,k,t,b where u is not null
$$;

-- ========== RLS ==========
alter table public.profiles enable row level security;
alter table public.venues enable row level security;
alter table public.units enable row level security;
alter table public.menu_items enable row level security;
alter table public.reservations enable row level security;
alter table public.reservation_units enable row level security;
alter table public.orders enable row level security;
alter table public.messages enable row level security;
alter table public.notifications enable row level security;
alter table public.reviews enable row level security;

-- profiles: o'zingniki; joy egasi o'z mijozlarining ismini ko'radi
drop policy if exists p_sel on public.profiles;
create policy p_sel on public.profiles for select to authenticated using (id=auth.uid());
drop policy if exists p_upd on public.profiles;
create policy p_upd on public.profiles for update to authenticated
  using (id=auth.uid()) with check (id=auth.uid() and role=(select role from public.profiles where id=auth.uid()));

-- venues/units/menu: hamma ko'radi, egasi boshqaradi
drop policy if exists v_sel on public.venues;
create policy v_sel on public.venues for select to anon, authenticated using (active or owner_id=auth.uid());
drop policy if exists v_ins on public.venues;
create policy v_ins on public.venues for insert to authenticated
  with check (owner_id=auth.uid() and (select role from public.profiles where id=auth.uid())='owner');
drop policy if exists v_upd on public.venues;
create policy v_upd on public.venues for update to authenticated using (owner_id=auth.uid()) with check (owner_id=auth.uid());
drop policy if exists v_del on public.venues;
create policy v_del on public.venues for delete to authenticated using (owner_id=auth.uid());

drop policy if exists u_sel on public.units;
create policy u_sel on public.units for select to anon, authenticated using (true);
drop policy if exists u_all on public.units;
create policy u_all on public.units for all to authenticated
  using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

drop policy if exists m_sel on public.menu_items;
create policy m_sel on public.menu_items for select to anon, authenticated using (true);
drop policy if exists m_all on public.menu_items;
create policy m_all on public.menu_items for all to authenticated
  using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

-- reservations: mijoz o'zinikini, egasi o'z joylarinikini ko'radi.
-- Mijoz bron yaratishi faqat create_reservation() orqali (to'g'ridan-to'g'ri insert yo'q).
drop policy if exists r_sel on public.reservations;
create policy r_sel on public.reservations for select to authenticated
  using (client_id=auth.uid() or public.owns_venue(venue_id));
drop policy if exists r_upd on public.reservations;
create policy r_upd on public.reservations for update to authenticated
  using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

drop policy if exists ru_sel on public.reservation_units;
create policy ru_sel on public.reservation_units for select to authenticated
  using (exists(select 1 from reservations r where r.id=reservation_id
        and (r.client_id=auth.uid() or public.owns_venue(r.venue_id))));

-- orders
drop policy if exists o_sel on public.orders;
create policy o_sel on public.orders for select to authenticated
  using (client_id=auth.uid() or public.owns_venue(venue_id));
drop policy if exists o_ins on public.orders;
create policy o_ins on public.orders for insert to authenticated
  with check (public.owns_venue(venue_id) or
    (client_id=auth.uid() and exists(select 1 from reservations r
       where r.id=reservation_id and r.client_id=auth.uid() and r.venue_id=orders.venue_id
         and r.status in ('booked','arrived','seated'))));
drop policy if exists o_upd on public.orders;
create policy o_upd on public.orders for update to authenticated
  using (public.owns_venue(venue_id)) with check (public.owns_venue(venue_id));

-- messages
drop policy if exists ms_sel on public.messages;
create policy ms_sel on public.messages for select to authenticated
  using (client_id=auth.uid() or public.owns_venue(venue_id));
drop policy if exists ms_ins on public.messages;
create policy ms_ins on public.messages for insert to authenticated
  with check (sender_id=auth.uid() and (client_id=auth.uid() or public.owns_venue(venue_id)));

-- notifications: faqat o'zingniki
drop policy if exists n_sel on public.notifications;
create policy n_sel on public.notifications for select to authenticated using (user_id=auth.uid());
drop policy if exists n_upd on public.notifications;
create policy n_upd on public.notifications for update to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());
drop policy if exists n_del on public.notifications;
create policy n_del on public.notifications for delete to authenticated using (user_id=auth.uid());

-- reviews
drop policy if exists rv_sel on public.reviews;
create policy rv_sel on public.reviews for select to anon, authenticated using (true);
drop policy if exists rv_ins on public.reviews;
create policy rv_ins on public.reviews for insert to authenticated
  with check (client_id=auth.uid() and exists(select 1 from reservations r
    where r.id=reservation_id and r.client_id=auth.uid() and r.venue_id=reviews.venue_id and r.status='closed'));

-- ========== RPC: BRON YARATISH ==========
-- Mijoz yoki joy egasi (qo'lda bron) uchun. Qo'sh bron — bazaning o'zi rad etadi.
create or replace function public.create_reservation(
  p_venue bigint, p_units bigint[], p_start timestamptz, p_end timestamptz,
  p_guests int, p_deposit numeric, p_data jsonb default '{}'::jsonb,
  p_name text default null, p_phone text default null)
returns bigint language plpgsql security definer set search_path=public as $$
declare v venues; rid bigint; u bigint; buf interval := interval '0'; mine boolean; pr profiles;
begin
  if auth.uid() is null then raise exception 'Kirish talab qilinadi'; end if;
  select * into v from venues where id=p_venue and active;
  if not found then raise exception 'Joy topilmadi'; end if;
  if p_start < now() - interval '5 minutes' then raise exception 'O''tgan vaqtga bron qilib bo''lmaydi'; end if;
  if p_units is null or array_length(p_units,1) is null then raise exception 'Joy tanlanmagan'; end if;
  if (select count(*) from units where venue_id=p_venue and active and id=any(p_units))<>array_length(p_units,1)
    then raise exception 'Noto''g''ri joy tanlandi'; end if;
  mine := v.owner_id=auth.uid();
  select * into pr from profiles where id=auth.uid();
  if v.cat='sauna' then buf := interval '30 minutes'; end if;   -- tozalash vaqti
  insert into reservations(venue_id,client_id,client_name,client_phone,start_at,end_at,guests,deposit,data)
  values(p_venue, case when mine then null else auth.uid() end,
         coalesce(p_name, pr.name), coalesce(p_phone, pr.phone),
         p_start,p_end,greatest(p_guests,1),greatest(coalesce(p_deposit,0),0),coalesce(p_data,'{}'))
  returning id into rid;
  foreach u in array p_units loop
    begin
      insert into reservation_units(reservation_id,unit_id,during)
      values(rid,u,tstzrange(p_start,p_end+buf,'[)'));
    exception when exclusion_violation then
      raise exception 'Bu vaqt band, boshqa vaqt yoki joy tanlang';
    end;
  end loop;
  if not mine then
    perform notify(v.owner_id,'booking','Yangi bron',
      coalesce(pr.name,'Mijoz')||' — '||v.name||', '||to_char(p_start at time zone 'Asia/Tashkent','DD.MM HH24:MI'));
  end if;
  return rid;
end $$;

-- ========== RPC: BRONNI BEKOR QILISH ==========
-- Restoran: boshlanishiga >=45 daq qolgan bo'lsa depozit qaytadi. Boshqalarda depozit qaytmaydi.
create or replace function public.cancel_reservation(p_id bigint) returns numeric
language plpgsql security definer set search_path=public as $$
declare r reservations; v venues; rf numeric := 0;
begin
  select * into r from reservations where id=p_id for update;
  if not found then raise exception 'Bron topilmadi'; end if;
  select * into v from venues where id=r.venue_id;
  if r.client_id is distinct from auth.uid() and v.owner_id<>auth.uid() then
    raise exception 'Ruxsat yo''q'; end if;
  if r.status<>'booked' then raise exception 'Bu bronni bekor qilib bo''lmaydi'; end if;
  if v.cat='restaurant' and r.start_at-now()>=interval '45 minutes' then rf := r.deposit; end if;
  update reservations set status='cancelled', refund=rf where id=p_id;
  update reservation_units set active=false where reservation_id=p_id;
  if r.client_id=auth.uid() then
    perform notify(v.owner_id,'cancel','Bron bekor qilindi',r.client_name||' — '||v.name);
  else
    perform notify(r.client_id,'cancel','Bron bekor qilindi',v.name||' bronini joy egasi bekor qildi');
  end if;
  return rf;
end $$;

-- ========== RPC: BAND VAQTLAR (ismsiz) ==========
create or replace function public.busy_slots(p_venue bigint, p_from timestamptz, p_to timestamptz)
returns table(unit_id bigint, during tstzrange)
language sql stable security definer set search_path=public as $$
  select ru.unit_id, ru.during from reservation_units ru
  join units u on u.id=ru.unit_id
  where u.venue_id=p_venue and ru.active and ru.during && tstzrange(p_from,p_to,'[)')
$$;

-- ========== TRIGGERLAR (bildirishnomalar) ==========
create or replace function public.trg_res_status() returns trigger
language plpgsql security definer set search_path=public as $$
declare v venues;
begin
  if new.status is distinct from old.status then
    select * into v from venues where id=new.venue_id;
    if new.status in ('closed','noshow') or new.status='cancelled' then
      update reservation_units set active=false where reservation_id=new.id;
    end if;
    if new.client_id is not null and v.owner_id=auth.uid() then
      perform notify(new.client_id,'status',v.name,
        case new.status when 'arrived' then 'Xush kelibsiz! Kelganingiz belgilandi'
                        when 'seated' then 'Stolingizga o''tirdingiz, yoqimli ishtaha'
                        when 'closed' then 'Hisob yopildi. Rahmat!'
                        when 'noshow' then 'Bron kelmaganlik sababli bekor qilindi'
                        else 'Bron holati: '||new.status end);
    end if;
  end if;
  return new;
end $$;
drop trigger if exists res_status on public.reservations;
create trigger res_status after update on public.reservations
  for each row execute function public.trg_res_status();

create or replace function public.trg_order_new() returns trigger
language plpgsql security definer set search_path=public as $$
declare v venues;
begin
  select * into v from venues where id=new.venue_id;
  if new.client_id is not null and new.client_id=auth.uid() then
    perform notify(v.owner_id,'order','Yangi buyurtma',v.name||': '||new.total||' so''m');
  end if;
  return new;
end $$;
drop trigger if exists order_new on public.orders;
create trigger order_new after insert on public.orders
  for each row execute function public.trg_order_new();

create or replace function public.trg_msg_new() returns trigger
language plpgsql security definer set search_path=public as $$
declare v venues;
begin
  select * into v from venues where id=new.venue_id;
  if new.sender_id=new.client_id then
    perform notify(v.owner_id,'chat','Yangi xabar',left(new.body,80));
  else
    perform notify(new.client_id,'chat',v.name,left(new.body,80));
  end if;
  return new;
end $$;
drop trigger if exists msg_new on public.messages;
create trigger msg_new after insert on public.messages
  for each row execute function public.trg_msg_new();

-- ========== HUQUQLAR (Data API avto-grant o'chirilgan, shuning uchun aniq) ==========
grant usage on schema public to anon, authenticated;
grant select on public.venues, public.units, public.menu_items, public.reviews to anon;
grant select, insert, update, delete on public.venues, public.units, public.menu_items to authenticated;
grant select, update on public.profiles to authenticated;
grant select, update on public.reservations to authenticated;
grant select on public.reservation_units, public.reviews to authenticated;
grant insert on public.reviews to authenticated;
grant select, insert, update on public.orders to authenticated;
grant select, insert on public.messages to authenticated;
grant select, update, delete on public.notifications to authenticated;

revoke all on function public.create_reservation(bigint,bigint[],timestamptz,timestamptz,int,numeric,jsonb,text,text) from public, anon;
revoke all on function public.cancel_reservation(bigint) from public, anon;
revoke all on function public.notify(uuid,text,text,text) from public, anon, authenticated;
grant execute on function public.create_reservation(bigint,bigint[],timestamptz,timestamptz,int,numeric,jsonb,text,text) to authenticated;
grant execute on function public.cancel_reservation(bigint) to authenticated;
grant execute on function public.busy_slots(bigint,timestamptz,timestamptz) to anon, authenticated;
grant execute on function public.owns_venue(bigint) to anon, authenticated;

-- ========== REALTIME ==========
do $$ begin
  if exists(select 1 from pg_publication where pubname='supabase_realtime') then
    begin alter publication supabase_realtime add table public.reservations; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.orders; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.messages; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table public.notifications; exception when duplicate_object then null; end;
  end if;
end $$;
