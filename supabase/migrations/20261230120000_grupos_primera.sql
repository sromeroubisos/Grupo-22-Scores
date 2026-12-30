-- Grupos de amigos de Primera: compiten por los puntos contra el Rival de la semana.
--
-- Igual que el desafío del día, nadie toca estas tablas desde el navegador: todo pasa por
-- /api/juegos/grupos, que calcula los puntos en el servidor. RLS prendida y ninguna política.
-- Se entra con un código y se ve solo el apodo de cada uno, nunca el nombre ni el mail.

CREATE TABLE IF NOT EXISTS public.game_groups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    sport TEXT NOT NULL,
    -- La semana en que se armó: la tabla general cuenta desde ahí.
    week INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT game_groups_code_shape CHECK (code ~ '^[A-Z2-9]{6}$'),
    CONSTRAINT game_groups_name_length CHECK (char_length(name) BETWEEN 3 AND 16),
    CONSTRAINT game_groups_sport_known CHECK (sport IN ('rugby', 'hockey'))
);

CREATE TABLE IF NOT EXISTS public.game_group_members (
    group_id UUID NOT NULL REFERENCES public.game_groups(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES public.game_challenge_players(user_id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (group_id, user_id)
);
CREATE INDEX IF NOT EXISTS game_group_members_user_idx ON public.game_group_members (user_id);

CREATE TABLE IF NOT EXISTS public.game_week_scores (
    user_id UUID NOT NULL REFERENCES public.game_challenge_players(user_id) ON DELETE CASCADE,
    sport TEXT NOT NULL,
    week INTEGER NOT NULL,
    points INTEGER NOT NULL,
    margin INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, sport, week),
    CONSTRAINT game_week_scores_sport_known CHECK (sport IN ('rugby', 'hockey')),
    CONSTRAINT game_week_scores_points_range CHECK (points BETWEEN 0 AND 1000)
);

ALTER TABLE public.game_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_group_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_week_scores ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_groups, public.game_group_members, public.game_week_scores FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_groups, public.game_group_members, public.game_week_scores TO service_role;

-- Guarda solo si mejora lo que había. Una sola sentencia: dos envíos a la vez no se pisan.
CREATE OR REPLACE FUNCTION public.game_week_submit(p_user UUID, p_sport TEXT, p_week INTEGER, p_points INTEGER, p_margin INTEGER)
RETURNS VOID LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    INSERT INTO public.game_week_scores AS s (user_id, sport, week, points, margin) VALUES (p_user, p_sport, p_week, p_points, p_margin)
    ON CONFLICT (user_id, sport, week) DO UPDATE SET points = EXCLUDED.points, margin = EXCLUDED.margin, created_at = now()
    WHERE EXCLUDED.points > s.points;
$$;

-- Entra al grupo si hay lugar. Bloquea el grupo mientras cuenta: dos que entran a la vez no pasan el tope.
CREATE OR REPLACE FUNCTION public.game_group_join(p_user UUID, p_code TEXT, p_sport TEXT, p_people INTEGER, p_groups INTEGER)
RETURNS TEXT LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE g UUID;
BEGIN
    SELECT id INTO g FROM public.game_groups WHERE code = p_code AND sport = p_sport FOR UPDATE;
    IF g IS NULL THEN RETURN 'no'; END IF;
    IF EXISTS (SELECT 1 FROM public.game_group_members WHERE group_id = g AND user_id = p_user) THEN RETURN 'ok'; END IF;
    IF (SELECT count(*) FROM public.game_group_members WHERE group_id = g) >= p_people THEN RETURN 'lleno'; END IF;
    IF (SELECT count(*) FROM public.game_group_members m JOIN public.game_groups q ON q.id = m.group_id WHERE m.user_id = p_user AND q.sport = p_sport) >= p_groups THEN RETURN 'muchos'; END IF;
    INSERT INTO public.game_group_members (group_id, user_id) VALUES (g, p_user);
    RETURN 'ok';
END $$;

-- Sale del grupo. Si no queda nadie, el grupo se borra.
CREATE OR REPLACE FUNCTION public.game_group_leave(p_user UUID, p_group UUID)
RETURNS VOID LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    PERFORM 1 FROM public.game_groups WHERE id = p_group FOR UPDATE;
    DELETE FROM public.game_group_members WHERE group_id = p_group AND user_id = p_user;
    DELETE FROM public.game_groups q WHERE q.id = p_group AND NOT EXISTS (SELECT 1 FROM public.game_group_members m WHERE m.group_id = q.id);
END $$;

-- Las tablas de todos los grupos de una persona: la semana pedida y el total desde que se armó cada uno. Van también los que no jugaron.
CREATE OR REPLACE FUNCTION public.game_group_boards(p_user UUID, p_sport TEXT, p_week INTEGER)
RETURNS TABLE (id UUID, code TEXT, name TEXT, nick TEXT, me BOOLEAN, week_points INTEGER, week_margin INTEGER, points BIGINT, weeks BIGINT)
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    SELECT g.id, g.code, g.name, p.nick, m.user_id = p_user,
        max(s.points) FILTER (WHERE s.week = p_week), max(s.margin) FILTER (WHERE s.week = p_week), coalesce(sum(s.points), 0), count(s.week)
    FROM public.game_group_members yo
    JOIN public.game_groups g ON g.id = yo.group_id AND g.sport = p_sport
    JOIN public.game_group_members m ON m.group_id = g.id
    JOIN public.game_challenge_players p ON p.user_id = m.user_id
    LEFT JOIN public.game_week_scores s ON s.user_id = m.user_id AND s.sport = g.sport AND s.week >= g.week
    WHERE yo.user_id = p_user
    GROUP BY g.id, g.code, g.name, g.created_at, p.nick, m.user_id ORDER BY g.created_at, g.id, p.nick;
$$;

REVOKE ALL ON FUNCTION public.game_week_submit(UUID, TEXT, INTEGER, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_group_join(UUID, TEXT, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_group_leave(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_group_boards(UUID, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_week_submit(UUID, TEXT, INTEGER, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_group_join(UUID, TEXT, TEXT, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_group_leave(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_group_boards(UUID, TEXT, INTEGER) TO service_role;
