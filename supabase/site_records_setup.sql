-- RCPV 7 Rising — cadastros do campeonato pelo painel administrativo
-- Execute no SQL Editor do Supabase depois de admin_setup.sql e site_cms_setup.sql.

create table if not exists public.site_records (
  id uuid primary key default gen_random_uuid(),
  record_type text not null check (record_type in ('equipes','jogadores','campeonatos','temporadas','partidas','artilharia','premiacoes','depoimentos','ocorrencias','regulamentos','noticias')),
  title text not null,
  data jsonb not null default '{}'::jsonb,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.site_records drop constraint if exists site_records_record_type_check;
alter table public.site_records add constraint site_records_record_type_check check (record_type in ('equipes','jogadores','campeonatos','temporadas','partidas','artilharia','premiacoes','depoimentos','ocorrencias','regulamentos','noticias'));

alter table public.site_records enable row level security;

drop policy if exists site_records_public_read on public.site_records;
drop policy if exists site_records_admin_insert on public.site_records;
drop policy if exists site_records_admin_update on public.site_records;
drop policy if exists site_records_admin_delete on public.site_records;

create policy site_records_public_read
on public.site_records for select
to anon, authenticated using (true);

create policy site_records_admin_insert
on public.site_records for insert
to authenticated
with check (public.current_admin_role() in ('owner','admin','moderator','moderador'));

create policy site_records_admin_update
on public.site_records for update
to authenticated
using (public.current_admin_role() in ('owner','admin','moderator','moderador'))
with check (public.current_admin_role() in ('owner','admin','moderator','moderador'));

create policy site_records_admin_delete
on public.site_records for delete
to authenticated
using (public.current_admin_role() in ('owner','admin','moderator','moderador'));

grant select on public.site_records to anon, authenticated;
grant insert, update, delete on public.site_records to authenticated;

create index if not exists site_records_type_order_idx
on public.site_records(record_type, sort_order, created_at desc);


-- Índices adicionais para consultas públicas e painel administrativo.
create index if not exists site_records_updated_at_idx
on public.site_records(updated_at desc);
create index if not exists site_records_created_at_idx
on public.site_records(created_at desc);

-- Permite que o Supabase Realtime publique as alterações dos registros.
do $$
begin
  alter publication supabase_realtime add table public.site_records;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;
