/**
 * Los traspasos de Mi Club: jugadores del juego que los usuarios se venden entre ellos por créditos del juego.
 *
 *   GET  /api/juegos/traspasos?sport=rugby&gender=m&pos=AP&nivel=oro&orden=barato → { lista }   (sin sesión también)
 *   POST { hacer: 'publicar', v, id, sport, gender, precio, horas, carta } → { ok }   409 si no hay lugar
 *   POST { hacer: 'comprar', v, id } → { carta, precio }   409 si ya no está
 *   POST { hacer: 'estado', ids }    → { estados: { id: { estado, quedan } } }
 *   POST { hacer: 'retirar', ids }   → lo mismo, después de sacarlos de la venta
 *
 * `v`: la forma de las cartas (MARKET). Un juego guardado en el celular de antes manda otra: se le pide que se actualice.
 *
 * Todos los pedidos se pueden repetir sin que pase dos veces lo mismo. Mi Club vive en el dispositivo, así que acá no
 * se sabe si alguien tiene de verdad ese jugador ni esos créditos: se revisa que la carta sea del juego y que el precio
 * esté entre los límites, y hay topes por persona.
 */
import { NextRequest, NextResponse } from 'next/server';

import { ovr, POSITIONS, type Gender, type Pos, type Sport } from '@/features/primera/data/model';
import { askRange, HOURS, MARKET, MAX_LIVE, playerOf, readCard } from '@/features/primera/season/carta';
import { TIERS } from '@/features/primera/season/packs';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (what: string, message: string) => { console.error(`[api/juegos/traspasos] ${what}`, message); return reply({ error: 'El mercado no está disponible ahora.' }, 503); };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isSport = (v: unknown): v is Sport => v === 'rugby' || v === 'hockey', isGender = (v: unknown): v is Gender => v === 'm' || v === 'f';

async function userId(): Promise<string | null> {
    const supabase = await createClient();
    return (await supabase.auth.getUser()).data.user?.id ?? null;
}

export async function GET(request: NextRequest) {
    const q = request.nextUrl.searchParams, sport = q.get('sport'), gender = q.get('gender'), pos = q.get('pos'), orden = q.get('orden');
    if (!isSport(sport) || !isGender(gender) || (pos && !POSITIONS[sport].includes(pos as Pos))) return reply({ error: 'Datos inválidos' }, 400);
    const nivel = TIERS[sport].find((t) => t.id === q.get('nivel'));
    const { data, error } = await createAdminClient().rpc('game_transfer_list', {
        p_user: await userId(), p_sport: sport, p_gender: gender, p_pos: pos || null, p_from: nivel?.from ?? 0, p_to: !nivel || nivel === TIERS[sport].at(-1) ? 99 : nivel.to,
        p_sort: orden === 'barato' || orden === 'mejor' ? orden : 'cierra', p_limit: 40,
    });
    return error ? fail('lista', error.message) : reply({ lista: data ?? [] });
}

export async function POST(request: NextRequest) {
    const b = (await request.json().catch(() => null)) as Record<string, unknown> | null, id = await userId();
    if (!id) return reply({ error: 'Sin sesión' }, 401);
    const db = createAdminClient(), bad = () => reply({ error: 'Datos inválidos' }, 400), one = typeof b?.id === 'string' && UUID.test(b.id) ? b.id.toLowerCase() : null;
    if ((b?.hacer === 'publicar' || b?.hacer === 'comprar') && b.v !== MARKET) return reply({ error: 'Hay una versión nueva del juego. Cerralo y volvé a abrirlo para usar el mercado.' }, 409);
    if (b?.hacer === 'publicar') {
        if (!one || !isSport(b.sport) || !isGender(b.gender) || !(HOURS as readonly unknown[]).includes(b.horas) || typeof b.precio !== 'number' || !Number.isInteger(b.precio)) return bad();
        const card = readCard(b.sport, b.gender, b.carta);
        if (!card) return bad();
        const p = playerOf(card, 'x'), r = askRange(b.sport, p);
        if (b.precio < r.min || b.precio > r.max) return reply({ error: `El precio va de ${r.min} a ${r.max}.` }, 400);
        const { data, error } = await db.rpc('game_transfer_publish', { p_id: one, p_user: id, p_sport: b.sport, p_gender: b.gender, p_pos: card.pos, p_rating: ovr(p), p_card: card, p_price: b.precio, p_hours: b.horas, p_max: MAX_LIVE });
        if (error) return fail('publicar', error.message);
        return data === 'ok' ? reply({ ok: true }) : reply({ error: data === 'lleno' ? `Ya tenés ${MAX_LIVE} en venta.` : data === 'mucho' ? 'Publicaste muchos en un día. Probá mañana.' : 'No se pudo publicar.' }, 409);
    }
    if (b?.hacer === 'comprar') {
        if (!one) return bad();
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
