-- Un torneo nuevo nace activo.
--
-- `is_active` lo calcula el trigger a partir de `status`: con el default en 'draft', un alta
-- por script o importacion que no dijera el estado quedaba oculta sin que nadie se enterara
-- (26 torneos con partidos estaban asi). Quien quiera un borrador lo pide con status = 'draft'.
-- Los torneos que ya existen no cambian.
alter table public.tournaments alter column status set default 'published';
