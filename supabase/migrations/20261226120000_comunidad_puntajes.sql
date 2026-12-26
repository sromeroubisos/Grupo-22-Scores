-- Los puntajes de la Comunidad de Primera: de 1 a 5 estrellas, un voto por cuenta que se puede cambiar.
--
-- Como el resto de la Comunidad, nadie lee ni escribe esto desde el navegador: pasa por /api/juegos/comunidad. El total
-- va sumado en la publicación, así la lista no cuenta votos cada vez que alguien la abre. Solo agrega: el código de
-- antes sigue andando igual con esto puesto, así que se aplica antes de publicar el sitio.

BEGIN;

ALTER TABLE public.game_packs ADD COLUMN IF NOT EXISTS stars_n INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.game_packs ADD COLUMN IF NOT EXISTS stars_sum INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS public.game_pack_ratings (
    pack_id UUID NOT NULL REFERENCES public.game_packs(id) ON DELETE CASCADE,
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    stars SMALLINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (pack_id, user_id),
    CONSTRAINT game_pack_ratings_stars CHECK (stars BETWEEN 1 AND 5)
);
CREATE INDEX IF NOT EXISTS game_pack_ratings_user_idx ON public.game_pack_ratings (user_id);

ALTER TABLE public.game_pack_ratings ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_pack_ratings FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_pack_ratings TO service_role;

-- Suma la diferencia en lugar de volver a contar: dos que votan a la vez no se pisan. También anda cuando se borra una cuenta.
CREATE OR REPLACE FUNCTION public.game_pack_ratings_total()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN UPDATE public.game_packs t SET stars_n = t.stars_n + 1, stars_sum = t.stars_sum + NEW.stars WHERE t.id = NEW.pack_id;
    ELSIF TG_OP = 'UPDATE' THEN UPDATE public.game_packs t SET stars_sum = t.stars_sum + NEW.stars - OLD.stars WHERE t.id = NEW.pack_id;
    ELSE UPDATE public.game_packs t SET stars_n = t.stars_n - 1, stars_sum = t.stars_sum - OLD.stars WHERE t.id = OLD.pack_id;
    END IF;
    RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS game_pack_ratings_total ON public.game_pack_ratings;
CREATE TRIGGER game_pack_ratings_total AFTER INSERT OR UPDATE OR DELETE ON public.game_pack_ratings FOR EACH ROW EXECUTE FUNCTION public.game_pack_ratings_total();

-- Vota o cambia el voto. Devuelve ok con el total nuevo, propia (no se puntúa lo de uno) o no (no está publicada).
CREATE OR REPLACE FUNCTION public.game_pack_rate(p_id UUID, p_user UUID, p_stars INTEGER)
RETURNS TABLE (estado TEXT, votos INTEGER, suma INTEGER) LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_owner UUID;
BEGIN
    SELECT t.user_id INTO v_owner FROM public.game_packs t WHERE t.id = p_id AND t.state = 'publicado';
    IF NOT FOUND THEN RETURN QUERY SELECT 'no'::text, 0, 0; RETURN; END IF;
    IF v_owner = p_user THEN RETURN QUERY SELECT 'propia'::text, 0, 0; RETURN; END IF;
    INSERT INTO public.game_pack_ratings (pack_id, user_id, stars) VALUES (p_id, p_user, p_stars)
    ON CONFLICT (pack_id, user_id) DO UPDATE SET stars = EXCLUDED.stars, updated_at = now();
    RETURN QUERY SELECT 'ok'::text, t.stars_n, t.stars_sum FROM public.game_packs t WHERE t.id = p_id;
END $$;

REVOKE ALL ON FUNCTION public.game_pack_ratings_total() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_pack_rate(UUID, UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_pack_ratings_total() TO service_role;
GRANT EXECUTE ON FUNCTION public.game_pack_rate(UUID, UUID, INTEGER) TO service_role;

COMMIT;
