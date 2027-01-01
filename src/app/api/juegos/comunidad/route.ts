/**
 * La Comunidad de Primera: bases de datos y packs de logos que publica un usuario y se bajan otros.
 *
 *   GET  /api/juegos/comunidad?tipo=base&sport=rugby&orden=nuevas → { lista }   lo aprobado, sin sesión también
 *   GET  /api/juegos/comunidad?tipo=base&sport=rugby&clase=club → { lista }   solo clubes. También jugador, division, torneo y nombres
 *   GET  /api/juegos/comunidad?mias=1        → { lista, apodo }   lo de esta cuenta, en cualquier estado
 *   POST { hacer: 'empezar', tipo, sport, titulo, peso } → { id, url }   adónde subir el archivo
 *   POST { hacer: 'listo', id }              → { estado }   abre lo que se subió, lo revisa y lo publica. Con insultos, links o logos queda esperando
 *   POST { hacer: 'bajar', id }              → { url }   sirve un minuto. Sin sesión también
 *   POST { hacer: 'puntuar', id, estrellas } → { votos, estrellas }   de 1 a 5, un voto por cuenta que se puede cambiar
 *   POST { hacer: 'avisar', id }             → { ok }   hay algo mal
 *   POST { hacer: 'borrar', id }             → { ok }   solo quien la publicó
 *
 * El archivo va derecho del navegador al depósito privado: un pack de logos no entra en un pedido. Lo que se muestra
 * (cuántos clubes, qué nombres) lo cuenta este servidor al abrirlo, no lo dice quien lo sube.
 */
import { randomUUID } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';

import { contar, leerBase, type Cuenta } from '@/features/primera/data/base';
import { archivoDe, AVISOS, CLASES, CUPO, esPuntaje, PESO, POR_DIA, promedio, titulo, type Estado, type Publicacion, type Tipo } from '@/features/primera/data/comunidad';
import { grave, queMolesta } from '@/features/primera/data/filtro';
import { conLogo, type Sport } from '@/features/primera/data/model';
import { leerPack } from '@/features/primera/data/pack';
import { isSuperAdmin } from '@/lib/auth/server';
import { consumeRateLimit } from '@/lib/rateLimit';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';
/** Traer y abrir un pack grande lleva unos cuantos segundos. */
export const maxDuration = 120;

const BUCKET = 'game-packs';
const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (what: string, message: string) => { console.error(`[api/juegos/comunidad] ${what}`, message); return reply({ error: 'La Comunidad no está disponible ahora.' }, 503); };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const isSport = (v: unknown): v is Sport => v === 'rugby' || v === 'hockey', isTipo = (v: unknown): v is Tipo => v === 'base' || v === 'logos';

async function userId(): Promise<string | null> { const supabase = await createClient(); return (await supabase.auth.getUser()).data.user?.id ?? null; }

const COLS = 'id, kind, sport, title, size, summary, downloads, stars_n, stars_sum, signed, published_at, autor:game_challenge_players(nick)';
interface Row { id: string; kind: Tipo; sport: Sport | null; title: string; size: number; summary: Cuenta; downloads: number; stars_n: number; stars_sum: number; /** La firma de lo que publica la casa, que no es de ninguna cuenta. */ signed: string | null; published_at: string | null; autor: { nick: string } | null; state?: Estado; why?: string | null }
const shape = (r: Row): Publicacion => ({ id: r.id, tipo: r.kind, sport: r.sport, titulo: r.title, autor: r.signed ?? r.autor?.nick ?? '', ...(r.published_at ? { fecha: r.published_at } : {}), cuenta: r.summary, peso: r.size, bajadas: r.downloads, votos: r.stars_n, estrellas: promedio(r.stars_n, r.stars_sum), ...(r.state ? { estado: r.state, porque: r.why } : {}) });

export async function GET(request: NextRequest) {
    const q = request.nextUrl.searchParams, db = createAdminClient();
    if (q.get('mias')) {
        const me = await userId(); if (!me) return reply({ error: 'Entrá con tu cuenta.' }, 401);
        const [mine, nick] = await Promise.all([db.from('game_packs').select(`${COLS}, state, why`).eq('user_id', me).neq('state', 'subiendo').order('created_at', { ascending: false }).limit(60), db.from('game_challenge_players').select('nick').eq('user_id', me).maybeSingle()]);
        if (mine.error || nick.error) return fail('mias', (mine.error ?? nick.error)!.message);
        return reply({ lista: (mine.data as unknown as Row[]).map(shape), apodo: (nick.data as { nick: string } | null)?.nick ?? null });
    }
    const tipo = q.get('tipo'), sport = q.get('sport'); if (!isTipo(tipo) || !isSport(sport)) return reply({ error: 'Ese pedido no se entiende.' }, 400);
    const clase = CLASES.find((c) => c === q.get('clase')); if (q.get('clase') && (!clase || tipo !== 'base')) return reply({ error: 'Ese pedido no se entiende.' }, 400);
    const all = db.from('game_packs').select(COLS).eq('state', 'publicado').eq('kind', tipo).or(`sport.is.null,sport.eq.${sport}`);
    // Sin pedir una clase van solo las bases enteras: lo suelto tiene su lugar.
    const ask = tipo === 'logos' ? all : clase ? all.eq('summary->>clase', clase) : all.is('summary->>clase', null);
    const { data, error } = await (q.get('orden') === 'nuevas' ? ask : ask.order('downloads', { ascending: false })).order('published_at', { ascending: false }).limit(60);
    if (error) return fail('lista', error.message);
    const lista = (data as unknown as Row[]).map(shape), me = lista.length ? await userId() : null; if (!me) return reply({ lista });
    const votos = await db.from('game_pack_ratings').select('pack_id, stars').eq('user_id', me).in('pack_id', lista.map((x) => x.id)); if (votos.error) return fail('votos', votos.error.message);
    const mio = new Map((votos.data as { pack_id: string; stars: number }[]).map((v) => [v.pack_id, v.stars]));
    return reply({ lista: lista.map((x) => ({ ...x, mio: mio.get(x.id) })) });
}

/** Abre lo que se subió. Devuelve lo que trae, o por qué no sirve. */
async function revisar(file: Blob, tipo: Tipo, sport: Sport | null): Promise<{ cuenta: Cuenta; sport: Sport | null; /** Trae algo que hay que mirar antes de mostrarlo. */ mirar: boolean } | { why: string }> {
    if (file.size > PESO[tipo]) return { why: 'El archivo pesa demasiado.' };
    if (tipo === 'base') {
        const r = leerBase(await file.text()); if (r.ok === false) return { why: r.why };
        return r.base.sport === sport ? { cuenta: contar(r.base, r.base.sport), sport, mirar: !!queMolesta(r.base) } : { why: 'Esa base de datos es del otro deporte.' };
    }
    const name = new Map((['rugby', 'hockey'] as const).flatMap((s) => conLogo(s).map((c) => [c.id, { name: c.name, sport: s }] as const)));
    const r = await leerPack(file, (id) => name.has(id)); if (r.ok === false) return { why: r.why };
    const teams = Object.keys(r.pack.equipos).map((id) => name.get(id)!), sports = new Set(teams.map((t) => t.sport));
    return { cuenta: { logos: teams.length, muestra: [...new Set(teams.map((t) => t.name))].slice(0, 40) }, sport: sports.size === 1 ? [...sports][0] : null, mirar: true };
}

export async function POST(request: NextRequest) {
    const b = await request.json().catch(() => null) as Record<string, unknown> | null; if (!b || typeof b !== 'object') return reply({ error: 'Ese pedido no se entiende.' }, 400);
    const db = createAdminClient(), id = typeof b.id === 'string' && UUID.test(b.id) ? b.id : null, store = db.storage.from(BUCKET);

    if (b.hacer === 'bajar') {
        if (!id) return reply({ error: 'Esa publicación no existe.' }, 404);
        const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() ?? 'x', may = await consumeRateLimit(`comunidad:${ip}`, 40, 600);
        if (!may.allowed) return reply({ error: 'Bajaste muchas seguidas. Probá en unos minutos.' }, 429);
        const { data: tipo, error } = await db.rpc('game_pack_hit', { p_id: id }); if (error) return fail('bajar', error.message);
        if (!isTipo(tipo)) return reply({ error: 'Esa publicación ya no está.' }, 404);
        const url = await store.createSignedUrl(archivoDe(id, tipo), 60); if (url.error) return fail('permiso', url.error.message);
        return reply({ url: url.data.signedUrl });
    }

    const me = await userId(); if (!me) return reply({ error: 'Entrá con tu cuenta.' }, 401);

    if (b.hacer === 'empezar') {
        const title = titulo(b.titulo), { tipo, sport, peso } = b;
        if (!isTipo(tipo) || !isSport(sport)) return reply({ error: 'Ese pedido no se entiende.' }, 400);
        if (!title) return reply({ error: 'Poné un nombre de 3 a 40 letras o números.' }, 400);
        if (typeof peso !== 'number' || !(peso > 0 && peso <= PESO[tipo])) return reply({ error: 'El archivo pesa demasiado.' }, 400);
        // Lo que quedó a medio subir de antes no sirve más.
        const old = await db.from('game_packs').select('id, kind').eq('user_id', me).eq('state', 'subiendo'); if (old.error) return fail('viejas', old.error.message);
        const left = old.data as { id: string; kind: Tipo }[]; if (left.length) { await store.remove(left.map((r) => archivoDe(r.id, r.kind))); }
        const nuevo = randomUUID(), { data, error } = await db.rpc('game_pack_start', { p_id: nuevo, p_user: me, p_kind: tipo, p_sport: tipo === 'base' ? sport : null, p_title: title, p_max: CUPO[tipo], p_day: POR_DIA });
        if (error) return fail('empezar', error.message);
        if (data === 'sin-apodo') return reply({ error: 'Elegí tu nombre de usuario antes de publicar.' }, 409);
        if (data === 'lleno') return reply({ error: 'Ya tenés todas las que se pueden tener a la vez. Borrá una para publicar otra.' }, 409);
        if (data !== 'ok') return reply({ error: 'Publicaste muchas hoy. Probá mañana.' }, 429);
        const up = await store.createSignedUploadUrl(archivoDe(nuevo, tipo)); if (up.error) return fail('subida', up.error.message);
        return reply({ id: nuevo, url: up.data.signedUrl });
    }

    if (!id) return reply({ error: 'Esa publicación no existe.' }, 404);
    if (b.hacer === 'puntuar') {
        if (!esPuntaje(b.estrellas)) return reply({ error: 'Elegí de 1 a 5 estrellas.' }, 400);
        const { data, error } = await db.rpc('game_pack_rate', { p_id: id, p_user: me, p_stars: b.estrellas }); if (error) return fail('puntuar', error.message);
        const q = (data as { estado: string; votos: number; suma: number }[] | null)?.[0];
        if (q?.estado === 'propia') return reply({ error: 'No podés puntuar lo tuyo.' }, 409);
        return q?.estado === 'ok' ? reply({ votos: q.votos, estrellas: promedio(q.votos, q.suma) }) : reply({ error: 'Esa publicación ya no está.' }, 404);
    }
    if (b.hacer === 'avisar') { const { error } = await db.rpc('game_pack_report', { p_id: id, p_user: me, p_max: AVISOS }); return error ? fail('avisar', error.message) : reply({ ok: true }); }

    const one = await db.from('game_packs').select('kind, sport, state, title').eq('id', id).eq('user_id', me).maybeSingle(); if (one.error) return fail('una', one.error.message);
    const r = one.data as { kind: Tipo; sport: Sport | null; state: Estado; title: string } | null; if (!r) return reply({ error: 'Esa publicación no existe.' }, 404);
    const file = archivoDe(id, r.kind), drop = async () => { const gone = await store.remove([file]); if (gone.error) return gone.error.message; return (await db.from('game_packs').delete().eq('id', id).eq('user_id', me)).error?.message; };

    if (b.hacer === 'borrar') { const bad = await drop(); return bad ? fail('borrar', bad) : reply({ ok: true }); }
    if (b.hacer === 'listo') {
        if (r.state !== 'subiendo') return reply({ estado: r.state });
        const got = await store.download(file); if (got.error) return fail('abrir', got.error.message);
        const q = await revisar(got.data, r.kind, r.sport); if ('why' in q) { const bad = await drop(); if (bad) console.error('[api/juegos/comunidad] limpiar', bad); return reply({ error: q.why }, 422); }
        // Se ve enseguida. Espera solo lo que trae insultos o links, y los packs de logos, que son imágenes de otros.
        const estado: Estado = (!q.mirar && !grave(r.title)) || (await isSuperAdmin()) ? 'publicado' : 'revision';
        const { error } = await db.from('game_packs').update({ state: estado, sport: q.sport, size: got.data.size, summary: q.cuenta, ...(estado === 'publicado' ? { published_at: new Date().toISOString() } : {}) }).eq('id', id).eq('state', 'subiendo');
        return error ? fail('listo', error.message) : reply({ estado });
    }
    return reply({ error: 'Ese pedido no se entiende.' }, 400);
}
