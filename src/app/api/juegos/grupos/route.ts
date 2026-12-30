/**
 * Los grupos de amigos de Primera: compiten por los puntos contra el Rival de la semana.
 *
 *   GET  /api/juegos/grupos?deporte=rugby&semana=2974 → { apodo, grupos: [{ id, code, name, gente }] }
 *   POST { accion: 'crear', deporte, nombre } · { accion: 'entrar', deporte, codigo } · { accion: 'salir', grupo }
 *   POST { accion: 'anotar', sport, gender, week, dif, nivel, difficulty } → queda el mejor de la semana
 *
 * Solo con sesión, y solo se ven los grupos propios. De cada uno sale el apodo, nunca el nombre ni el mail.
 * Los puntos se calculan acá. El partido se juega en el dispositivo, así que un resultado inventado pero
 * posible no se puede detectar: es una tabla entre conocidos.
 */
import { randomInt } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

import { codigo, GENTE, GRUPOS, LARGO, leerResultado, LETRAS, puntosRival } from '@/features/primera/daily/grupos';
import { limpio, valido } from '@/features/primera/daily/nombre';
import { weekOf } from '@/features/primera/season/weekly';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (what: string, message: string) => { console.error(`[api/juegos/grupos] ${what}`, message); return reply({ error: 'Los grupos no están disponibles ahora.' }, 503); };
const deporte = (v: unknown) => (v === 'rugby' || v === 'hockey' ? v : null);
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** Qué semana es, corrida unas horas por los husos horarios. */
const semana = (horas: number) => weekOf(new Date(Date.now() + horas * 3600_000).toISOString().slice(0, 10))!;
interface Fila { id: string; code: string; name: string; nick: string; me: boolean; week_points: number | null; week_margin: number | null; points: number; weeks: number }

async function userId(): Promise<string | null> {
    const supabase = await createClient();
    return (await supabase.auth.getUser()).data.user?.id ?? null;
}

export async function GET(request: NextRequest) {
    const sport = deporte(request.nextUrl.searchParams.get('deporte')), week = Number(request.nextUrl.searchParams.get('semana') || NaN);
    if (!sport || !Number.isInteger(week) || Math.abs(week) > 100_000) return reply({ error: 'Datos inválidos' }, 400);
    const id = await userId(); if (!id) return reply({ error: 'Sin sesión' }, 401);
    const db = createAdminClient();
    const [yo, tablas] = await Promise.all([db.from('game_challenge_players').select('nick').eq('user_id', id).maybeSingle(), db.rpc('game_group_boards', { p_user: id, p_sport: sport, p_week: week })]);
    const error = yo.error ?? tablas.error; if (error) return fail('GET', error.message);
    const grupos = new Map<string, { id: string; code: string; name: string; gente: object[] }>();
    for (const f of (tablas.data ?? []) as Fila[]) {
        if (!grupos.has(f.id)) grupos.set(f.id, { id: f.id, code: f.code, name: f.name, gente: [] });
        grupos.get(f.id)!.gente.push({ nick: f.nick, me: f.me, pts: f.week_points, dif: f.week_margin, total: Number(f.points), semanas: Number(f.weeks) });
    }
    return reply({ apodo: (yo.data as { nick: string } | null)?.nick ?? null, grupos: [...grupos.values()] });
}

/** Lo que contesta la base al entrar a un grupo, para mostrar. */
const NO: Record<string, [string, number]> = { no: ['No hay ningún grupo con ese código.', 404], lleno: ['Ese grupo ya está completo.', 409], muchos: [`Podés estar en ${GRUPOS} grupos como mucho.`, 409] };

export async function POST(request: NextRequest) {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const id = await userId(); if (!id) return reply({ error: 'Sin sesión' }, 401);
    const db = createAdminClient();
    if (body?.accion === 'anotar') {
        const r = leerResultado(body); if (!r) return reply({ error: 'Datos inválidos' }, 400);
        if (r.week < semana(-36) || r.week > semana(36)) return reply({ error: 'Esa semana ya cerró.' }, 409);
        const puntos = puntosRival(r), { error } = await db.rpc('game_week_submit', { p_user: id, p_sport: r.sport, p_week: r.week, p_points: puntos, p_margin: r.dif });
        if (error?.code === '23503') return reply({ error: 'Elegí un nombre.' }, 428);
        return error ? fail('anotar', error.message) : reply({ puntos });
    }
    if (body?.accion === 'salir') {
        if (typeof body.grupo !== 'string' || !UUID.test(body.grupo)) return reply({ error: 'Datos inválidos' }, 400);
        const { error } = await db.rpc('game_group_leave', { p_user: id, p_group: body.grupo });
        return error ? fail('salir', error.message) : reply({ ok: true });
    }
    const sport = deporte(body?.deporte); if (!sport || (body?.accion !== 'crear' && body?.accion !== 'entrar')) return reply({ error: 'Datos inválidos' }, 400);
    const yo = await db.from('game_challenge_players').select('nick').eq('user_id', id).maybeSingle();
    if (yo.error) return fail('apodo', yo.error.message);
    if (!yo.data) return reply({ error: 'Elegí un nombre.' }, 428);
    const entrar = (code: string) => db.rpc('game_group_join', { p_user: id, p_code: code, p_sport: sport, p_people: GENTE, p_groups: GRUPOS });
    if (body.accion === 'entrar') {
        const code = codigo(typeof body.codigo === 'string' ? body.codigo : ''); if (!code) return reply({ error: NO.no[0] }, 404);
        const { data, error } = await entrar(code); if (error) return fail('entrar', error.message);
        return data === 'ok' ? reply({ ok: true }) : reply({ error: NO[data as string]?.[0] ?? NO.no[0] }, NO[data as string]?.[1] ?? 404);
    }
    const name = limpio(typeof body.nombre === 'string' ? body.nombre : ''); if (!valido(name)) return reply({ error: 'Usá de 3 a 16 letras o números.' }, 400);
    // Un código repetido es muy raro: se prueba con otro.
    for (let n = 0; n < 4; n++) {
        const code = Array.from({ length: LARGO }, () => LETRAS[randomInt(LETRAS.length)]).join('');
        const { error } = await db.from('game_groups').insert({ code, name, sport, week: semana(-12) });
        if (error?.code === '23505') continue;
        if (error) return fail('crear', error.message);
        const { data, error: e } = await entrar(code); if (!e && data === 'ok') return reply({ code });
        await db.from('game_groups').delete().eq('code', code);
        return e ? fail('crear', e.message) : reply({ error: NO[data as string]?.[0] ?? NO.no[0] }, 409);
    }
    return fail('crear', 'sin código libre');
}
