-- Un weekly nunca queda fechado en una semana futura (30/11/2026: el de Vir del martes 24/11 quedó como «semana del 30/11»
-- y el lunes 30 la app le decía que ya lo había hecho). Se permite el lunes siguiente solo si se manda el domingo.
create or replace function public.weekly_sin_futuro()
returns trigger language plpgsql set search_path = public as $$
declare hoy date := (now() at time zone 'America/Argentina/Buenos_Aires')::date;
begin
  if new.semana > date_trunc('week', hoy + 1)::date then
    new.semana := date_trunc('week', hoy)::date;
  end if;
  return new;
end $$;

drop trigger if exists weekly_sin_futuro on public.weekly;
create trigger weekly_sin_futuro before insert or update of semana on public.weekly
for each row execute function public.weekly_sin_futuro();
