-- RCPV 7 Rising — controle de acesso administrativo
-- Execute este arquivo uma única vez no SQL Editor do projeto Supabase.
-- O primeiro usuário é promovido a owner pelo UUID confirmado pelo responsável.

create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('owner', 'admin')),
  created_at timestamptz not null default now()
);

alter table public.admins drop constraint if exists admins_role_check;
alter table public.admins add constraint admins_role_check check (role in ('owner', 'admin', 'moderator'));

alter table public.admins enable row level security;

create or replace function public.current_admin_role()
returns text
language sql
stable
security definer
set search_path = public
set row_security = off
as $$
  select a.role
  from public.admins as a
  where a.user_id = auth.uid()
  limit 1;
$$;

revoke all on function public.current_admin_role() from public;
grant execute on function public.current_admin_role() to authenticated;

drop policy if exists admins_select_admins on public.admins;
drop policy if exists admins_insert_owner on public.admins;
drop policy if exists admins_update_owner on public.admins;
drop policy if exists admins_delete_owner on public.admins;

create policy admins_select_admins
on public.admins
for select
to authenticated
using (public.current_admin_role() in ('owner', 'admin'));

create policy admins_insert_owner
on public.admins
for insert
to authenticated
with check (public.current_admin_role() = 'owner');

create policy admins_update_owner
on public.admins
for update
to authenticated
using (public.current_admin_role() = 'owner')
with check (public.current_admin_role() = 'owner');

create policy admins_delete_owner
on public.admins
for delete
to authenticated
using (public.current_admin_role() = 'owner');

grant select, insert, update, delete on public.admins to authenticated;

-- Promove somente a conta confirmada pelo responsável.
insert into public.admins (user_id, email, role)
select
  u.id,
  coalesce(u.email, 'romuloclayton157@gmail.com'),
  'owner'
from auth.users as u
where u.id = '4910ff91-e527-422e-a7ac-4ae2a0d057c1'::uuid
on conflict (user_id) do update
set email = excluded.email,
    role = 'owner';
