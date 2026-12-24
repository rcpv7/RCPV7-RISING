-- RCPV 7 Rising: conteúdo editável pelo painel administrativo
-- Execute este arquivo uma única vez no SQL Editor do Supabase.

create table if not exists public.site_content (
  content_key text primary key,
  content_value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.site_content enable row level security;

drop policy if exists site_content_public_read on public.site_content;
drop policy if exists site_content_admin_insert on public.site_content;
drop policy if exists site_content_admin_update on public.site_content;
drop policy if exists site_content_admin_delete on public.site_content;

create policy site_content_public_read
on public.site_content for select
to anon, authenticated
using (true);

create policy site_content_admin_insert
on public.site_content for insert
to authenticated
with check (public.current_admin_role() in ('owner', 'admin', 'moderator'));

create policy site_content_admin_update
on public.site_content for update
to authenticated
using (public.current_admin_role() in ('owner', 'admin', 'moderator'))
with check (public.current_admin_role() in ('owner', 'admin', 'moderator'));

create policy site_content_admin_delete
on public.site_content for delete
to authenticated
using (public.current_admin_role() in ('owner', 'admin', 'moderator'));

grant select on public.site_content to anon, authenticated;
grant insert, update, delete on public.site_content to authenticated;

-- Bucket público para imagens do site; gravação restrita a owner/admin.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'rcpv7-assets',
  'rcpv7-assets',
  true,
  8388608,
  array['image/jpeg','image/png','image/webp','image/gif']
)
on conflict (id) do update
set public = true,
    file_size_limit = 8388608,
    allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists rcpv7_assets_public_read on storage.objects;
drop policy if exists rcpv7_assets_admin_insert on storage.objects;
drop policy if exists rcpv7_assets_admin_update on storage.objects;
drop policy if exists rcpv7_assets_admin_delete on storage.objects;

create policy rcpv7_assets_public_read
on storage.objects for select
to anon, authenticated
using (bucket_id = 'rcpv7-assets');

create policy rcpv7_assets_admin_insert
on storage.objects for insert
to authenticated
with check (
  bucket_id = 'rcpv7-assets'
  and public.current_admin_role() in ('owner', 'admin', 'moderator')
);

create policy rcpv7_assets_admin_update
on storage.objects for update
to authenticated
using (
  bucket_id = 'rcpv7-assets'
  and public.current_admin_role() in ('owner', 'admin', 'moderator')
)
with check (
  bucket_id = 'rcpv7-assets'
  and public.current_admin_role() in ('owner', 'admin', 'moderator')
);

create policy rcpv7_assets_admin_delete
on storage.objects for delete
to authenticated
using (
  bucket_id = 'rcpv7-assets'
  and public.current_admin_role() in ('owner', 'admin', 'moderator')
);
