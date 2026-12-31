/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { BENCH, clamp, conDibujo, dibujo, CLUBS, clubTactics, defaultTactics, FORMATIONS, FULL, genericSquad, leido, makeSquad, origin, ovr, PATTERNS, rawFor, rearrange, POS_LABEL, SKILL_KEYS, nameOf, skillLabel, STARTERS, teamLevel, type Club, type Gender, type Pattern, type Player, type SkillKey, type Skills, type Sport } from '@/features/primera/data/model';
import { elegido } from '@/features/primera/data/clasicos';
import { countryOf } from '@/features/primera/data/names';
import type { League } from '@/features/primera/season/custom';
import { plantelDe, torneoCon } from '@/features/primera/season/franquicias';
import { ClasicoBtn, ClasicoSheet } from './Clasico';
import { TOURS } from './franquicias';
import LugarSheet, { LugarBtn } from './Lugar';
import { Confirm, Rail, Sheet, Stepper, type IconName } from './menu';
import Estadio from './Estadio';
import { tr } from './idioma/tr';
import { EligePuestos } from './Puestos';
import { TeamPicker } from './QuickMatch';
import { BadgeEditor, Shield } from './Shield';
import { TeamBoard } from './squad';
import { ShirtTurn } from './Shirt';
import { Dial, KitColors, useBack } from './ui';
import { useCamisetas } from './Vestuario';
import s from './game.module.css';
import k from './menu.module.css';

/** Lo menos que puede tener una habilidad: en la escala mundial, el de la última división de un torneo local anda por ahí. */
const LOW = 5;
const shift = (p: Player, by: number): Player => {
    const sk = {} as Skills; for (const q of SKILL_KEYS) sk[q] = clamp(p.sk[q] + by, LOW, 99);
    const n = { ...p, sk }; return { ...n, pot: Math.max(p.pot, ovr(n)) };
};
/** Una habilidad sola. El techo sube si hace falta. */
const skill = (p: Player, q: SkillKey, v: number): Player => { const n = { ...p, sk: { ...p.sk, [q]: clamp(v, LOW, 99) } }; return { ...n, pot: Math.max(p.pot, ovr(n)) }; };
const alike = (a: Player, b: Player) => SKILL_KEYS.every((q) => a.sk[q] === b.sk[q]);
const blank = (sport: Sport): Club => {
    const id = `propio-${Math.floor(Math.random() * 2 ** 31).toString(36)}`, tactics = defaultTactics(sport), gender: Gender = sport === 'hockey' ? 'f' : 'm', level = sport === 'hockey' ? 65 : 45;
    return { id, name: tr('Mi equipo'), short: '', kit: { a: '#b3202c', b: '#ffffff', shorts: '#14203a', pattern: 'bastones' }, level, gender, group: 'propio', tactics, land: 'ARG', squad: genericSquad(sport, id, level, gender, tactics.formation) };
};

/** Un equipo inventado viene sin plantel: al abrirlo se le sortean los 30. */
export const withSquad = (sport: Sport, q: Club): Club => { if (q.squad && q.tactics) return q; const tactics = clubTactics(sport, q); return { ...q, tactics, squad: q.squad ?? genericSquad(sport, q.id, q.level, q.gender, tactics.formation, q.land) }; };

/** El nombre del país, sacado de las selecciones del catálogo. */
const landName = (sport: Sport, code: string) => CLUBS[sport].find((c) => c.group === 'sel' && countryOf(c.id, 'sel') === code)?.name ?? 'Argentina';

/** Sin un equipo abierto no hay camiseta que editar. */
const NADA = { a: '#ffffff', b: '#000000', shorts: '#ffffff', pattern: 'liso' as const };
type Part = 'camiseta' | 'escudo' | 'plantel' | 'estadio' | 'datos';
const PARTS: { id: Part; label: string; icon: IconName }[] = [{ id: 'camiseta', label: 'Camiseta', icon: 'camiseta' }, { id: 'escudo', label: 'Escudo', icon: 'escudo' }, { id: 'plantel', label: 'Plantel', icon: 'plantel' }, { id: 'estadio', label: 'Estadio', icon: 'club' }, { id: 'datos', label: 'Datos', icon: 'ajustes' }];

/** Armar equipos: camiseta, formación y el plantel jugador por jugador. */
export default function TeamEditor({ start, real, busy, sport, teams, leagues, onChange, onBack }: { /** Un equipo del catálogo para retocar: abre directo en él y vuelve al cerrar. */ start?: Club; /** El mismo equipo como viene en el catálogo, con su plantel. */ real?: Club; /** En qué carrera juega un equipo: mientras juegue, no se borra. */ busy?: (id: string) => string | undefined; sport: Sport; teams: Club[]; leagues: League[]; onChange: (t: Club[]) => void; onBack: () => void }) {
    const [t, setT] = useState<Club | null>(start ?? null), [was, setWas] = useState<Club | null>(start ?? null), [part, setPart] = useState<Part>(start?.group === 'propio' ? 'datos' : 'camiseta'), [ask, setAsk] = useState<'salir' | 'borrar' | null>(null), [on, setOn] = useState<number | null>(null), [swap, setSwap] = useState<number | null>(null), [place, setPlace] = useState(false), [vs, setVs] = useState(false);
    const ropa = useCamisetas(t?.kit ?? NADA, (kit) => { if (t) setT({ ...t, kit }); });
    const close = () => { setAsk(null); setOn(null); setSwap(null); if (start) onBack(); else setT(null); }, dirty = !!t && JSON.stringify(t) !== JSON.stringify(was), leave = () => (dirty ? setAsk('salir') : close());
    const [lugar, setLugar] = useState(false);
    useBack(t && !ask && !lugar && on === null && !place && !vs ? leave : null);
    const begin = (c: Club, at: Part = 'camiseta') => { const q = withSquad(sport, c); setPart(at); setT(q); setWas(q); };
    if (!t) return <section className={s.form}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Mis equipos</h2></header>
        {teams.length > 0 ? <ul className={s.saves}>{teams.map((q) => <li key={q.id}><button type="button" onClick={() => begin(q)}><Shield name={q.name} kit={q.kit} size={40} /><strong>{q.name}</strong><small>Valoración {q.level}</small></button></li>)}</ul>
            : <p className={s.lead}>Elegí de dónde es, la camiseta, el escudo y el estadio. Arranca con {FULL} jugadores inventados, con nombres y apellidos de ese lugar. Después lo usás en un partido rápido, en tus ligas o en una carrera.</p>}
        <button type="button" className={s.go} onClick={() => begin(blank(sport), 'datos')}>Armar un equipo</button>
    </section>;
    const set = (patch: Partial<Club>) => { const q = { ...t, ...patch }; setT({ ...q, level: Math.round(teamLevel(sport, q.squad!, q.tactics!.formation)) }); };
    // Cambiar un nombre no toca la valoración del equipo: solo la mueven las habilidades.
    const player = (i: number, p: Player) => { const squad = t.squad!.map((q, j) => (j === i ? p : q)); if (p.sk === t.squad![i].sk) setT({ ...t, squad }); else set({ squad }); };
    /** Lleva el equipo a una valoración, tantas veces como haga falta: a los que están en el tope no se les puede sumar más. */
    const reach = (v: number) => { let squad = t.squad!; const at = () => teamLevel(sport, squad, t.tactics!.formation); for (let n = 0; n < 8 && Math.abs(v - at()) >= 0.5; n++) { const by = Math.round(v - at()) || Math.sign(v - at()); squad = squad.map((q) => shift(q, by)); } setT({ ...t, squad, level: Math.abs(v - at()) < 1.5 ? v : Math.round(at()) }); };
    const remake = (gender: Gender) => { const f = t.tactics!.formation; set({ gender, clasico: undefined, squad: t.group === 'propio' ? genericSquad(sport, `${t.id}:${gender}:${f}`, t.level, gender, f, t.land) : makeSquad(sport, `${t.id}:${gender}:${f}`, t.level, gender, f, 0, origin(t)) }); };
    /** Otros 30, inventados, con nombres de ese lugar. */
    const region = (zona: string, land = t.land ?? 'ARG') => set({ zona, land, squad: plantelDe({ seed: `${t.id}:${Math.floor(Math.random() * 2 ** 31).toString(36)}`, zona, torneo: torneoCon(t.id, zona), ocupados: teams.filter((q) => q.id !== t.id).map((q) => q.id) }) });
    const draw = (land = t.land ?? 'ARG') => { setPlace(false); set({ land, zona: undefined, squad: genericSquad(sport, `${t.id}:${Math.floor(Math.random() * 2 ** 31).toString(36)}`, t.level, t.gender, t.tactics!.formation, land) }); };
    const S = STARTERS[sport], day = S + BENCH[sport], tap = (i: number) => { if (swap === null) { setOn(i); return; } if (swap !== i) { const squad = t.squad!.slice(); [squad[swap], squad[i]] = [squad[i], squad[swap]]; set({ squad }); } setSwap(null); };
    // Con otra formación juega la misma gente, cada uno donde más rinde.
    const redraw = (formation: string) => set({ tactics: { ...t.tactics!, formation }, squad: rearrange(sport, t.squad!, formation) }), mine = t.group === 'propio';
    const tag = (t.short || t.name.replace(/[^\p{L}]/gu, '').slice(0, 3)).toUpperCase(), used = leagues.find((l) => l.teams.includes(t.id))?.name ?? busy?.(t.id), saved = teams.some((x) => x.id === t.id);
    const bad = t.squad!.find((p) => !p.last.trim()), why = !t.name.trim() ? 'Falta el nombre' : tag.length < 2 ? 'Falta la sigla' : bad ? 'Falta un apellido' : null;
    const save = () => { const q = { ...t, name: t.name.trim(), short: tag }; onChange(saved ? teams.map((x) => (x.id === q.id ? q : x)) : [...teams, q]); close(); };
    // Las valoraciones de referencia: las reales, o las últimas guardadas en un equipo propio.
    const ref = real ?? was, own = (q: Player) => ref?.squad?.find((x) => x.id === q.id), back = (q: Player): Player => { const o = own(q); return o ? { ...q, sk: { ...o.sk }, pot: o.pot } : q; }, word = real ? 'real' : 'guardada';
    const same = !!ref && t.squad!.some(own), moved = !!ref && (same ? t.squad!.some((q) => { const o = own(q); return !!o && !alike(o, q); }) : ref.level !== t.level);
    const restore = () => (same ? setT({ ...t, squad: t.squad!.map(back), level: ref!.level }) : set({ squad: t.squad!.map((q) => shift(q, ref!.level - t.level)) }));
    const p = on === null ? null : t.squad![on];
    return <section className={k.hub}>
        <header className={k.hubBar}><button type="button" className={s.back} onClick={leave}>Volver</button><Shield name={t.name} kit={t.kit} size={40} /><h2>{t.name || 'Equipo nuevo'}<small>Valoración {t.level}</small></h2>
            <button type="button" className={`${s.go} ${k.save}`} disabled={!!why} onClick={save}>{why ?? 'Guardar'}</button></header>
        <Rail<Part> label="Partes del equipo" value={part} onChange={setPart} items={PARTS} />
        <div key={part} className={k.pane} data-fix={part === 'plantel' || part === 'estadio' || undefined}>
            {part === 'camiseta' && <div className={k.shirtBig}><ShirtTurn sport={sport} kit={ropa.shown} female={t.gender === 'f'} name={t.name || 'Club'} size={240} /><div>{ropa.pick}<Stepper label="Diseño" value={dibujo(ropa.shown)} onChange={(v) => ropa.put(conDibujo(ropa.shown, v as Pattern))} options={PATTERNS} /><KitColors kit={ropa.shown} onChange={ropa.put} />{ropa.extra}</div></div>}
            {part === 'escudo' && <BadgeEditor name={t.name} kit={t.short ? { ...t.kit, ...(t.kit.badge ? { badge: { ...t.kit.badge, text: tag } } : {}) } : t.kit} onChange={(kit) => setT({ ...t, kit })} />}
            {part === 'plantel' && <TeamBoard sport={sport} formation={t.tactics!.formation} squad={t.squad!} kit={t.kit} female={t.gender === 'f'} sel={swap ?? -1} day={t.squad!.length > day ? day : undefined} onTap={tap} onClear={() => setSwap(null)}><p>{swap === null ? 'Tocá a un jugador para cambiarlo.' : `Elegí por quién cambiás a ${nameOf(t.squad![swap])}.`}</p></TeamBoard>}
            {part === 'estadio' && <Estadio sport={sport} name={t.name || 'Club'} kit={t.kit} level={rawFor(sport, t)} ground={t.ground} onChange={(ground) => setT({ ...t, ground })} />}
            {part === 'datos' && <div className={k.data}>
                <label>Nombre<input value={t.name} maxLength={28} onChange={(e) => setT({ ...t, name: e.target.value })} /></label>
                <label>Sigla, para el marcador<input value={t.short} maxLength={4} placeholder={tag || 'ABC'} onChange={(e) => setT({ ...t, short: e.target.value.replace(/[^\p{L}\d]/gu, '') })} /></label>
                {!used && !start && <Stepper label="Rama (rearma el plantel)" value={t.gender} onChange={(g) => remake(g as Gender)} options={[{ id: 'f', label: 'Femenino' }, { id: 'm', label: 'Masculino' }]} />}
                {mine && t.zona ? <div className={k.revert}><LugarBtn label="Región (rearma el plantel)" land={t.land ?? 'ARG'} zona={t.zona} lands={TOURS[0].lands} onOpen={() => setLugar(true)} /><div className={s.actions}><button type="button" className={s.alt} onClick={() => region(t.zona!)}>Sortear otro plantel</button></div></div> : mine && <div className={k.revert}><p className={s.note}>Los {t.squad!.length} jugadores son inventados, con nombres de: {landName(sport, t.land ?? 'ARG')}.</p><div className={s.actions}><button type="button" className={s.alt} onClick={() => setPlace(true)}>Cambiar el lugar</button><button type="button" className={s.alt} onClick={() => draw()}>Sortear otros {FULL}</button></div></div>}
                {mine && <ClasicoBtn club={elegido(sport, t)} onOpen={() => setVs(true)} />}
                {FORMATIONS[sport].length > 1 && <Stepper label="Formación" value={t.tactics!.formation} onChange={redraw} options={FORMATIONS[sport]} />}
                <Dial label={`Valoración: ${t.level}`} min={15} max={95} step={1} value={t.level} lo="Barrio" hi="Clase mundial" onChange={reach} />
                {ref && <div className={k.revert}><p className={s.note}>{real ? 'Valoración real' : 'Última guardada'}: {ref.level}.</p><button type="button" className={s.alt} disabled={!moved} onClick={restore}>{moved ? `Volver a la valoración ${word}` : `Es la valoración ${word}`}</button></div>}
                {saved && !(start && mine) && (used ? <p className={s.note}>No se puede borrar: juega en {used}.</p> : <button type="button" className={s.alt} onClick={() => setAsk('borrar')}>{start ? 'Deshacer todos los cambios' : 'Borrar el equipo'}</button>)}
            </div>}
        </div>
        {p && <Sheet wide title={`${on! < S ? 'Titular' : on! < day ? 'Suplente' : 'Reserva'} · ${POS_LABEL[p.pos]}`} onClose={() => setOn(null)}><div className={k.data}>
            <label>Inicial<input value={leido(p)[0]} maxLength={1} onChange={(e) => player(on!, { ...p, first: e.target.value, last: leido(p)[1], ini: 1 })} /></label><label>Apellido<input value={leido(p)[1]} maxLength={18} onChange={(e) => player(on!, { ...p, first: leido(p)[0], last: e.target.value, ini: 1 })} /></label>
            <div className={k.level}><button type="button" className={s.alt} aria-label="Bajar la valoración" onClick={() => player(on!, shift(p, -1))}>−</button><b aria-live="polite">{ovr(p)}<small>valoración</small></b><button type="button" className={s.alt} aria-label="Subir la valoración" onClick={() => player(on!, shift(p, 1))}>+</button></div>
            <ul className={k.six}>{SKILL_KEYS.map((q) => <li key={q}><span>{skillLabel(sport, p.pos, q)}</span><button type="button" aria-label={`Bajar ${skillLabel(sport, p.pos, q)}`} disabled={p.sk[q] <= LOW} onClick={() => player(on!, skill(p, q, p.sk[q] - 1))}>−</button><b aria-live="polite">{p.sk[q]}</b><button type="button" aria-label={`Subir ${skillLabel(sport, p.pos, q)}`} disabled={p.sk[q] >= 99} onClick={() => player(on!, skill(p, q, p.sk[q] + 1))}>+</button></li>)}</ul>
            <EligePuestos p={p} onSet={(q) => player(on!, { ...p, ...q })} />
            {own(p) && !alike(own(p)!, p) && <button type="button" className={s.alt} onClick={() => player(on!, back(p))}>Volver a la {word}: {ovr(own(p)!)}</button>}
            <button type="button" className={s.alt} onClick={() => { setSwap(on); setOn(null); }}>Cambiar de lugar con otro</button>
            <button type="button" className={s.go} onClick={() => setOn(null)}>Listo</button></div></Sheet>}
        {lugar && <LugarSheet lands={TOURS[0].lands} casa={TOURS[0].casa} onPick={(l, z) => { region(z, l); setLugar(false); }} onClose={() => setLugar(false)} />}
        {place && <Sheet wide title="¿De dónde es el equipo?" onClose={() => setPlace(false)}><p className={s.note}>El lugar decide los nombres y apellidos. Se sortean {FULL} jugadores nuevos.</p><TeamPicker sport={sport} gender={t.gender} own={[]} only="sel" onPick={(c) => draw(countryOf(c.id, 'sel'))} /></Sheet>}
        {vs && <ClasicoSheet sport={sport} gender={t.gender} own={teams} self={t.id} value={elegido(sport, t)?.id} onPick={(clasico) => { setT({ ...t, clasico }); setVs(false); }} onClose={() => setVs(false)} />}
        {ask === 'salir' && <Confirm title="Hay cambios sin guardar" yes={why ?? 'Guardar'} off={!!why} no="Descartar los cambios" onYes={save} onNo={close} onClose={() => setAsk(null)} />}
        {ask === 'borrar' && <Confirm danger title={start ? 'Volver al original' : `Borrar a ${t.name}`} text="No se puede deshacer." yes={start ? 'Deshacer todos los cambios' : 'Borrar para siempre'} onYes={() => { onChange(teams.filter((x) => x.id !== t.id)); close(); }} onClose={() => setAsk(null)} />}
    </section>;
}
