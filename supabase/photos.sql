-- Bron.uz: joy rasmlari uchun Storage
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('venue-photos','venue-photos',true,3145728,array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public=true,file_size_limit=3145728,allowed_mime_types=array['image/jpeg','image/png','image/webp'];
drop policy if exists vp_ins on storage.objects;
create policy vp_ins on storage.objects for insert to authenticated
  with check (bucket_id='venue-photos' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists vp_del on storage.objects;
create policy vp_del on storage.objects for delete to authenticated
  using (bucket_id='venue-photos' and (storage.foldername(name))[1]=auth.uid()::text);
