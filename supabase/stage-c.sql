-- Bron.uz 3-bosqich: bronlar (zona, restoran, sauna) — umumiy "records" jadvali
create table if not exists public.records(
  id bigint generated always as identity primary key,
  coll text not null check (coll in ('B','R','OB','VO')),
  venue_id bigint not null references public.venues(id) on delete cascade,
  client_id uuid references public.profiles(id) on delete set null,
  data jsonb not null default '{}'::jsonb,
  start_at timestamptz,
  end_at timestamptz,
  keys text[] not null default '{}',
  active boolean not null default true,
  updated_at timestamptz not null default now()
);
create index if not exists rec_venue_idx on public.records(venue_id);
create index if not exists rec_client_idx on public.records(client_id);
alter table public.records enable row level security;
grant select, insert, update, delete on public.records to authenticated;

drop policy if exists rec_sel on public.records;
create policy rec_sel on public.records for select to authenticated
  using (client_id=auth.uid() or public.owns_venue(venue_id));
drop policy if exists rec_ins on public.records;
create policy rec_ins on public.records for insert to authenticated
  with check ((client_id=auth.uid() and coll in ('B','R')) or public.owns_venue(venue_id));
drop policy if exists rec_upd on public.records;
create policy rec_upd on public.records for update to authenticated
  using (client_id=auth.uid() or public.owns_venue(venue_id))
  with check (client_id=auth.uid() or public.owns_venue(venue_id));
drop policy if exists rec_del on public.records;
create policy rec_del on public.records for delete to authenticated
  using (client_id=auth.uid() or public.owns_venue(venue_id));

create or replace function public.trg_rec() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  new.updated_at:=now();
  if new.active and cardinality(new.keys)>0 and new.start_at is not null and new.end_at is not null then
    perform pg_advisory_xact_lock(new.venue_id);
    if exists(select 1 from public.records r
      where r.venue_id=new.venue_id and r.active and r.id<>new.id
        and r.keys && new.keys
        and tstzrange(r.start_at,r.end_at)&&tstzrange(new.start_at,new.end_at)
        and ((r.coll in ('B','OB') and new.coll in ('B','OB')) or (r.coll in ('R','VO') and new.coll in ('R','VO')))) then
      raise exception 'BAND';
    end if;
  end if;
  return new;
end $$;
drop trigger if exists rec_biu on public.records;
create trigger rec_biu before insert or update on public.records for each row execute function public.trg_rec();

create or replace function public.busy_public()
returns table(venue_id bigint, coll text, keys text[], start_at timestamptz, end_at timestamptz)
language sql stable security definer set search_path=public as $$
  select venue_id,coll,keys,start_at,end_at from public.records
  where active and cardinality(keys)>0 and end_at>now()-interval '1 hour'
$$;
revoke all on function public.busy_public() from public;
grant execute on function public.busy_public() to authenticated;

-- 3-bosqich (davomi): ovqat buyurtmalari
alter table public.records drop constraint if exists records_coll_check;
alter table public.records add constraint records_coll_check check (coll in ('B','R','OB','VO','BO'));
drop policy if exists rec_ins on public.records;
create policy rec_ins on public.records for insert to authenticated
  with check ((client_id=auth.uid() and coll in ('B','R','BO')) or public.owns_venue(venue_id));
