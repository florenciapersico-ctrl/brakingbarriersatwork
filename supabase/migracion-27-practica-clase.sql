-- Migración 27 (30/12/2026): «Llévalo a tu trabajo» pensado para cada alumna, clase por clase.
-- Los textos NO van al repo (son de cada alumna). visible = false hasta que Flor los aprueba.
create table if not exists public.practica_clase (
  alumna_id uuid not null references public.perfiles(id) on delete cascade,
  clase text not null, texto text not null, visible boolean not null default false,
  actualizado timestamptz not null default now(), primary key (alumna_id, clase));
alter table public.practica_clase enable row level security;
create policy p_practica_clase_leer on public.practica_clase for select to authenticated using (alumna_id = (select auth.uid()) and visible);
create policy p_practica_clase_admin on public.practica_clase for all to authenticated using (es_admin()) with check (es_admin());
