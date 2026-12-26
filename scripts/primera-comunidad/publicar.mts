/**
 * Publica un pack de logos o una base de datos de la casa en la Comunidad de Primera: no cuelga de ninguna cuenta y sale
 * con la firma que se le diga. En Super Admin figura como "De la casa". Si ya hay uno de la casa con la misma firma, el
 * mismo tipo y el mismo nombre, lo reemplaza y conserva las descargas.
 *
 *   node --experimental-strip-types scripts/primera-comunidad/publicar.mts <archivo.zip|.json> "<nombre>" <firma> [--seco]
 *
 * Lee NEXT_PUBLIC_SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY de .env.local. El archivo no va al repo.
 */
import { randomUUID } from 'node:crypto';
import { openAsBlob, readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';

import { contar, leerBase, type Cuenta } from '../../src/features/primera/data/base.ts';
import { archivoDe, MIME, PESO, titulo, type Tipo } from '../../src/features/primera/data/comunidad.ts';
import { conLogo, type Sport } from '../../src/features/primera/data/model.ts';
import { leerPack } from '../../src/features/primera/data/pack.ts';

const [file, name, firma] = process.argv.slice(2).filter((q) => !q.startsWith('--')), seco = process.argv.includes('--seco');
const no = (why: string): never => { console.error(why); process.exit(1); };
const title = titulo(name); if (!file || !title || !/^[\p{L}\p{N}_.-]{3,16}$/u.test(firma ?? '')) no('Uso: publicar.mts <archivo> "<nombre de 3 a 40>" <firma de 3 a 16> [--seco]');
const tipo: Tipo = /\.zip$/i.test(file) ? 'logos' : 'base', blob = await openAsBlob(file, { type: MIME[tipo] }); if (blob.size > PESO[tipo]) no(`Pesa ${blob.size}: el tope es ${PESO[tipo]}.`);

let summary: Cuenta, sport: Sport | null;
if (tipo === 'base') { const r = leerBase(await blob.text()); if (r.ok === false) no(r.why); else { summary = contar(r.base, r.base.sport); sport = r.base.sport; } } else {
    const all = new Map((['rugby', 'hockey'] as const).flatMap((s) => conLogo(s).map((c) => [c.id, { name: c.name, sport: s }] as const))), r = await leerPack(blob, (id) => all.has(id));
    if (r.ok === false) no(r.why); else { const teams = Object.keys(r.pack.equipos).map((id) => all.get(id)!), sports = new Set(teams.map((t) => t.sport)); summary = { logos: teams.length, muestra: [...new Set(teams.map((t) => t.name))].slice(0, 40) }; sport = sports.size === 1 ? [...sports][0] : null; if (r.pack.malos) no(`Trae ${r.pack.malos} imágenes que no sirven.`); }
}
console.log({ tipo, title, firma, peso: blob.size, sport: sport! ?? 'los dos', logos: summary!.logos, clubes: summary!.clubes, nombres: summary!.nombres }); if (seco) process.exit(0);

const env = Object.fromEntries(readFileSync('.env.local', 'utf8').split(/\r?\n/).flatMap((l) => { const m = /^([A-Z_]+)=(.*)$/.exec(l); return m ? [[m[1], m[2].trim().replace(/^"|"$/g, '')]] : []; }));
const db = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const nick = await db.from('game_challenge_players').select('user_id').ilike('nick', firma.replace(/[\\_%]/g, '\\$&')).limit(1); if (nick.error) no(nick.error.message); if (nick.data!.length) no('Esa firma es el nombre de usuario de un jugador.');
const old = await db.from('game_packs').select('id').is('user_id', null).eq('signed', firma).eq('kind', tipo).eq('title', title!).maybeSingle(); if (old.error) no(old.error.message);
const id = (old.data as { id: string } | null)?.id ?? randomUUID(), up = await db.storage.from('game-packs').upload(archivoDe(id, tipo), blob, { contentType: MIME[tipo], upsert: true }); if (up.error) no(`No se pudo subir: ${up.error.message}`);
const { error } = await db.from('game_packs').upsert({ id, user_id: null, signed: firma, kind: tipo, sport: sport!, title, state: 'publicado', why: null, size: blob.size, summary: summary!, published_at: new Date().toISOString() }); if (error) no(error.message);
console.log(old.data ? 'Reemplazado' : 'Publicado', id);
