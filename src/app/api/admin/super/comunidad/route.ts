/**
 * La revisión de la Comunidad de Primera (solo super admin).
 *
 *   GET  → { lista }   lo que espera, y después lo publicado y lo rechazado
 *   POST { id, hacer: 'ver' }                → { url, tipo }   para abrir el archivo
 *   POST { id, hacer: 'aprobar' }            → { ok }   se ve en el juego y se olvidan los avisos
 *   POST { id, hacer: 'rechazar', porque }   → { ok }   deja de verse; quien la publicó lee el motivo
 */
import { NextRequest, NextResponse } from 'next/server';

import { archivoDe, type Tipo } from '@/features/primera/data/comunidad';
import { requireSuperAdmin } from '@/lib/auth/server';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';

const reply = (body: unknown, status = 200) => NextResponse.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
const fail = (what: string, message: string) => { console.error(`[api/admin/super/comunidad] ${what}`, message); return reply({ error: 'No se pudo leer la Comunidad. Puede faltar la migración 20261225200000_comunidad_de_la_casa.sql.' }, 503); };
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const allowed = async () => { try { await requireSuperAdmin(); return true; } catch { return false; } };

export async function GET() {
    if (!(await allowed())) return reply({ error: 'Sin permiso.' }, 401);
    const cols = 'id, kind, sport, title, state, why, size, summary, downloads, created_at, signed, autor:game_challenge_players(nick), avisos:game_pack_reports(count)', db = createAdminClient();
    const [wait, rest] = await Promise.all([db.from('game_packs').select(cols).eq('state', 'revision').order('created_at').limit(100), db.from('game_packs').select(cols).in('state', ['publicado', 'rechazado']).order('created_at', { ascending: false }).limit(100)]);
    if (wait.error || rest.error) return fail('lista', (wait.error ?? rest.error)!.message);
    return reply({ lista: [...(wait.data ?? []), ...(rest.data ?? [])] });
}

export async function POST(request: NextRequest) {
    if (!(await allowed())) return reply({ error: 'Sin permiso.' }, 401);
    const b = await request.json().catch(() => null) as { id?: unknown; hacer?: unknown; porque?: unknown } | null;
    if (!b || typeof b.id !== 'string' || !UUID.test(b.id)) return reply({ error: 'Esa publicación no existe.' }, 404);
    const db = createAdminClient(), one = await db.from('game_packs').select('kind, state, published_at').eq('id', b.id).maybeSingle(); if (one.error) return fail('una', one.error.message);
    const r = one.data as { kind: Tipo; state: string; published_at: string | null } | null; if (!r || r.state === 'subiendo') return reply({ error: 'Esa publicación no existe.' }, 404);
    if (b.hacer === 'ver') { const url = await db.storage.from('game-packs').createSignedUrl(archivoDe(b.id, r.kind), 120); return url.error ? fail('ver', url.error.message) : reply({ url: url.data.signedUrl, tipo: r.kind }); }
    if (b.hacer === 'aprobar') {
        const gone = await db.from('game_pack_reports').delete().eq('pack_id', b.id); if (gone.error) return fail('avisos', gone.error.message);
        const { error } = await db.from('game_packs').update({ state: 'publicado', why: null, published_at: r.published_at ?? new Date().toISOString() }).eq('id', b.id); return error ? fail('aprobar', error.message) : reply({ ok: true });
    }
    if (b.hacer === 'rechazar') {
        const why = typeof b.porque === 'string' ? b.porque.trim().slice(0, 200) : ''; if (!why) return reply({ error: 'Escribí el motivo: lo lee quien la publicó.' }, 400);
        const { error } = await db.from('game_packs').update({ state: 'rechazado', why }).eq('id', b.id); return error ? fail('rechazar', error.message) : reply({ ok: true });
    }
    return reply({ error: 'Ese pedido no se entiende.' }, 400);
}
