-- RCPV7 Rising: permitir que cada usuário autenticado envie sua própria inscrição.
-- A inscrição permanece pendente; aprovação, edição e exclusão continuam administrativas.

alter table public.site_records enable row level security;

drop policy if exists site_records_team_signup_insert on public.site_records;

create policy site_records_team_signup_insert
on public.site_records
for insert
to authenticated
with check (
  record_type = 'equipes'
  and coalesce(data->>'submitted_by', '') = auth.uid()::text
  and coalesce(data->>'approved', 'false') = 'false'
);

grant insert on public.site_records to authenticated;
