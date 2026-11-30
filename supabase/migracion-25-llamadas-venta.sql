-- Migración 25 · Llamadas de venta (Flor, 30/11: "una solapa donde me pones la llamada de venta del día y todas las cosas listas").
-- Solo la ve Flor (admin). Cada fila es una discovery call: la prepara la tarea de las llamadas de venta o Claude,
-- con los links a la carpeta de Drive (hoja de llamada, propuesta en PDF y en Word).

create table if not exists public.llamadas_venta (
  id            bigint generated always as identity primary key,
  fecha         date not null,
  inicio        timestamptz,
  nombre        text not null,
  pais          text,
  origen        text,                         -- cómo llegó (DM, anuncio, READY…)
  meet          text,
  carpeta       text,                         -- carpeta de Drive de la prospecta
  hoja          text,                         -- hoja de llamada (PDF)
  propuesta_pdf text,                         -- la que se le manda
  propuesta_doc text,                         -- la editable (Word)
  link_pago     text,
  sabes         text,                         -- lo que contó por DM, una línea por idea
  falta         text,                         -- lo que falta averiguar en la llamada
  ojo           text,                         -- recordatorios para Flor, una línea por idea
  estado        text not null default 'agendada', -- agendada · pagó · lo piensa · no por ahora · no se presentó
  seguimiento   date,                         -- cuándo le escribe si quedó pensándolo
  notas         text,                         -- lo que pasó en la llamada
  creado        timestamptz not null default now(),
  actualizado   timestamptz not null default now(),
  unique (fecha, nombre)
);

alter table public.llamadas_venta enable row level security;
drop policy if exists llamadas_venta_admin on public.llamadas_venta;
create policy llamadas_venta_admin on public.llamadas_venta for all using (public.es_admin()) with check (public.es_admin());
