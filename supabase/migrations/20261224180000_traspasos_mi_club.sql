-- Los traspasos de Mi Club (Primera Rugby y Primera Hockey): jugadores del juego que los usuarios se venden entre ellos
-- por créditos del juego. No hay plata de verdad.
--
-- Nadie lee ni escribe esta tabla desde el navegador: todo pasa por /api/juegos/traspasos, que revisa la carta y el
-- precio. Por eso tiene RLS prendida y ninguna política. Cada operación es una función de una sola pasada: dos que
-- compran a la vez no se llevan al mismo jugador, y repetir un pedido que se cortó no lo hace dos veces.

CREATE TABLE IF NOT EXISTS public.game_transfers (
    id UUID PRIMARY KEY,
    seller UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    sport TEXT NOT NULL,
    gender TEXT NOT NULL,
    pos TEXT NOT NULL,
    rating SMALLINT NOT NULL,
    card JSONB NOT NULL,
    price INTEGER NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    ends_at TIMESTAMPTZ NOT NULL,
    buyer UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    sold_at TIMESTAMPTZ,
    -- Lo retiró quien lo vendía.
    closed_at TIMESTAMPTZ,
    CONSTRAINT game_transfers_sport CHECK (sport IN ('rugby', 'hockey')),
    CONSTRAINT game_transfers_gender CHECK (gender IN ('m', 'f')),
    CONSTRAINT game_transfers_rating CHECK (rating BETWEEN 1 AND 99),
    CONSTRAINT game_transfers_price CHECK (price BETWEEN 1 AND 100000),
    CONSTRAINT game_transfers_card CHECK (jsonb_typeof(card) = 'object' AND octet_length(card::text) <= 1000)
);
-- Lo que está en venta, por lo que vence antes. El índice solo tiene lo abierto: no crece con la historia.
CREATE INDEX IF NOT EXISTS game_transfers_open_idx ON public.game_transfers (sport, gender, ends_at) WHERE sold_at IS NULL AND closed_at IS NULL;
CREATE INDEX IF NOT EXISTS game_transfers_seller_idx ON public.game_transfers (seller, created_at);
CREATE INDEX IF NOT EXISTS game_transfers_buyer_idx ON public.game_transfers (buyer) WHERE buyer IS NOT NULL;
CREATE INDEX IF NOT EXISTS game_transfers_ends_idx ON public.game_transfers (ends_at);

ALTER TABLE public.game_transfers ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.game_transfers FROM anon, authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.game_transfers TO service_role;

-- Pone uno en venta. Devuelve ok, lleno (ya tiene p_max a la vez), mucho (demasiados en un día) o ajeno.
CREATE OR REPLACE FUNCTION public.game_transfer_publish(p_id UUID, p_user UUID, p_sport TEXT, p_gender TEXT, p_pos TEXT, p_rating INTEGER, p_card JSONB, p_price INTEGER, p_hours INTEGER, p_max INTEGER)
RETURNS TEXT LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_seller UUID;
BEGIN
    -- De a uno por persona: así el tope vale aunque lleguen varios pedidos juntos.
    PERFORM pg_advisory_xact_lock(hashtextextended('game_transfers:' || p_user::text, 0));
    SELECT t.seller INTO v_seller FROM public.game_transfers t WHERE t.id = p_id;
    IF FOUND THEN RETURN CASE WHEN v_seller = p_user THEN 'ok' ELSE 'ajeno' END; END IF;
    IF (SELECT count(*) FROM public.game_transfers t WHERE t.seller = p_user AND t.sport = p_sport AND t.gender = p_gender AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at > now()) >= p_max THEN RETURN 'lleno'; END IF;
    IF (SELECT count(*) FROM public.game_transfers t WHERE t.seller = p_user AND t.created_at > now() - interval '1 day') >= 60 THEN RETURN 'mucho'; END IF;
    -- Lo que terminó hace dos meses ya no le sirve a nadie.
    DELETE FROM public.game_transfers t WHERE t.ends_at < now() - interval '60 days';
    INSERT INTO public.game_transfers (id, seller, sport, gender, pos, rating, card, price, ends_at)
    VALUES (p_id, p_user, p_sport, p_gender, p_pos, p_rating, p_card, p_price, now() + make_interval(hours => p_hours));
    RETURN 'ok';
END $$;

-- Compra. Devuelve ok con la carta (también si ya era de quien pregunta), o por qué no: propio, vendido, vencido o no.
CREATE OR REPLACE FUNCTION public.game_transfer_buy(p_id UUID, p_user UUID)
RETURNS TABLE (estado TEXT, precio INTEGER, carta JSONB) LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE r public.game_transfers%ROWTYPE;
BEGIN
    UPDATE public.game_transfers t SET buyer = p_user, sold_at = now()
    WHERE t.id = p_id AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at > now() AND t.seller <> p_user RETURNING t.* INTO r;
    IF NOT FOUND THEN SELECT t.* INTO r FROM public.game_transfers t WHERE t.id = p_id; END IF;
    IF r.id IS NULL THEN RETURN QUERY SELECT 'no'::text, NULL::integer, NULL::jsonb;
    ELSIF r.buyer = p_user THEN RETURN QUERY SELECT 'ok'::text, r.price, r.card;
    ELSE RETURN QUERY SELECT CASE WHEN r.sold_at IS NOT NULL THEN 'vendido' WHEN r.seller = p_user THEN 'propio' ELSE 'vencido' END, NULL::integer, NULL::jsonb;
    END IF;
END $$;

-- Cómo terminaron las publicaciones de una persona. Con p_close, antes retira esas de la venta. Las que se hicieron con
-- otra cuenta dicen ajeno: siguen su curso y se cobran entrando con esa.
CREATE OR REPLACE FUNCTION public.game_transfer_state(p_user UUID, p_ids UUID[], p_close BOOLEAN DEFAULT false)
RETURNS TABLE (id UUID, estado TEXT, quedan INTEGER) LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    IF p_close THEN
        UPDATE public.game_transfers t SET closed_at = now() WHERE t.id = ANY(p_ids) AND t.seller = p_user AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at > now();
    END IF;
    RETURN QUERY SELECT t.id, CASE WHEN t.seller <> p_user THEN 'ajeno' WHEN t.sold_at IS NOT NULL THEN 'vendido' WHEN t.closed_at IS NOT NULL THEN 'retirado' WHEN t.ends_at <= now() THEN 'vencido' ELSE 'activo' END,
        CASE WHEN t.seller = p_user THEN greatest(0, extract(epoch FROM t.ends_at - now()))::integer ELSE 0 END
    FROM public.game_transfers t WHERE t.id = ANY(p_ids);
END $$;

-- Lo que hay para comprar: sin lo de quien pregunta y sin decir de quién es, salvo el apodo que eligió.
CREATE OR REPLACE FUNCTION public.game_transfer_list(p_user UUID, p_sport TEXT, p_gender TEXT, p_pos TEXT, p_from INTEGER, p_to INTEGER, p_sort TEXT, p_limit INTEGER DEFAULT 40)
RETURNS TABLE (id UUID, precio INTEGER, quedan INTEGER, carta JSONB, apodo TEXT) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    SELECT t.id, t.price, greatest(0, extract(epoch FROM t.ends_at - now()))::integer, t.card, p.nick
    FROM public.game_transfers t LEFT JOIN public.game_challenge_players p ON p.user_id = t.seller
    WHERE t.sport = p_sport AND t.gender = p_gender AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at > now()
      AND (p_user IS NULL OR t.seller <> p_user) AND (p_pos IS NULL OR t.pos = p_pos) AND t.rating BETWEEN p_from AND p_to
    ORDER BY CASE WHEN p_sort = 'barato' THEN t.price END, CASE WHEN p_sort = 'mejor' THEN t.rating END DESC, t.ends_at, t.id
    LIMIT least(greatest(p_limit, 1), 60);
$$;

REVOKE ALL ON FUNCTION public.game_transfer_publish(UUID, UUID, TEXT, TEXT, TEXT, INTEGER, JSONB, INTEGER, INTEGER, INTEGER) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_transfer_buy(UUID, UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_transfer_state(UUID, UUID[], BOOLEAN) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.game_transfer_list(UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.game_transfer_publish(UUID, UUID, TEXT, TEXT, TEXT, INTEGER, JSONB, INTEGER, INTEGER, INTEGER) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_transfer_buy(UUID, UUID) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_transfer_state(UUID, UUID[], BOOLEAN) TO service_role;
GRANT EXECUTE ON FUNCTION public.game_transfer_list(UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, INTEGER) TO service_role;
