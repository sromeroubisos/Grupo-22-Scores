-- El desafío del día de Primera Rugby: apodo de cada jugador y su mejor tiempo por día.
--
-- Nadie escribe ni lee estas tablas desde el navegador: todo pasa por
-- /api/juegos/desafio, que calcula los puntos en el servidor. Por eso tienen RLS
-- prendida y ninguna política. El apodo lo elige cada uno: la tabla mundial
-- nunca muestra el nombre ni el mail de la cuenta.

CREATE TABLE IF NOT EXISTS public.game_challenge_players (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    nick TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT game_challenge_players_nick_length CHECK (char_length(nick) BETWEEN 3 AND 16)
);
CREATE UNIQUE INDEX IF NOT EXISTS game_challenge_players_nick_key ON public.game_challenge_players (lower(nick));

CREATE TABLE IF NOT EXISTS public.game_challenge_scores (
    user_id UUID NOT NULL REFERENCES public.game_challenge_players(user_id) ON DELETE CASCADE,
    day DATE NOT NULL,
    ms INTEGER NOT NULL,
    points INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, day),
    CONSTRAINT game_challenge_scores_ms_range CHECK (ms BETWEEN 1 AND 600000),
    CONSTRAINT game_challenge_scores_points_range CHECK (points BETWEEN 0 AND 1000)
);
CREATE INDEX IF NOT EXISTS game_challenge_scores_day_idx ON public.game_challenge_scores (day, points DESC, ms, created_at);

ALTER TABLE public.game_challenge_players ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_challenge_scores ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_challenge_players, public.game_challenge_scores FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_challenge_players, public.game_challenge_scores TO service_role;

-- Guarda solo si mejora lo que había. Una sola sentencia: dos envíos a la vez no se pisan.
CREATE OR REPLACE FUNCTION public.game_challenge_submit(p_user UUID, p_day DATE, p_ms INTEGER, p_points INTEGER)
RETURNS VOID LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    INSERT INTO public.game_challenge_scores AS s (user_id, day, ms, points) VALUES (p_user, p_day, p_ms, p_points)
    ON CONFLICT (user_id, day) DO UPDATE SET ms = EXCLUDED.ms, points = EXCLUDED.points, created_at = now() WHERE EXCLUDED.ms < s.ms;
$$;

-- Los primeros de un día (p_day) o de siempre (p_day nulo), y siempre la fila de quien pregunta.
CREATE OR REPLACE FUNCTION public.game_challenge_board(p_day DATE, p_user UUID, p_limit INTEGER DEFAULT 50)
RETURNS TABLE (pos BIGINT, nick TEXT, points BIGINT, ms BIGINT, days BIGINT, me BOOLEAN)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    WITH t AS (
        SELECT s.user_id, sum(s.points) AS points, sum(s.ms) AS ms, count(*) AS days, max(s.created_at) AS at
        FROM public.game_challenge_scores s WHERE p_day IS NULL OR s.day = p_day GROUP BY s.user_id
    ), r AS (SELECT t.*, row_number() OVER (ORDER BY t.points DESC, t.ms, t.at, t.user_id) AS pos FROM t)
    SELECT r.pos, p.nick, r.points, r.ms, r.days, r.user_id IS NOT DISTINCT FROM p_user
    FROM r JOIN public.game_challenge_players p ON p.user_id = r.user_id
    WHERE r.pos <= least(greatest(p_limit, 1), 100) OR r.user_id = p_user ORDER BY r.pos;
$$;
REVOKE ALL ON FUNCTION public.game_challenge_submit(UUID, DATE, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_challenge_board(DATE, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_challenge_submit(UUID, DATE, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_challenge_board(DATE, UUID, INTEGER) TO service_role;
