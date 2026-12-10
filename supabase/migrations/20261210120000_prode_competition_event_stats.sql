-- Contadores de eventos por competencia del prode, contados en la base.
--
-- El lobby (/prode, /prode/competencias, /api/prode/competitions) bajaba TODAS las
-- filas de prode_events (6025 al 10/12/2026) para contarlas en Node. Además de
-- gastar egress, PostgREST corta en 1000 filas: los contadores de la mayoría de
-- las competencias salían en cero o a medias. Esto devuelve una fila por
-- competencia.
--
-- SECURITY INVOKER (el default): respeta las mismas políticas RLS que la lectura
-- directa de prode_events.
create or replace function public.prode_competition_event_stats(p_competition_ids uuid[])
returns table (
    competition_id uuid,
    total integer,
    open integer,
    live integer,
    finished integer,
    next_lock_at timestamptz
)
language sql
stable
set search_path = public
as $$
    select
        e.competition_id,
        count(*)::integer as total,
        count(*) filter (where e.locks_at > now())::integer as open,
        count(*) filter (where e.status = 'live')::integer as live,
        count(*) filter (where e.status in ('final', 'scored'))::integer as finished,
        min(e.locks_at) filter (where e.locks_at > now()) as next_lock_at
    from public.prode_events e
    where e.competition_id = any(p_competition_ids)
    group by e.competition_id;
$$;

grant execute on function public.prode_competition_event_stats(uuid[]) to anon, authenticated, service_role;
