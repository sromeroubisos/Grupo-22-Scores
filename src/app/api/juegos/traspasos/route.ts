/**
 * Los traspasos de Mi Club: jugadores del juego que los usuarios se venden entre ellos por créditos del juego.
 *
 *   GET  /api/juegos/traspasos?sport=rugby&gender=m&pos=AP&nivel=oro&orden=barato → { lista }   (sin sesión también)
 *   POST { hacer: 'publicar', v, id, sport, gender, precio, horas, carta } → { ok }   409 si no hay lugar, 428 si no eligió su nombre
 *   POST { hacer: 'comprar', v, id } → { carta, precio }   409 si ya no está
 *   POST { hacer: 'estado', ids }    → { estados: { id: { estado, quedan } } }
 *   POST { hacer: 'retirar', ids }   → lo mismo, después de sacarlos de la venta
 *
 * `v`: la forma de las cartas (MARKET). Un juego guardado en el celular de antes manda otra: se le pide que se actualice.
 *
 * Todos los pedidos se pueden repetir sin que pase dos veces lo mismo. Mi Club vive en el dispositivo, así que acá no
 * se sabe si alguien tiene de verdad ese jugador ni esos créditos: se revisa que la carta sea del juego y que el precio
 * esté entre los límites, y hay topes por persona (`buyStop` y `sellStop`, en season/carta.ts).
 */
import { NextRequest, NextResponse } from 'next/server';

import { ovr, POSITIONS, type Gender, type Pos, type Sport } from '@/features/primera/data/model';
import { askRange, buyStop, HOURS, MARKET, MAX_LIVE, playerOf, readCard, sellStop, STAR, type Card } from '@/features/primera/season/carta';
import { TIERS } from '@/features/primera/season/packs';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (what: string, message: string) => { console.error(`[api/juegos/traspasos] ${what}`, message); return reply({ error: 'El mercado no está disponible ahora.' }, 503); };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isSport = (v: unknown): v is Sport => v === 'rugby' || v === 'hockey', isGender = (v: unknown): v is Gender => v === 'm' || v === 'f';

async function whoIs(): Promise<{ id: string; born: number } | null> {
    const supabase = await createClient(), user = (await supabase.auth.getUser()).data.user;
    return user ? { id: user.id, born: Date.parse(user.created_at) } : null;
}
type Db = ReturnType<typeof createAdminClient>;
const ago = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
/** Los topes de quien compra: por día, por persona y por cuenta nueva. Repetir una compra ya hecha pasa siempre. */
async function canBuy(db: Db, me: string, born: number, id: string): Promise<{ stop: string | null; bad?: string }> {
    const cols = 'seller, buyer, price, sold_at', one = await db.from('game_transfers').select(cols).eq('id', id).maybeSingle();
    if (one.error) return { stop: null, bad: one.error.message };
    const r = one.data as { seller: string; buyer: string | null; price: number } | null; if (!r || r.buyer) return { stop: null };
    const [mine, theirs] = await Promise.all([db.from('game_transfers').select(cols).eq('buyer', me).gt('sold_at', ago(30)), db.from('game_transfers').select(cols).eq('seller', me).eq('buyer', r.seller).gt('sold_at', ago(30))]);
    if (mine.error || theirs.error) return { stop: null, bad: (mine.error ?? theirs.error)!.message };
    const deals = [...(mine.data ?? []), ...(theirs.data ?? [])] as { seller: string; buyer: string | null; price: number; sold_at: string }[];
    return { stop: buyStop(me, r.seller, r.price, born, deals.map((d) => ({ ...d, at: Date.parse(d.sold_at) })), Date.now()) };
}
/** Los topes de quien vende. Repetir una publicación ya hecha pasa siempre. */
async function canSell(db: Db, me: string, id: string, sport: Sport, gender: Gender, card: Card, rating: number): Promise<{ stop: string | null; bad?: string }> {
    const at = () => db.from('game_transfers').select('card').eq('sport', sport).eq('gender', gender).eq('card->>l', card.l).gt('sold_at', ago(30)), star = rating >= STAR;
    const [same, sold, bought, week, open] = await Promise.all([
        db.from('game_transfers').select('id').eq('id', id).maybeSingle(), at().eq('seller', me), at().eq('buyer', me),
        star ? db.from('game_transfers').select('id').eq('seller', me).gte('rating', STAR).gt('sold_at', ago(7)).limit(1) : null,
        star ? db.from('game_transfers').select('id').eq('seller', me).gte('rating', STAR).is('sold_at', null).is('closed_at', null).gt('ends_at', ago(0)).limit(1) : null,
    ]);
    const error = [same, sold, bought, week, open].find((q) => q?.error)?.error; if (error) return { stop: null, bad: error.message };
    if (same.data) return { stop: null };
    const cards = (l: unknown) => ((l ?? []) as { card: Card }[]).map((q) => q.card);
    return { stop: sellStop(card, cards(sold.data), cards(bought.data), (week?.data?.length ?? 0) + (open?.data?.length ?? 0)) };
}

export async function GET(request: NextRequest) {
    const q = request.nextUrl.searchParams, sport = q.get('sport'), gender = q.get('gender'), pos = q.get('pos'), orden = q.get('orden');
    if (!isSport(sport) || !isGender(gender) || (pos && !POSITIONS[sport].includes(pos as Pos))) return reply({ error: 'Datos inválidos' }, 400);
    const nivel = TIERS[sport].find((t) => t.id === q.get('nivel'));
    const { data, error } = await createAdminClient().rpc('game_transfer_list', {
        p_user: (await whoIs())?.id ?? null, p_sport: sport, p_gender: gender, p_pos: pos || null, p_from: nivel?.from ?? 0, p_to: !nivel || nivel === TIERS[sport].at(-1) ? 99 : nivel.to,
        p_sort: orden === 'barato' || orden === 'mejor' ? orden : 'cierra', p_limit: 60,
    });
    return error ? fail('lista', error.message) : reply({ lista: data ?? [] });
}

export async function POST(request: NextRequest) {
    const b = (await request.json().catch(() => null)) as Record<string, unknown> | null, who = await whoIs(), id = who?.id;
    if (!who || !id) return reply({ error: 'Sin sesión' }, 401);
    const db = createAdminClient(), bad = () => reply({ error: 'Datos inválidos' }, 400), one = typeof b?.id === 'string' && UUID.test(b.id) ? b.id.toLowerCase() : null;
    if ((b?.hacer === 'publicar' || b?.hacer === 'comprar') && b.v !== MARKET) return reply({ error: 'Hay una versión nueva del juego. Cerralo y volvé a abrirlo para usar el mercado.' }, 409);
    if (b?.hacer === 'publicar') {
        if (!one || !isSport(b.sport) || !isGender(b.gender) || !(HOURS as readonly unknown[]).includes(b.horas) || typeof b.precio !== 'number' || !Number.isInteger(b.precio)) return bad();
        const card = readCard(b.sport, b.gender, b.carta);
        if (!card) return bad();
        const p = playerOf(card, 'x'), r = askRange(b.sport, p);
        if (b.precio < r.min || b.precio > r.max) return reply({ error: `El precio va de ${r.min} a ${r.max}.` }, 400);
        // En la lista se ve quién vende: sin nombre de usuario no se publica.
        const yo = await db.from('game_challenge_players').select('nick').eq('user_id', id).maybeSingle();
        if (yo.error) return fail('nombre', yo.error.message);
        if (!yo.data) return reply({ error: 'Para vender, elegí antes tu nombre de usuario en Tu perfil.' }, 428);
        const can = await canSell(db, id, one, b.sport, b.gender, card, ovr(p));
        if (can.bad) return fail('topes de venta', can.bad);
        if (can.stop) return reply({ error: can.stop }, 409);
        const { data, error } = await db.rpc('game_transfer_publish', { p_id: one, p_user: id, p_sport: b.sport, p_gender: b.gender, p_pos: card.pos, p_rating: ovr(p), p_card: card, p_price: b.precio, p_hours: b.horas, p_max: MAX_LIVE });
        if (error) return fail('publicar', error.message);
        return data === 'ok' ? reply({ ok: true }) : reply({ error: data === 'lleno' ? `Ya tenés ${MAX_LIVE} en venta.` : data === 'mucho' ? 'Publicaste muchos en un día. Probá mañana.' : 'No se pudo publicar.' }, 409);
    }
    if (b?.hacer === 'comprar') {
        if (!one) return bad();
        const can = await canBuy(db, id, who.born, one);
        if (can.bad) return fail('topes de compra', can.bad);
        if (can.stop) return reply({ error: can.stop }, 409);
        const { data, error } = await db.rpc('game_transfer_buy', { p_id: one, p_user: id });
        if (error) return fail('comprar', error.message);
        const r = (data as { estado: string; precio: number | null; carta: unknown }[] | null)?.[0];
        if (r?.estado === 'ok') return reply({ carta: r.carta, precio: r.precio });
        return reply({ error: r?.estado === 'propio' ? 'Lo pusiste en venta vos.' : r?.estado === 'vendido' ? 'Lo compró otro antes.' : 'Ya no está en venta.' }, 409);
    }
    if (b?.hacer === 'estado' || b?.hacer === 'retirar') {
        const ids = Array.isArray(b.ids) ? b.ids : [];
        if (!ids.length || ids.length > 40 || !ids.every((q): q is string => typeof q === 'string' && UUID.test(q))) return bad();
        const { data, error } = await db.rpc('game_transfer_state', { p_user: id, p_ids: ids, p_close: b.hacer === 'retirar' });
        if (error) return fail(b.hacer, error.message);
        const got = new Map(((data ?? []) as { id: string; estado: string; quedan: number }[]).map((q) => [q.id, { estado: q.estado, quedan: q.quedan }]));
        return reply({ estados: Object.fromEntries(ids.map((q) => [q, got.get(q.toLowerCase()) ?? { estado: 'no', quedan: 0 }])) });
    }
    return bad();
}
