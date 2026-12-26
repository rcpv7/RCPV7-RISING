-- RCPV 7 Rising • inscrições públicas no módulo de campeonatos
-- Execute depois de site_records_setup.sql e admin_setup.sql.
-- Visitantes podem enviar apenas inscrições de equipes não aprovadas.
drop policy if exists site_records_public_team_registration on public.site_records;
create policy site_records_public_team_registration
on public.site_records for insert
to anon, authenticated
with check (
  record_type = 'equipes'
  and coalesce(data->>'approved','false') = 'false'
  and nullif(trim(title),'') is not null
);
grant insert on public.site_records to anon, authenticated;
