-- Bron.uz: push bildirishnomalar
create extension if not exists pg_net with schema extensions;

create table if not exists public.push_subs(
  endpoint text primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  p256dh text not null,
  auth text not null,
  created_at timestamptz not null default now()
);
create index if not exists push_user_idx on public.push_subs(user_id);
alter table public.push_subs enable row level security;

create or replace function public.reg_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path=public as $$
begin
  if auth.uid() is null then raise exception 'login'; end if;
  delete from public.push_subs where endpoint=p_endpoint;
  insert into public.push_subs(endpoint,user_id,p256dh,auth) values(p_endpoint,auth.uid(),p_p256dh,p_auth);
end $$;
create or replace function public.unreg_push(p_endpoint text) returns void
language sql security definer set search_path=public as $$
  delete from public.push_subs where endpoint=p_endpoint and user_id=auth.uid()
$$;
revoke all on function public.reg_push(text,text,text) from public;
revoke all on function public.unreg_push(text) from public;
grant execute on function public.reg_push(text,text,text) to authenticated;
grant execute on function public.unreg_push(text) to authenticated;

create or replace function public.trg_push() returns trigger
language plpgsql security definer set search_path=public as $$
begin
  if new.coll in ('B','R','BO') then
    begin
      perform net.http_post(
        url:='https://yzuzeqkeokvlbkmyimyc.supabase.co/functions/v1/push',
        headers:=jsonb_build_object('Content-Type','application/json','x-bron-key','PUSH_KEY_QIYMATI'),
        body:=jsonb_build_object('op',TG_OP,'new',to_jsonb(new),'old',case when TG_OP='UPDATE' then to_jsonb(old) else null end));
    exception when others then null;
    end;
  end if;
  return null;
end $$;
drop trigger if exists rec_push on public.records;
create trigger rec_push after insert or update on public.records for each row execute function public.trg_push();
