-- Campeón automático: nunca en un torneo de circuito (2026-11-29).
-- En un circuito (SVNS) cada etapa se juega con cuadro y tiene su "Final", pero el
-- campeón de la temporada sale de la tabla general a fin de año, no de la final de
-- una etapa. Con una sola etapa jugada la regla de "una sola final en la temporada"
-- coronaba al ganador de Dubái como campeón de todo el SVNS 1.
create or replace function public.g22_campeon_por_final(p_match_id uuid)
returns text
language plpgsql
security definer
set search_path to 'public'
as $function$
declare
  v record;
  v_h numeric;
  v_a numeric;
  v_ganador text;
  v_season uuid;
  v_actual text;
  v_fuente text;
  v_cand int;
  v_pref int;
  v_es_pref boolean;
  c_excluir constant text :=
    '(repechaje|repechage|rev[aá]lida|puesto|descenso|permanencia|plata|bronce|reclasific|promoci|consuelo|ascenso|clasificaci|reubicaci|apertura|clausura|est[ií]mulo)';
  c_pref constant text := '(oro|campe[oó]n|campeonato|titular|principal)';
begin
  select m.id, m.tournament_id, m.status, m.home_club_id, m.away_club_id, m.score, m.round_uuid,
         coalesce(m.season_id, r.season_id) as season_id,
         r.name as ronda, p.phase_type, p.name as fase
    into v
    from public.matches m
    join public.tournament_rounds r on r.id = m.round_uuid
    join public.tournament_phases p on p.id = r.phase_id
   where m.id = p_match_id;

  if not found or v.status <> 'final' then return null; end if;
  if not public.g22_es_ronda_final(v.ronda) then return null; end if;
  if v.phase_type not in ('playoff', 'knockout', 'league') then return null; end if;
  if v.fase ~* c_excluir then return null; end if;
  if exists (select 1 from public.tournaments t where t.id = v.tournament_id and t.format = 'circuit') then
    return null;
  end if;

  v_season := v.season_id;
  if v_season is null then
    select s.id into v_season from public.tournament_seasons s
     where s.tournament_id = v.tournament_id
       and (select count(*) from public.tournament_seasons s2 where s2.tournament_id = v.tournament_id) = 1;
  end if;
  if v_season is null then return null; end if;

  if (select count(*) from public.matches x
       where x.round_uuid = v.round_uuid and x.status <> 'postponed') <> 1 then
    return null;
  end if;

  -- Finales candidatas de la temporada (misma regla de exclusión por fase).
  select count(*),
         count(*) filter (where (p2.name || ' ' || r2.name) ~* c_pref),
         coalesce(bool_or(m2.id = p_match_id and (p2.name || ' ' || r2.name) ~* c_pref), false)
    into v_cand, v_pref, v_es_pref
    from public.matches m2
    join public.tournament_rounds r2 on r2.id = m2.round_uuid
    join public.tournament_phases p2 on p2.id = r2.phase_id
   where coalesce(m2.season_id, r2.season_id) = v_season
     and m2.status <> 'postponed'
     and public.g22_es_ronda_final(r2.name)
     and p2.phase_type in ('playoff', 'knockout', 'league')
     and p2.name !~* c_excluir;

  if v_cand <> 1 then
    -- Varias finales: manda la única marcada como principal (Oro, Campeonato…).
    if not (v_pref = 1 and v_es_pref) then return null; end if;
  end if;

  v_h := case when (v.score->>'home') ~ '^\d+(\.\d+)?$' then (v.score->>'home')::numeric end;
  v_a := case when (v.score->>'away') ~ '^\d+(\.\d+)?$' then (v.score->>'away')::numeric end;
  if v_h is null or v_a is null or v_h = v_a then return null; end if;
  v_ganador := case when v_h > v_a then v.home_club_id else v.away_club_id end;
  if v_ganador is null then return null; end if;

  select s.champion_club_id, s.settings->>'champion_source'
    into v_actual, v_fuente
    from public.tournament_seasons s
   where s.id = v_season
   for update;
  if not found then return null; end if;
  if v_actual is not null and coalesce(v_fuente, '') <> 'final_automatica' then return null; end if;
  if v_actual is not distinct from v_ganador then return v_ganador; end if;

  update public.tournament_seasons
     set champion_club_id = v_ganador,
         settings = coalesce(settings, '{}'::jsonb)
                    || jsonb_build_object('champion_source', 'final_automatica',
                                          'champion_match_id', p_match_id::text)
   where id = v_season;

  return v_ganador;
end;
$function$;

-- Los campeones que puso la regla en circuitos se borran (nunca los cargados a mano).
update public.tournament_seasons s
   set champion_club_id = null,
       settings = s.settings - 'champion_source' - 'champion_match_id'
  from public.tournaments t
 where t.id = s.tournament_id
   and t.format = 'circuit'
   and s.settings->>'champion_source' = 'final_automatica';
