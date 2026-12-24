-- El desafío del día ahora se juega hasta el final: los puntos salen de la diferencia,
-- de lo rápido que se logró y, si se escapó, de lo que se aguantó.
--
-- `margin` queda nulo en los resultados anotados con la regla anterior: el primer intento
-- con la nueva los reemplaza. La función vieja de cuatro parámetros se deja para que la
-- versión publicada siga andando mientras sale la nueva.

ALTER TABLE public.game_challenge_scores ADD COLUMN IF NOT EXISTS margin INTEGER;

-- Guarda solo si mejora lo que había. Una sola sentencia: dos envíos a la vez no se pisan.
CREATE OR REPLACE FUNCTION public.game_challenge_submit(p_user UUID, p_day DATE, p_ms INTEGER, p_points INTEGER, p_margin INTEGER)
RETURNS VOID LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    INSERT INTO public.game_challenge_scores AS s (user_id, day, ms, points, margin) VALUES (p_user, p_day, p_ms, p_points, p_margin)
    ON CONFLICT (user_id, day) DO UPDATE SET ms = EXCLUDED.ms, points = EXCLUDED.points, margin = EXCLUDED.margin, created_at = now()
    WHERE s.margin IS NULL OR EXCLUDED.points > s.points OR (EXCLUDED.points = s.points AND EXCLUDED.ms < s.ms);
$$;

-- Lo mismo de antes, con la diferencia cuando se pide un día. Cambia lo que devuelve, así que hay que crearla de nuevo.
DROP FUNCTION IF EXISTS public.game_challenge_board(DATE, UUID, INTEGER);
CREATE FUNCTION public.game_challenge_board(p_day DATE, p_user UUID, p_limit INTEGER DEFAULT 50)
RETURNS TABLE (pos BIGINT, nick TEXT, points BIGINT, ms BIGINT, days BIGINT, me BOOLEAN, margin INTEGER)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    WITH t AS (
        SELECT s.user_id, sum(s.points) AS points, sum(s.ms) AS ms, count(*) AS days, max(s.created_at) AS at,
            CASE WHEN p_day IS NULL THEN NULL ELSE max(s.margin) END AS margin
        FROM public.game_challenge_scores s WHERE p_day IS NULL OR s.day = p_day GROUP BY s.user_id
    ), r AS (SELECT t.*, row_number() OVER (ORDER BY t.points DESC, t.ms, t.at, t.user_id) AS pos FROM t)
    SELECT r.pos, p.nick, r.points, r.ms, r.days, r.user_id IS NOT DISTINCT FROM p_user, r.margin
    FROM r JOIN public.game_challenge_players p ON p.user_id = r.user_id
    WHERE r.pos <= least(greatest(p_limit, 1), 100) OR r.user_id = p_user ORDER BY r.pos;
$$;

REVOKE ALL ON FUNCTION public.game_challenge_submit(UUID, DATE, INTEGER, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_challenge_board(DATE, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_challenge_submit(UUID, DATE, INTEGER, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_challenge_board(DATE, UUID, INTEGER) TO service_role;
