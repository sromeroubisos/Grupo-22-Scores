-- La Comunidad de Primera Rugby y Primera Hockey: bases de datos (clubes, planteles, divisiones) y packs de logos que
-- arma un usuario y otros se bajan. Acá queda la ficha; el archivo va al depósito privado `game-packs`.
--
-- Nadie lee ni escribe la tabla ni el depósito desde el navegador: todo pasa por /api/juegos/comunidad, que abre el
-- archivo y lo revisa. Por eso la tabla tiene RLS prendida y ninguna política. El archivo se sube y se baja con un
-- permiso de un solo uso que da esa API. Nada se ve hasta que alguien del equipo lo aprueba.

BEGIN;

CREATE TABLE IF NOT EXISTS public.game_packs (
    id UUID PRIMARY KEY,
    -- Se firma con el apodo, así que hay que tener uno. Si lo cambia, cambia también acá.
    user_id UUID NOT NULL REFERENCES public.game_challenge_players(user_id) ON DELETE CASCADE,
    kind TEXT NOT NULL,
    -- Un pack de logos puede traer de los dos: queda en null.
    sport TEXT,
    title TEXT NOT NULL,
    state TEXT NOT NULL DEFAULT 'subiendo',
    -- Por qué no se aprobó, para quien lo publicó.
    why TEXT,
    size INTEGER NOT NULL DEFAULT 0,
    -- Lo que trae, contado por el servidor al revisarlo.
    summary JSONB NOT NULL DEFAULT '{}'::jsonb,
    downloads INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    published_at TIMESTAMPTZ,
    CONSTRAINT game_packs_kind CHECK (kind IN ('base', 'logos')),
    CONSTRAINT game_packs_sport CHECK (CASE WHEN sport IS NULL THEN kind = 'logos' ELSE sport IN ('rugby', 'hockey') END),
    CONSTRAINT game_packs_title CHECK (char_length(title) BETWEEN 3 AND 40),
    CONSTRAINT game_packs_state CHECK (state IN ('subiendo', 'revision', 'publicado', 'rechazado')),
    CONSTRAINT game_packs_why CHECK (why IS NULL OR char_length(why) <= 200),
    CONSTRAINT game_packs_summary CHECK (jsonb_typeof(summary) = 'object' AND octet_length(summary::text) <= 6000)
);
CREATE INDEX IF NOT EXISTS game_packs_shown_idx ON public.game_packs (kind, published_at DESC) WHERE state = 'publicado';
CREATE INDEX IF NOT EXISTS game_packs_wait_idx ON public.game_packs (created_at) WHERE state = 'revision';
CREATE INDEX IF NOT EXISTS game_packs_user_idx ON public.game_packs (user_id, created_at);

CREATE TABLE IF NOT EXISTS public.game_pack_reports (
    pack_id UUID NOT NULL REFERENCES public.game_packs(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (pack_id, user_id)
);
CREATE INDEX IF NOT EXISTS game_pack_reports_user_idx ON public.game_pack_reports (user_id);

ALTER TABLE public.game_packs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.game_pack_reports ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_packs, public.game_pack_reports FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_packs, public.game_pack_reports TO service_role;

-- Abre una publicación. Devuelve ok, sin-apodo, lleno (ya tiene p_max de ese tipo) o mucho (demasiadas en un día).
CREATE OR REPLACE FUNCTION public.game_pack_start(p_id UUID, p_user UUID, p_kind TEXT, p_sport TEXT, p_title TEXT, p_max INTEGER, p_day INTEGER)
RETURNS TEXT LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    -- De a uno por persona: así el tope vale aunque lleguen varios pedidos juntos.
    PERFORM pg_advisory_xact_lock(hashtextextended('game_packs:' || p_user::text, 0));
    IF NOT EXISTS (SELECT 1 FROM public.game_challenge_players p WHERE p.user_id = p_user) THEN RETURN 'sin-apodo'; END IF;
    IF (SELECT count(*) FROM public.game_packs t WHERE t.user_id = p_user AND t.kind = p_kind AND t.state IN ('revision', 'publicado')) >= p_max THEN RETURN 'lleno'; END IF;
    IF (SELECT count(*) FROM public.game_packs t WHERE t.user_id = p_user AND t.created_at > now() - interval '1 day') >= p_day THEN RETURN 'mucho'; END IF;
    INSERT INTO public.game_packs (id, user_id, kind, sport, title) VALUES (p_id, p_user, p_kind, p_sport, p_title);
    RETURN 'ok';
END $$;

-- Anota una descarga. Devuelve el tipo, o nada si no está publicada.
CREATE OR REPLACE FUNCTION public.game_pack_hit(p_id UUID)
RETURNS TEXT LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    UPDATE public.game_packs t SET downloads = t.downloads + 1 WHERE t.id = p_id AND t.state = 'publicado' RETURNING t.kind;
$$;

-- Avisa que una publicación está mal. A los p_max avisos de cuentas distintas deja de verse y vuelve a revisión.
CREATE OR REPLACE FUNCTION public.game_pack_report(p_id UUID, p_user UUID, p_max INTEGER)
RETURNS VOID LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    INSERT INTO public.game_pack_reports (pack_id, user_id) SELECT t.id, p_user FROM public.game_packs t WHERE t.id = p_id AND t.state = 'publicado' AND t.user_id <> p_user ON CONFLICT DO NOTHING;
    UPDATE public.game_packs t SET state = 'revision' WHERE t.id = p_id AND t.state = 'publicado' AND (SELECT count(*) FROM public.game_pack_reports r WHERE r.pack_id = p_id) >= p_max;
END $$;

REVOKE ALL ON FUNCTION public.game_pack_start(UUID, UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_pack_hit(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_pack_report(UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_pack_start(UUID, UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_pack_hit(UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_pack_report(UUID, UUID, INTEGER) TO service_role;

-- Privado: sin el permiso que da la API no se baja nada, ni lo que falta revisar.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('game-packs', 'game-packs', false, 30000000, ARRAY['application/json', 'application/zip'])
ON CONFLICT (id) DO UPDATE SET public = EXCLUDED.public, file_size_limit = EXCLUDED.file_size_limit, allowed_mime_types = EXCLUDED.allowed_mime_types;

COMMIT;
