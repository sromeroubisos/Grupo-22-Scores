/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, useSyncExternalStore, useMemo } from 'react';
import { CLUBS, conLogo, nombreDelJuego, originalClub, type Club, type Gender, type Sport } from '@/features/primera/data/model';
import { leerBase, type Base } from '@/features/primera/data/base';
import { imagenesZip, leerPack, MAX_FOTO, MAX_LOGOS, MAX_TEXTO, type Pack } from '@/features/primera/data/pack';
import { countryOf } from '@/features/primera/data/names';
import { reconocedor } from '@/features/primera/data/reconocer';
import { alCambiar, versionEscudos } from './escudos';
import { instalarLogos, packInstalado, prepararFoto, quitarLogos, sacarLogo, sumarLogos } from './packLogos';
import { Confirm, Sheet, Stepper } from './menu';
import type { Lista } from './nombres';
import { TeamPicker } from './QuickMatch';
import { protect } from './storage';
import { Crest } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

const SPORTS = ['rugby', 'hockey'] as const;
const cuantos = (sport: Sport, equipos: Record<string, string>) => conLogo(sport).filter((c) => equipos[c.id]).length;
/** Los que se llaman igual en el mismo país llevan el mismo logo: el masculino y el femenino. */
const iguales = (sport: Sport, c: Club) => { const l = conLogo(sport).filter((q) => q.name === c.name && countryOf(q.id, q.group) === countryOf(c.id, c.group)).map((q) => q.id); return l.length ? l : [c.id]; };
interface Foto { file: string; url: string; data: Uint8Array<ArrayBuffer>; ids: string[] | null; /** Cómo se llama su club. */ club: string }
const comoLista = (b: Base): Lista => ({ nombre: b.nombre, autor: '', nombres: b.nombres!, ...(b.jugadores ? { jugadores: b.jugadores } : {}) });
/** Cuántas sin ubicar se muestran: el que trae más, las va a nombrar antes. */
const SUELTAS = 60;

/** Un archivo con nombres, jugadores y logos; también muchas imágenes juntas o de a una. Nada sale de este dispositivo. */
export default function Logos({ sport, nombres, trae, onListo, onNombres, onBack }: { sport: Sport; /** Los archivos que ya se eligieron en otra pantalla: se leen al abrir. */ trae?: File[]; /** Quedó puesto: el que la abrió con archivos sigue con lo suyo. */ onListo?: (aviso: string) => void; /** El complemento de nombres que está puesto. */ nombres: Lista | null; /** Lo cambia o lo quita. Falso si no entró en el dispositivo. */ onNombres: (n: Lista | null) => boolean; onBack: () => void }) {
    useSyncExternalStore(alCambiar, versionEscudos, () => 0);
    const [said, setSaid] = useState(''), [bad, setBad] = useState(''), [va, setVa] = useState<number | null>(null), [ask, setAsk] = useState<Pack | 'quitar' | 'nombres' | null>(null), [gender, setGender] = useState<Gender>(sport === 'hockey' ? 'f' : 'm');
    const [fotos, setFotos] = useState<Foto[] | null>(null), [cual, setCual] = useState<Foto | null>(null), [uno, setUno] = useState<Club | null>(null), [mal, setMal] = useState('');
    const file = useRef<HTMLInputElement>(null), sola = useRef<HTMLInputElement>(null), urls = useRef<string[]>([]), hay = packInstalado(), busy = va !== null;
    const soltar = () => { for (const u of urls.current) URL.revokeObjectURL(u); urls.current = []; };
    useEffect(() => soltar, []);
    const cerrar = () => { soltar(); setFotos(null); setCual(null); }, sinLugar = 'No queda lugar en este dispositivo para guardar los logos.';
    const listo = (aviso: string) => { setSaid(aviso); onListo?.(aviso); };
    const put = async (p: Pack) => {
        setAsk(null); setVa(99); const ok = await instalarLogos(p, sport); setVa(null); if (!ok) { setBad(sinLugar); return; }
        void protect(); listo(p.malos ? `Pack listo. ${p.malos} imágenes no son PNG de 500 × 500 y quedaron afuera.` : 'Pack listo.');
    };
    const pick = async (l: File[]) => {
        if (!l.length) return; setBad(''); setSaid(''); setVa(0); let todas: { name: string; abrir: () => Promise<Blob | null> }[] = [];
        // Primero los nombres: con ellos puestos, cada logo encuentra a su club.
        const textos: (string | null)[] = [], zips = new Map<File, Awaited<ReturnType<typeof imagenesZip>>>();
        for (const f of l) if (/\.json$/i.test(f.name)) textos.push(f.size > MAX_TEXTO ? null : await f.text()); else if (/\.zip$/i.test(f.name)) { const r = await imagenesZip(f); zips.set(f, r); if (r.ok) for (const q of r.textos) textos.push(await q()); }
        if (textos.length) {
            const b = textos.map((q) => (q ? leerBase(q) : null)).flatMap((r) => (r?.ok && r.base.nombres ? [r.base] : [])), mia = b.find((q) => q.sport === sport);
            if (!mia) { if (!zips.size) { setVa(null); setBad(b.length ? 'Ese archivo es del otro deporte.' : 'Ese archivo no trae nombres de clubes.'); return; } }
            else if (!onNombres(comoLista(mia))) { setVa(null); setBad(sinLugar); return; } else { void protect(); setSaid('Nombres puestos.'); }
            l = l.filter((f) => !/\.json$/i.test(f.name)); if (!l.length || (zips.size === l.length && [...zips.values()].every((r) => r.ok && !r.indice && !r.fotos.length))) { setVa(null); if (!mia) setBad(b.length ? 'Ese archivo es del otro deporte.' : 'Ese archivo no trae nombres de clubes.'); else listo('Nombres puestos.'); return; }
        }
        for (const f of l) {
            if (!/\.zip$/i.test(f.name)) { todas.push({ name: f.name, abrir: async () => (f.size > MAX_FOTO ? null : f) }); continue; }
            const r = zips.get(f)!; if (r.ok === false) { setVa(null); setBad(r.why); return; }
            if (r.indice) { const all = new Set(SPORTS.flatMap((q) => conLogo(q)).map((c) => c.id)), p = await leerPack(f, (id) => all.has(id)); setVa(null); if (p.ok === false) setBad(p.why); else if (hay) setAsk(p.pack); else await put(p.pack); return; }
            todas.push(...r.fotos);
        }
        todas = todas.slice(0, MAX_LOGOS);
        const saben = SPORTS.map((q) => { const clubs = conLogo(q); return { de: reconocedor(clubs.map((c) => ({ id: c.id, name: c.name, pais: countryOf(c.id, c.group), otros: [originalClub(q, c.id)?.name ?? c.name, nombreDelJuego(q, c.id) ?? c.name] }))), nombre: new Map(clubs.map((c) => [c.id, c.name])) }; });
        const out: Foto[] = []; let hechas = 0, sueltas = 0;
        // De a pocas: cada una se abre, se achica y se suelta.
        for (let i = 0; i < todas.length; i += 6) {
            await Promise.all(todas.slice(i, i + 6).map(async (q) => {
                const r = saben.map((x) => x.de(q.name)), ids = r.flatMap((x) => x ?? []); if (!ids.length && ++sueltas > SUELTAS) return;
                const b = await q.abrir(), data = b && await prepararFoto(b); if (!data) return;
                const url = URL.createObjectURL(new Blob([data])); urls.current.push(url); out.push({ file: q.name.split('/').pop()!, url, data, ids: ids.length ? ids : null, club: saben.map((x) => x.nombre.get(ids[0])).find(Boolean) ?? '' });
            }));
            hechas += 6; setVa(Math.min(99, Math.round((hechas / todas.length) * 100)));
        }
        setVa(null); if (out.length) setFotos(out); else { soltar(); setBad('Ahí no hay ninguna imagen que se pueda abrir.'); }
    };
    // Una sola vez: en desarrollo React arranca los efectos dos veces.
    const leido = useRef(false);
    useEffect(() => { if (trae && !leido.current) { leido.current = true; void pick(trae); } });
    // Al poner o quitar nombres, la lista de clubes se vuelve a leer: el catálogo cambia por dentro.
    const lista = useMemo<Club[]>(() => (nombres ? [] : []), [nombres]);
    const listas = fotos?.filter((q) => q.ids) ?? [], sueltas = fotos?.filter((q) => !q.ids) ?? [];
    const poner = async () => { setVa(99); const ok = await sumarLogos(listas.map((q) => ({ ids: q.ids!, data: q.data })), sport); setVa(null); if (!ok) { setBad(sinLugar); return; } void protect(); cerrar(); listo('Logos puestos.'); };
    const ponerUno = async (b: Blob | undefined | null) => {
        if (!b || !uno) return; setMal(''); const data = b.size > MAX_FOTO ? null : await prepararFoto(b); if (!data) { setMal('Ahí no hay ninguna imagen que se pueda abrir.'); return; }
        if (await sumarLogos([{ ids: iguales(sport, uno), data }], sport)) { void protect(); setUno(null); } else setMal(sinLugar);
    };
    const pegar = async () => {
        setMal('');
        try { for (const q of await navigator.clipboard.read()) { const type = q.types.find((x) => x.startsWith('image/')); if (type) { await ponerUno(await q.getType(type)); return; } } } catch { /* Sin permiso, o el navegador no sabe. */ }
        setMal('No hay ninguna imagen copiada.');
    };
    const rama = <Stepper label="Rama" value={gender} onChange={(g) => setGender(g as Gender)} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />;
    if (fotos) return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={cerrar}>Volver</button><h2>Pack de equipos</h2></header>
        <div className={s.setup}>
            <h3>Clubes reconocidos: {listas.length}</h3>
            {sueltas.length > 0 && <p className={m.logosHas}>Imágenes sin ubicar: {sueltas.length}. Tocá cada una para elegir su club, o dejalas afuera.</p>}
            <div className={s.actions}><button type="button" className={s.go} disabled={busy || !listas.length} onClick={() => void poner()}>Ponerlos</button><button type="button" className={s.alt} disabled={busy} onClick={cerrar}>Cancelar</button></div>
            <p role="alert" className={m.bad}>{bad}</p>
        </div>
        <ul className={m.fotos}>{[...sueltas, ...listas].slice(0, 240).map((q) => <li key={q.url}><button type="button" data-falta={!q.ids || undefined} onClick={() => setCual(q)}><img src={q.url} alt="" width={44} height={44} loading="lazy" />{q.ids ? <strong translate="no">{q.club}</strong> : <strong>Elegir el club</strong>}<small translate="no">{q.file}</small></button></li>)}</ul>
        {cual && <Sheet title="¿De qué club es?" wide onClose={() => setCual(null)}>{rama}<TeamPicker key={gender} sport={sport} gender={gender} own={lista} skip="sel" tall onPick={(c) => { setFotos((l) => l!.map((q) => (q.url === cual.url ? { ...q, ids: iguales(sport, c), club: c.name } : q))); setCual(null); }} /></Sheet>}
    </section>;
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Pack de equipos</h2></header>
        <div className={s.setup}>
            <p className={m.logosHas}>Agregá un archivo con nombres, jugadores y logos, o muchas imágenes juntas: cada una va al club que dice su nombre.</p>
            <div className={s.actions}><button type="button" className={s.go} disabled={busy} onClick={() => file.current?.click()}>{va !== null ? `Leyendo ${va}%` : hay || nombres ? 'Agregar otro archivo' : 'Agregar un archivo'}</button>{hay && <button type="button" className={s.alt} disabled={busy} onClick={() => setAsk('quitar')}>Quitar los logos</button>}{nombres && <button type="button" className={s.alt} disabled={busy} onClick={() => setAsk('nombres')}>Quitar los nombres</button>}
                <input ref={file} type="file" multiple accept="image/png,image/jpeg,image/webp,.zip,application/zip,.json,application/json" hidden onChange={(e) => { void pick([...(e.target.files ?? [])]); e.target.value = ''; }} /></div>
            <p role="alert" className={m.bad}>{bad}</p><p role="status" className={s.done}>{said}</p>
            {nombres && <p className={m.logosHas}>Tenés puestos los nombres <b translate="no">{nombres.nombre || 'de un archivo'}</b></p>}
            {hay && <p className={m.logosHas}>Con logo: {cuantos('rugby', hay.equipos)} clubes de rugby y {cuantos('hockey', hay.equipos)} de hockey.</p>}
            {rama}
            <p className={s.note}>O tocá un club para ponerle el suyo. Los logos quedan solo en este dispositivo.</p>
        </div>
        <TeamPicker key={gender} sport={sport} gender={gender} own={lista} skip="sel" onPick={(c) => { setMal(''); setUno(CLUBS[sport].find((q) => q.id === c.id) ?? c); }} tall />
        {uno && <Sheet title={uno.name} onClose={() => setUno(null)}><div className={m.unLogo}><Crest id={uno.id} name={uno.name} kit={uno.kit} size={96} /><div>
            <button type="button" className={s.go} onClick={() => sola.current?.click()}>Elegir una imagen</button><input ref={sola} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => { void ponerUno(e.target.files?.[0]); e.target.value = ''; }} />
            <button type="button" className={s.alt} onClick={() => void pegar()}>Pegar la imagen copiada</button>
            {hay?.equipos[uno.id] && <button type="button" className={s.alt} onClick={() => void sacarLogo(iguales(sport, uno), sport).then((ok) => { if (ok) setUno(null); else setMal(sinLugar); })}>Volver al escudo del juego</button>}
        </div></div><p role="alert" className={m.bad}>{mal}</p></Sheet>}
        {ask === 'quitar' && <Confirm title="Quitar los logos" text="Todos los clubes vuelven al escudo del juego. Para ponerlos de nuevo vas a necesitar las imágenes." yes="Quitarlos" danger onYes={() => { setAsk(null); setSaid(''); void quitarLogos().then((ok) => { if (!ok) setBad('No se pudo quitar el pack.'); }); }} onClose={() => setAsk(null)} />}
        {ask === 'nombres' && <Confirm title="Quitar los nombres" text="Los clubes vuelven a llamarse como en el juego. Tus partidas siguen igual." yes="Quitarlos" danger onYes={() => { setAsk(null); setSaid(''); if (!onNombres(null)) setBad(sinLugar); }} onClose={() => setAsk(null)} />}
        {ask && typeof ask !== 'string' && <Confirm title="Cambiar el pack" text="El que tenés puesto se borra y queda el nuevo." yes="Cambiarlo" danger onYes={() => void put(ask)} onClose={() => setAsk(null)} />}
    </section>;
}
