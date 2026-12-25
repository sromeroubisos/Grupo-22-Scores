-- Lo que publica la casa en la Comunidad de Primera: no cuelga de ninguna cuenta y lleva su propia firma.
-- `user_id` en null dice que es de la casa; Super Admin lo muestra así. Lo de los jugadores sigue igual, con su apodo.
-- De paso, un pack de logos puede pesar hasta 100 MB.

BEGIN;

ALTER TABLE public.game_packs ALTER COLUMN user_id DROP NOT NULL;
ALTER TABLE public.game_packs ADD COLUMN IF NOT EXISTS signed TEXT;
ALTER TABLE public.game_packs DROP CONSTRAINT IF EXISTS game_packs_signed;
-- O es de una cuenta, o es de la casa y va firmada. Nunca las dos.
ALTER TABLE public.game_packs ADD CONSTRAINT game_packs_signed CHECK (CASE WHEN user_id IS NULL THEN signed IS NOT NULL AND char_length(signed) BETWEEN 3 AND 16 ELSE signed IS NULL END);
CREATE INDEX IF NOT EXISTS game_packs_signed_idx ON public.game_packs (lower(signed)) WHERE signed IS NOT NULL;

-- Igual que antes, pero también se puede avisar de algo de la casa: comparar con null no da ni sí ni no.
CREATE OR REPLACE FUNCTION public.game_pack_report(p_id UUID, p_user UUID, p_max INTEGER)
RETURNS VOID LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    INSERT INTO public.game_pack_reports (pack_id, user_id) SELECT t.id, p_user FROM public.game_packs t WHERE t.id = p_id AND t.state = 'publicado' AND t.user_id IS DISTINCT FROM p_user ON CONFLICT DO NOTHING;
    UPDATE public.game_packs t SET state = 'revision' WHERE t.id = p_id AND t.state = 'publicado' AND (SELECT count(*) FROM public.game_pack_reports r WHERE r.pack_id = p_id) >= p_max;
END $$;

UPDATE storage.buckets SET file_size_limit = 100000000 WHERE id = 'game-packs';

COMMIT;
