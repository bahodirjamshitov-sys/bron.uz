create or replace function public.trg_push() returns trigger
language plpgsql security definer set search_path=public as $$
declare o uuid; s jsonb;
begin
  if new.coll in ('B','R','BO') then
    begin
      select owner_id into o from public.venues where id=new.venue_id;
      select coalesce(jsonb_agg(jsonb_build_object('user_id',user_id,'endpoint',endpoint,'p256dh',p256dh,'auth',auth)),'[]'::jsonb)
        into s from public.push_subs where user_id=o or user_id=new.client_id;
      perform net.http_post(
        url:='https://yzuzeqkeokvlbkmyimyc.supabase.co/functions/v1/push',
        headers:=jsonb_build_object('Content-Type','application/json','x-bron-key','PUSH_KEY_QIYMATI'),
        body:=jsonb_build_object('op',TG_OP,'new',to_jsonb(new),'old',case when TG_OP='UPDATE' then to_jsonb(old) else null end,'owner_id',o,'subs',s));
    exception when others then null;
    end;
  end if;
  return null;
end $$;
