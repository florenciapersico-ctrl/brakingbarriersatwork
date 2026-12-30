-- Migración 26 (30/12/2026, aplicada): videos de las clases dentro de la app («Mi programa»).
-- Los ids de Drive no van en el repo (es público): se cargan en la tabla. Solo los lee una alumna activa con sesión, o Flor.
create table if not exists public.clases_video (id text primary key, drive_id text not null, actualizado timestamptz not null default now());
alter table public.clases_video enable row level security;
create policy p_clases_video_leer on public.clases_video for select to authenticated using (exists (select 1 from public.perfiles p where p.id = (select auth.uid()) and p.activa is not false));
create policy p_clases_video_admin on public.clases_video for all to authenticated using (public.es_admin()) with check (public.es_admin());
revoke all on public.clases_video from anon;
grant select, insert, update, delete on public.clases_video to authenticated;
