/**
 * La tabla mundial del desafío del día de Primera Rugby.
 *
 *   GET  /api/juegos/desafio?dia=2026-12-24  → { hoy, total, apodo }   (sin sesión también)
 *   GET  /api/juegos/desafio?nombre=Ana      → { libre, apodo }   si nadie más lo tiene, y el de esta cuenta
 *   POST /api/juegos/desafio { apodo }       → elige o cambia el apodo. No se repiten, sin importar mayúsculas
 *   POST /api/juegos/desafio { dia, ms }     → anota un tiempo; queda el mejor
 *
 * El navegador manda cuánto tardó y los puntos se calculan acá. Se aceptan solo
 * el día de hoy y los de al lado, por los husos horarios. El partido se juega en
 * el dispositivo, así que un tiempo inventado pero posible no se puede detectar.
 */
import { NextRequest, NextResponse } from 'next/server';

import { desafioDe, PISO_MS, puntos, TOPE_MS } from '@/features/primera/daily/desafio';
import { limpio, valido } from '@/features/primera/daily/nombre';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const DIA = /^\d{4}-\d{2}-\d{2}$/;

async function userId(): Promise<string | null> {
    const supabase = await createClient();
    return (await supabase.auth.getUser()).data.user?.id ?? null;
}
const real = (dia: string) => { const t = Date.parse(`${dia}T12:00:00Z`); return DIA.test(dia) && !Number.isNaN(t) && new Date(t).toISOString().startsWith(dia) ? t : null; };
const fail = (what: string, message: string) => { console.error(`[api/juegos/desafio] ${what}`, message); return reply({ error: 'La tabla mundial no está disponible ahora.' }, 503); };

export async function GET(request: NextRequest) {
    const pide = request.nextUrl.searchParams.get('nombre');
    if (pide !== null) {
        const nick = limpio(pide); if (!valido(nick)) return reply({ error: 'Usá de 3 a 16 letras o números.' }, 400);
        const id = await userId(), db = createAdminClient();
        const [quien, yo] = await Promise.all([
            // Igual sin importar mayúsculas: los comodines del patrón van escapados.
            db.from('game_challenge_players').select('user_id').ilike('nick', nick.replace(/[\\_%]/g, '\\$&')).limit(1),
            id ? db.from('game_challenge_players').select('nick').eq('user_id', id).maybeSingle() : Promise.resolve({ data: null, error: null }),
        ]);
        const error = quien.error ?? yo.error; if (error) return fail('nombre', error.message);
        const otro = (quien.data as { user_id: string }[])[0];
        return reply({ libre: !otro || otro.user_id === id, apodo: (yo.data as { nick: string } | null)?.nick ?? null });
    }
    const dia = request.nextUrl.searchParams.get('dia') ?? '';
    if (real(dia) === null) return reply({ error: 'Día inválido' }, 400);
    const id = await userId(), db = createAdminClient();
    const [hoy, total, yo] = await Promise.all([
        db.rpc('game_challenge_board', { p_day: dia, p_user: id, p_limit: 50 }),
        db.rpc('game_challenge_board', { p_day: null, p_user: id, p_limit: 50 }),
        id ? db.from('game_challenge_players').select('nick').eq('user_id', id).maybeSingle() : Promise.resolve({ data: null, error: null }),
    ]);
    const error = hoy.error ?? total.error ?? yo.error;
    if (error) return fail('GET', error.message);
    return reply({ hoy: hoy.data ?? [], total: total.data ?? [], apodo: (yo.data as { nick: string } | null)?.nick ?? null });
}

export async function POST(request: NextRequest) {
    const body = (await request.json().catch(() => null)) as { apodo?: unknown; dia?: unknown; ms?: unknown } | null;
    const id = await userId();
    if (!id) return reply({ error: 'Sin sesión' }, 401);
    const db = createAdminClient();
    if (typeof body?.apodo === 'string') {
        const nick = limpio(body.apodo);
        if (!valido(nick)) return reply({ error: 'Usá de 3 a 16 letras o números.' }, 400);
        const { error } = await db.from('game_challenge_players').upsert({ user_id: id, nick }, { onConflict: 'user_id' });
        if (error?.code === '23505') return reply({ error: 'Ese nombre ya lo tiene otro jugador.' }, 409);
        return error ? fail('apodo', error.message) : reply({ apodo: nick });
    }
    const dia = typeof body?.dia === 'string' ? body.dia : '', ms = typeof body?.ms === 'number' && Number.isFinite(body.ms) ? Math.round(body.ms) : 0, at = real(dia);
    if (at === null || !desafioDe(dia) || ms < PISO_MS || ms > TOPE_MS) return reply({ error: 'Datos inválidos' }, 400);
    if (Math.abs(at - Date.now()) > 36 * 3600_000) return reply({ error: 'Ese día ya cerró.' }, 409);
    const { error } = await db.rpc('game_challenge_submit', { p_user: id, p_day: dia, p_ms: ms, p_points: puntos(ms) });
    if (error?.code === '23503') return reply({ error: 'Elegí un nombre.' }, 428);
    return error ? fail('tiempo', error.message) : reply({ ok: true, puntos: puntos(ms) });
}
