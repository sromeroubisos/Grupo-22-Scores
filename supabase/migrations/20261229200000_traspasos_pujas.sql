-- Pujas en los traspasos de Mi Club. Quien vende pone un precio de compra rápida (`price`) y, si quiere, uno para arrancar
-- las pujas (`start_price`). Cada puja supera a la anterior y al vencer el tiempo se lo lleva la más alta. Sigue siendo
-- todo por créditos del juego y todo pasa por /api/juegos/traspasos.
--
-- Nadie corre un reloj en la base: lo que venció con una puja se cierra cuando alguien pregunta (game_transfer_settle).
-- Las funciones de antes siguen andando igual, para el juego que ya está publicado.

ALTER TABLE public.game_transfers
    ADD COLUMN IF NOT EXISTS start_price INTEGER,
    ADD COLUMN IF NOT EXISTS bid INTEGER,
    ADD COLUMN IF NOT EXISTS bidder UUID REFERENCES auth.users(id) ON DELETE SET NULL,
    ADD COLUMN IF NOT EXISTS bids INTEGER NOT NULL DEFAULT 0;
ALTER TABLE public.game_transfers DROP CONSTRAINT IF EXISTS game_transfers_start;
ALTER TABLE public.game_transfers ADD CONSTRAINT game_transfers_start CHECK (start_price IS NULL OR start_price BETWEEN 1 AND 100000);
CREATE INDEX IF NOT EXISTS game_transfers_bidder_idx ON public.game_transfers (bidder) WHERE bidder IS NOT NULL;

-- Lo que hay que poner para superar la puja de ahora. Si la cuenta que iba ganando se borró, se arranca de nuevo.
CREATE OR REPLACE FUNCTION public.game_transfer_next(p_start INTEGER, p_bid INTEGER, p_bidder UUID)
RETURNS INTEGER LANGUAGE sql IMMUTABLE SET search_path = '' AS $$
    SELECT CASE WHEN p_start IS NULL THEN NULL WHEN p_bidder IS NULL THEN p_start ELSE p_bid + greatest(5, ceil(p_bid * 0.05)::integer) END;
$$;

-- Cierra lo que venció con una puja en pie: se lo lleva esa persona, a ese precio.
CREATE OR REPLACE FUNCTION public.game_transfer_settle(p_ids UUID[])
RETURNS VOID LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    UPDATE public.game_transfers t SET buyer = t.bidder, sold_at = t.ends_at, price = t.bid
    WHERE t.id = ANY(p_ids) AND t.bidder IS NOT NULL AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at <= now();
$$;

-- Pone uno en venta. p_start: desde cuánto se puja; null si va solo a precio fijo.
CREATE OR REPLACE FUNCTION public.game_transfer_offer(p_id UUID, p_user UUID, p_sport TEXT, p_gender TEXT, p_pos TEXT, p_rating INTEGER, p_card JSONB, p_price INTEGER, p_start INTEGER, p_hours INTEGER, p_max INTEGER)
RETURNS TEXT LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE v_seller UUID;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended('game_transfers:' || p_user::text, 0));
    SELECT t.seller INTO v_seller FROM public.game_transfers t WHERE t.id = p_id;
    IF FOUND THEN RETURN CASE WHEN v_seller = p_user THEN 'ok' ELSE 'ajeno' END; END IF;
    IF p_start IS NOT NULL AND p_start >= p_price THEN RETURN 'precio'; END IF;
    IF (SELECT count(*) FROM public.game_transfers t WHERE t.seller = p_user AND t.sport = p_sport AND t.gender = p_gender AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at > now()) >= p_max THEN RETURN 'lleno'; END IF;
    IF (SELECT count(*) FROM public.game_transfers t WHERE t.seller = p_user AND t.created_at > now() - interval '1 day') >= 60 THEN RETURN 'mucho'; END IF;
    -- Lo que nadie compró se borra a los dos meses. Lo vendido se guarda un año, para que cobre quien tardó en volver.
    DELETE FROM public.game_transfers t WHERE t.ends_at < now() - interval '60 days' AND ((t.sold_at IS NULL AND t.bidder IS NULL) OR t.ends_at < now() - interval '1 year');
    INSERT INTO public.game_transfers (id, seller, sport, gender, pos, rating, card, price, start_price, ends_at)
    VALUES (p_id, p_user, p_sport, p_gender, p_pos, p_rating, p_card, p_price, p_start, now() + make_interval(hours => p_hours));
    RETURN 'ok';
END $$;
CREATE OR REPLACE FUNCTION public.game_transfer_publish(p_id UUID, p_user UUID, p_sport TEXT, p_gender TEXT, p_pos TEXT, p_rating INTEGER, p_card JSONB, p_price INTEGER, p_hours INTEGER, p_max INTEGER)
RETURNS TEXT LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    SELECT public.game_transfer_offer(p_id, p_user, p_sport, p_gender, p_pos, p_rating, p_card, p_price, NULL, p_hours, p_max);
$$;

-- Una puja. Devuelve ok (también si se repite la misma), o por qué no: propio, vencido, no, fijo, ganando, poco, compra
-- (con ese monto ya se lo lleva a precio fijo) o muchas. `minimo`: lo que hay que poner ahora.
CREATE OR REPLACE FUNCTION public.game_transfer_bid(p_id UUID, p_user UUID, p_amount INTEGER, p_max INTEGER)
RETURNS TABLE (estado TEXT, minimo INTEGER, quedan INTEGER) LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
DECLARE r public.game_transfers%ROWTYPE; v_next INTEGER; v_why TEXT;
BEGIN
    PERFORM pg_advisory_xact_lock(hashtextextended('game_transfers:puja:' || p_user::text, 0));
    -- De a una por jugador: dos que pujan a la vez no se pisan.
    SELECT t.* INTO r FROM public.game_transfers t WHERE t.id = p_id FOR UPDATE;
    IF r.id IS NULL THEN RETURN QUERY SELECT 'no'::text, NULL::integer, 0; RETURN; END IF;
    v_next := public.game_transfer_next(r.start_price, r.bid, r.bidder);
    v_why := CASE WHEN r.seller = p_user THEN 'propio'
        WHEN r.bidder = p_user AND r.bid = p_amount THEN 'ok'
        WHEN r.sold_at IS NOT NULL OR r.closed_at IS NOT NULL OR r.ends_at <= now() THEN 'vencido'
        WHEN r.start_price IS NULL THEN 'fijo'
        WHEN r.bidder = p_user THEN 'ganando'
        WHEN p_amount >= r.price THEN 'compra'
        WHEN p_amount < v_next THEN 'poco'
        WHEN (SELECT count(*) FROM public.game_transfers t WHERE t.bidder = p_user AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at > now()) >= p_max THEN 'muchas' END;
    IF v_why IS NULL THEN
        -- Una puja sobre la hora deja un minuto más, para que haya tiempo de contestarla.
        UPDATE public.game_transfers t SET bid = p_amount, bidder = p_user, bids = t.bids + 1, ends_at = greatest(t.ends_at, now() + interval '1 minute') WHERE t.id = p_id RETURNING t.* INTO r;
        v_why := 'ok'; v_next := public.game_transfer_next(r.start_price, r.bid, r.bidder);
    END IF;
    RETURN QUERY SELECT v_why, v_next, greatest(0, extract(epoch FROM r.ends_at - now()))::integer;
END $$;

-- Cómo van las pujas de una persona: ganando, superado, ganado (con la carta), perdido o no.
CREATE OR REPLACE FUNCTION public.game_transfer_bids(p_user UUID, p_ids UUID[])
RETURNS TABLE (id UUID, estado TEXT, precio INTEGER, quedan INTEGER, carta JSONB) LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    PERFORM public.game_transfer_settle(p_ids);
    RETURN QUERY SELECT t.id, CASE WHEN t.sold_at IS NOT NULL THEN CASE WHEN t.buyer = p_user THEN 'ganado' ELSE 'perdido' END WHEN t.closed_at IS NOT NULL OR t.ends_at <= now() THEN 'perdido' WHEN t.bidder = p_user THEN 'ganando' ELSE 'superado' END,
        CASE WHEN t.sold_at IS NOT NULL THEN t.price ELSE t.bid END, greatest(0, extract(epoch FROM t.ends_at - now()))::integer, CASE WHEN t.sold_at IS NOT NULL AND t.buyer = p_user THEN t.card END
    FROM public.game_transfers t WHERE t.id = ANY(p_ids);
END $$;

-- Cómo van las publicaciones de una persona. `precio`: en lo vendido, lo que se pagó. Con p_close, antes retira esas de la
-- venta, salvo las que ya tienen una puja: esas siguen hasta el final.
CREATE OR REPLACE FUNCTION public.game_transfer_status(p_user UUID, p_ids UUID[], p_close BOOLEAN DEFAULT false)
RETURNS TABLE (id UUID, estado TEXT, quedan INTEGER, precio INTEGER, puja INTEGER, pujas INTEGER) LANGUAGE plpgsql SECURITY INVOKER SET search_path = '' AS $$
BEGIN
    PERFORM public.game_transfer_settle(p_ids);
    IF p_close THEN
        UPDATE public.game_transfers t SET closed_at = now() WHERE t.id = ANY(p_ids) AND t.seller = p_user AND t.bidder IS NULL AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at > now();
    END IF;
    RETURN QUERY SELECT t.id, CASE WHEN t.seller <> p_user THEN 'ajeno' WHEN t.sold_at IS NOT NULL THEN 'vendido' WHEN t.closed_at IS NOT NULL THEN 'retirado' WHEN t.ends_at <= now() THEN 'vencido' ELSE 'activo' END,
        CASE WHEN t.seller = p_user THEN greatest(0, extract(epoch FROM t.ends_at - now()))::integer ELSE 0 END,
        CASE WHEN t.seller = p_user THEN t.price END, CASE WHEN t.seller = p_user AND t.bidder IS NOT NULL THEN t.bid END, CASE WHEN t.seller = p_user THEN t.bids ELSE 0 END
    FROM public.game_transfers t WHERE t.id = ANY(p_ids);
END $$;
CREATE OR REPLACE FUNCTION public.game_transfer_state(p_user UUID, p_ids UUID[], p_close BOOLEAN DEFAULT false)
RETURNS TABLE (id UUID, estado TEXT, quedan INTEGER) LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    SELECT s.id, s.estado, s.quedan FROM public.game_transfer_status(p_user, p_ids, p_close) s;
$$;

-- Lo que hay para comprar, con las pujas. `minimo`: lo que hay que poner para pujar; null si va solo a precio fijo.
CREATE OR REPLACE FUNCTION public.game_transfer_market(p_user UUID, p_sport TEXT, p_gender TEXT, p_pos TEXT, p_from INTEGER, p_to INTEGER, p_sort TEXT, p_limit INTEGER DEFAULT 40)
RETURNS TABLE (id UUID, precio INTEGER, quedan INTEGER, carta JSONB, apodo TEXT, minimo INTEGER, pujas INTEGER, tuya BOOLEAN) LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    SELECT t.id, t.price, greatest(0, extract(epoch FROM t.ends_at - now()))::integer, t.card, p.nick, public.game_transfer_next(t.start_price, t.bid, t.bidder), t.bids, coalesce(t.bidder = p_user, false)
    FROM public.game_transfers t LEFT JOIN public.game_challenge_players p ON p.user_id = t.seller
    WHERE t.sport = p_sport AND t.gender = p_gender AND t.sold_at IS NULL AND t.closed_at IS NULL AND t.ends_at > now()
      AND (p_user IS NULL OR t.seller <> p_user) AND (p_pos IS NULL OR t.pos = p_pos) AND t.rating BETWEEN p_from AND p_to
    ORDER BY CASE WHEN p_sort = 'barato' THEN t.price END, CASE WHEN p_sort = 'mejor' THEN t.rating END DESC, t.ends_at, t.id
    LIMIT least(greatest(p_limit, 1), 60);
$$;

DO $$ DECLARE f TEXT; BEGIN
    FOREACH f IN ARRAY ARRAY['game_transfer_next(INTEGER, INTEGER, UUID)', 'game_transfer_settle(UUID[])', 'game_transfer_offer(UUID, UUID, TEXT, TEXT, TEXT, INTEGER, JSONB, INTEGER, INTEGER, INTEGER, INTEGER)', 'game_transfer_bid(UUID, UUID, INTEGER, INTEGER)', 'game_transfer_bids(UUID, UUID[])', 'game_transfer_status(UUID, UUID[], BOOLEAN)', 'game_transfer_market(UUID, TEXT, TEXT, TEXT, INTEGER, INTEGER, TEXT, INTEGER)'] LOOP
        EXECUTE format('REVOKE ALL ON FUNCTION public.%s FROM PUBLIC, anon, authenticated', f);
        EXECUTE format('GRANT EXECUTE ON FUNCTION public.%s TO service_role', f);
    END LOOP;
END $$;
