-- RCPV7 Rising: bucket exclusivo para vídeos dos Grandes Jogos.
-- Execute uma vez no SQL Editor do Supabase.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rcpv7-videos',
  'rcpv7-videos',
  true,
  157286400,
  array['video/mp4','video/webm','video/quicktime']
)
on conflict (id) do update
set public = true,
    file_size_limit = 157286400,
    allowed_mime_types = array['video/mp4','video/webm','video/quicktime'];

drop policy if exists rcpv7_videos_public_read on storage.objects;
drop policy if exists rcpv7_videos_admin_insert on storage.objects;
drop policy if exists rcpv7_videos_admin_update on storage.objects;
drop policy if exists rcpv7_videos_admin_delete on storage.objects;

create policy rcpv7_videos_public_read
on storage.objects for select
to anon, authenticated
using (bucket_id = 'rcpv7-videos');

create policy rcpv7_videos_admin_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'rcpv7-videos'
  and public.current_admin_role() in ('owner', 'admin', 'moderator')
);

create policy rcpv7_videos_admin_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'rcpv7-videos'
  and public.current_admin_role() in ('owner', 'admin', 'moderator')
)
with check (
  bucket_id = 'rcpv7-videos'
  and public.current_admin_role() in ('owner', 'admin', 'moderator')
);

create policy rcpv7_videos_admin_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'rcpv7-videos'
  and public.current_admin_role() in ('owner', 'admin', 'moderator')
);
