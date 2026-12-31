/**
 * Pasa por el filtro lo que quedó esperando en la Comunidad de Primera y dice qué se puede mostrar. Con --publicar, lo publica.
 * Los packs de logos no se tocan: se miran a mano.
 *
 *   node --experimental-strip-types scripts/primera-comunidad/esperando.mts [--publicar]
 *
 * Lee NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY de .env.local.
 */
import { readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

import { contar, leerBase } from '../../src/features/primera/data/base.ts';
import { archivoDe } from '../../src/features/primera/data/comunidad.ts';
import { grave, queMolesta } from '../../src/features/primera/data/filtro.ts';

const publicar = process.argv.includes('--publicar'), env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).flatMap((l) => { const m = /^([A-Z_]+)=(.*)$/.exec(l); return m ? [[m[1], m[2].trim().replace(/^"|"$/g, '')]] : []; }));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const { data, error } = await db.from('game_packs').select('id, title, sport, size').eq('state', 'revision').eq('kind', 'base').order('created_at'); if (error) throw Error(error.message);
let bien = 0; const mal: string[] = [];
for (const q of data as { id: string; title: string; sport: string; size: number }[]) {
    const got = await db.storage.from('game-packs').download(archivoDe(q.id, 'base')); if (got.error) { mal.push(`${q.title}: no se pudo abrir`); continue; }
    const r = leerBase(await got.data.text()); if (r.ok === false) { mal.push(`${q.title}: ${r.why}`); continue; }
    const why = grave(q.title) ? q.title : queMolesta(r.base); if (why) { mal.push(`${q.title}: «${why}»`); continue; }
    if (publicar) { const up = await db.from('game_packs').update({ state: 'publicado', why: null, summary: contar(r.base, r.base.sport), published_at: new Date().toISOString() }).eq('id', q.id).eq('state', 'revision'); if (up.error) { mal.push(`${q.title}: ${up.error.message}`); continue; } }
    bien++;
}
console.log(`${publicar ? 'Publicadas' : 'Pasan'}: ${bien} de ${data!.length}`); for (const m of mal) console.log('  queda esperando:', m);
