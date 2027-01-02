/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { bajanDe } from '@/features/primera/season/real';
import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import { flagOf } from '@/features/primera/data/flags';
import type { Gender, Kit, MatchTeam, Sport } from '@/features/primera/data/model';
import { blankBracket, type Around } from '@/features/primera/season/around';
import { areasOf, leagueBracket } from '@/features/primera/season/custom';
import { bracketOf } from '@/features/primera/season/bracket';
import { jugado } from '@/features/primera/season/fotos';
import { lugares, parteDe, type Copa, type Lugar } from '@/features/primera/season/copas';
import { soloGrupo } from '@/features/primera/season/palmares';
import { roundName, table, winnerOf } from '@/features/primera/season/league';
import { deOtros, leagueZone, titleZone, type Places, type Zone } from '@/features/primera/season/zones';
import Bracket from './Bracket';
import { EmblemMark } from './emblem';
import ConfTable from './ConfTable';
import Fixture from './Fixture';
import { Icon, Sheet } from './menu';
import { CualTorneo, NOMBRE_CUAL, TABLAS, type Cual } from './Medida';
import Scorers from './Scorers';
import { GroupCards } from './Torneos';
import { Crest, Radio, rivalIn, Table, TeamName } from './ui';
import s from './game.module.css';
import m from './modes.module.css';
import p from './paises.module.css';

/** Terminó la liga y faltan los playoffs. */
export const inPlayoffs = (t: Around) => !t.knockout && t.cut > 1 && !t.champion && t.now === t.rounds.length;
export type View = 'tabla' | 'partidos' | 'goleo' | 'playoffs' | 'campeones';
/** Qué hay para ver adentro de un torneo. */
export const viewsOf = (t: Around): View[] => (t.siete ? todas(t).filter((v) => v !== 'goleo') : todas(t));
const todas = (t: Around): View[] => [...(t.knockout ? ['partidos' as const, 'goleo' as const] : ['tabla' as const, ...(t.cut > 1 ? ['playoffs' as const] : []), 'partidos' as const, 'goleo' as const]), ...(soloGrupo(t) ? [] : ['campeones' as const])];
export const VIEW_NAME: Record<View, string> = { tabla: 'Tabla', playoffs: 'Playoffs', partidos: 'Partidos', goleo: 'Estadísticas', campeones: 'Campeones' };
interface Teams { name: (id: string) => string; kit: (id: string) => Kit; onTeam: (id: string, pid?: string) => void }

/** La parte que se estaba mirando: al volver de un torneo se sigue ahí. */
let mirando = '';
const state = (t: Copa, name: (id: string) => string) => (t.espera ? 'Empieza cuando terminan las ligas' : t.champion ? t.sub && !t.cut && !t.knockout ? <>Ganó el grupo: <b>{name(t.champion)}</b></> : <>Campeón: <b>{name(t.champion)}</b></> : inPlayoffs(t) ? (t.sube === 'espera' ? `Siguen ${t.cut - t.ko.flat().length} por el ascenso` : `Siguen ${t.cut - t.ko.flat().length} por el título`) : t.knockout ? (t.ko.length ? `Quedan ${t.ids.length - t.ko.flat().length}` : 'Todavía no empezó') : !t.now ? 'Todavía no empezó' : t.tables ? 'Fase de grupos' : <>Primero: <b>{name(t.rows[0].id)}</b>, {t.rows[0].pts} pts</>);
/** Todos los torneos del año, en cartas: los tuyos, los mundiales, los internacionales y después país por país. `own`: lo que juega tu club, que se ve en su lugar. */
export function AroundList({ sport, gender, season, list, own, at, crest, name, otra, onAt, onPick }: { /** La otra rama: se entra por una carta. */ otra?: { name: string; detail: string; onOpen: () => void }; sport: Sport; gender: Gender; season: number; list: Copa[]; own: { id: string; name: string; detail: string; /** Dónde más se la busca, además de tu pirámide. */ en?: string | null; onOpen: () => void }[]; /** La carta abierta. */ at: string | null; crest: { id: string; name: string; kit: Kit }; name: (id: string) => string; onAt: (id: string | null) => void; onPick: (id: string) => void }) {
    const ajena = !own.length, all = useMemo(() => lugares(sport, gender, season, list).filter((q) => !ajena || q.kind !== 'tuya'), [sport, gender, season, list, ajena]), here = all.find((q) => q.id === at), [parte, setParte] = useState(mirando), back = useRef<HTMLButtonElement>(null), was = useRef(at);
    useLayoutEffect(() => { if (at && was.current !== at) back.current?.focus({ preventScroll: true }); was.current = at; }, [at]);
    // eslint-disable-next-line @next/next/no-img-element -- SVG local estático
    const flag = (q: Lugar, h: number) => <img src={flagOf(q.code!) ?? ''} alt="" width={Math.round(h * 1.5)} height={h} style={{ height: h }} loading="lazy" decoding="async" className={s.flag} />;
    const mark = (t: Copa, size: number) => <EmblemMark emblem={emblemOf({ sport, name: t.name.replace(' · ', ' '), zone: t.zone || undefined, tier: Math.max(0, t.tier) })} size={size} />;
    const art = (q: Lugar, h: number) => (q.kind === 'tuya' ? <Crest {...crest} size={h} /> : q.kind === 'propios' ? <Icon name="ranking" size={h} /> : q.kind === 'mundo' ? <Icon name="mundo" size={h} /> : q.kind === 'mundial' ? <EmblemMark emblem={emblemOf({ sport, name: q.name })} size={h + 6} /> : flag(q, h));
    const suyas = (id: string) => own.filter((q) => q.en === id);
    if (here) {
        const row = (t: Copa) => <li key={t.id}><button type="button" onClick={() => onPick(t.id)}>{mark(t, 44)}<span><strong>{t.name}</strong><small>{state(t, name)}</small></span><em>{t.espera ? 'Después' : t.champion ? 'Terminó' : t.knockout ? 'Mata-mata' : inPlayoffs(t) ? 'Playoffs' : t.etapas ? `Etapa ${t.now} de ${t.etapas.length}` : `Fecha ${t.now} de ${t.rounds.length}`}</em></button></li>;
        // Con muchos torneos, una parte por vez en lugar de una lista larga.
        // La que juega tu club va primera en su parte, y se entra por ahí.
        const mias = suyas(here.id), donde = parteDe(here.id), copas = mias.some((q) => q.id !== 'liga'), ps = copas && !here.parts.some((q) => q.title === donde) ? [...here.parts, { title: donde, l: [] }] : here.parts, solo = here.kind !== 'tuya' && ps.length > 1 && ps.reduce((v, q) => v + q.l.length, 0) > 6 ? ps.find((q) => q.title === parte) ?? (copas ? ps.find((q) => q.title === donde) : undefined) ?? ps[0] : null;
        const propia = (title: string) => mias.filter((q) => title === (q.id === 'liga' ? ps[0]?.title : donde)).map((q) => <li key={q.id}><button type="button" onClick={q.onOpen}><EmblemMark emblem={emblemOf({ sport, name: q.name })} size={44} /><span><strong>{q.name}</strong><small>{q.detail}</small></span><em>La jugás</em></button></li>);
        if (solo) return <>
            <div className={p.head}><button ref={back} type="button" className={s.back} onClick={() => onAt(null)}>Volver</button>
                <div className={p.partes} role="group" aria-label={here.name}>{ps.map((q) => <button key={q.title} type="button" aria-pressed={q === solo} onClick={() => { mirando = q.title; setParte(q.title); }}>{q.title || 'Ligas'}</button>)}</div></div>
            <ul className={`${m.tours} ${p.juntos}`}>{propia(solo.title)}{solo.l.map(row)}</ul>
        </>;
        return <>
            <div className={p.head}><button ref={back} type="button" className={s.back} onClick={() => onAt(null)}>Volver</button><h4>{art(here, 28)}<span>{here.name}</span></h4></div>
            {here.kind === 'tuya' && <div><h3>Los que jugás</h3><ul className={m.tours}>{own.map((q) => <li key={q.id}><button type="button" onClick={q.onOpen}><Crest {...crest} size={40} /><span><strong>{q.name}</strong><small>{q.detail}</small></span><em>Ver</em></button></li>)}</ul></div>}
            {ps.map(({ title, l }) => <div key={title}>{title && <h3>{title}</h3>}<ul className={m.tours}>{propia(title)}{l.map(row)}</ul></div>)}
        </>;
    }
    return <div className={p.box} style={{ height: 'auto' }}><ul className={p.tiles} data-torneos="" aria-label="Torneos" style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid' }}>{[...all.slice(0, 1), ...(otra ? [null] : []), ...all.slice(1)].map((q) => { if (!q) return <li key="otra"><button type="button" onClick={otra!.onOpen}><span className={p.art}><Icon name="mundo" size={44} /></span><strong>{otra!.name}</strong><small>{otra!.detail}</small></button></li>; const l = q.parts.flatMap((x) => x.l), n = l.length + (q.kind === 'tuya' ? own.length : suyas(q.id).length); return <li key={q.id}><button type="button" disabled={!!q.off} onClick={() => (q.kind === 'mundial' && n === 1 ? onPick(l[0].id) : onAt(q.id))}><span className={p.art}>{art(q, 44)}</span><strong>{q.name}</strong><small>{q.off ?? (q.kind === 'mundial' ? state(l[0], name) : n === 1 ? l[0]?.name ?? '1 torneo' : `${n} torneos`)}</small></button></li>; })}</ul></div>;
}

const ROUND = (n: number) => (n === 1 ? 'Final' : n === 2 ? 'Semifinales' : n === 4 ? 'Cuartos de final' : roundName(n * 2));
/** Los partidos del Apertura o los del Clausura, cada uno con sus playoffs. */
const deFase = (t: Copa, q: 'Apertura' | 'Clausura') => (q === 'Apertura' ? [...t.results.slice(0, t.corte), ...(t.ape?.ko ?? t.ko).flat()] : [...t.results.slice(t.corte), ...(t.ape ? t.ko.flat() : [])]);
/** Un torneo por dentro. */
export function AroundView({ places, sport, t, part, name, kit, onTeam, female, seed, squad, mine = [], ajusta }: Teams & { /** Lo que marca cada puesto con los cambios guardados para el año que viene. */ ajusta?: (id: string, base: Zone | null) => Zone | null; /** El club propio, para marcarlo. */ mine?: string[]; /** Con qué se reparten las copas del año que viene. */ places?: Places; sport: Sport; t: Copa; part: View; female: boolean; seed: number; squad: (id: string) => MatchTeam }) {
    const [open, setOpen] = useState<number | null>(null), [visto, setVisto] = useState<Cual | null>(null), [fase, setFase] = useState<Cual>('Anual'), games = useMemo(() => [...t.results, ...(t.ape?.ko.flat() ?? []), ...t.ko.flat()], [t]);
    const b = t.propios && bajanDe(t.rows.map((q) => q.id), t.propios.ids, t.propios.n, t.propios.m), baja = b && new Set([...b.propios, ...b.otros]);
    const grupo = (i: number) => (t.mia ? areasOf(t.mia)[i]?.name : undefined) ?? `Grupo ${'ABCDEFGH'[i]}`;
    if (part === 'goleo') return <Scorers key={fase} sport={sport} female={female} results={fase === 'Anual' ? games : deFase(t, fase)} squad={squad} seed={seed} name={name} kit={kit} mine={mine} onPlayer={onTeam}>{t.corte !== undefined && <Radio label="Torneo" value={fase} onChange={(q) => setFase(q as Cual)} options={(['Anual', 'Apertura', 'Clausura'] as const).map((id) => ({ id, label: NOMBRE_CUAL[id] }))} />}</Scorers>;
    if (part === 'tabla' && t.tables) return <>{t.hint && <p className={s.note}>{t.hint}</p>}<div className={m.contiGroups}><GroupCards tables={t.tables} title={grupo} pass={t.pass ?? 0} me="" name={name} kit={kit} onPick={setOpen} /></div>
        {open !== null && <Sheet wide title={grupo(open)} onClose={() => setOpen(null)}><Table sport={sport} rows={t.tables[open]} name={name} kit={kit} mine={[]} onTeam={(id) => { setOpen(null); onTeam(id); }} zone={(_, i) => (i < (t.pass ?? 0) ? { kind: 'playoff', label: 'Pasan de ronda' } : null)} /></Sheet>}</>;
    // Hasta que se juega la primera fecha del Clausura, lo que se ve es cómo terminó el Apertura.
    const hoy: Cual = t.ape && t.torneo?.some((r) => r.pj) ? 'Clausura' : 'Apertura', cual = visto ?? hoy, deTorneo = cual === 'Apertura' ? t.ape?.rows ?? t.torneo : t.ape ? t.torneo : table(sport, t.ids, []);
    if (part === 'tabla' && t.torneo && deTorneo && cual !== 'Anual') return <div className={TABLAS} data-tablas><CualTorneo tabla cual={cual} onChange={setVisto} /><ConfTable conf={t.conf} sport={sport} rows={deTorneo} name={name} kit={kit} mine={mine} onTeam={onTeam} next={(cual === 'Clausura') === !!t.ape ? (id) => rivalIn(t.rounds[t.now], id) : undefined} zone={(_, i) => titleZone(t.cut, i)} /></div>;
    if (part === 'tabla' && !t.knockout) return <div className={TABLAS} data-tablas>{t.torneo && <CualTorneo tabla cual={cual} onChange={setVisto} />}<ConfTable conf={t.conf} sport={sport} rows={t.rows} name={name} kit={kit} mine={mine} onTeam={onTeam} next={(id) => rivalIn(t.rounds[t.now], id)} zone={(r, i) => t.zones ? t.zones[i] ?? null : (ajusta ?? ((_: string, z: Zone | null) => z))(r.id, baja?.has(r.id) ? { kind: 'baja', label: 'Descenso' } : leagueZone({ sport, league: t.id, n: t.rows.length, cut: t.mix ? t.cut / 2 : t.torneo ? 0 : t.cut, ...(t.mix ? { mix: true } : {}), up: t.up, down: baja ? 0 : t.down, to: t.to, ...(t.po ? { po: t.po } : {}), ...(t.sube ? { sube: t.sube } : {}), ...deOtros(places ?? {}, t.id) }, i))} /></div>;
    if (part === 'playoffs') {
        const on = t.now === t.rounds.length, first = t.ko[0]?.flatMap((r) => [r.h, r.a]);
        if (t.torneo) { const fase = cual === 'Anual' ? hoy : cual, ya = fase === 'Apertura' && t.ape, espera = fase === 'Clausura' && !t.ape, medio = Math.ceil(t.rounds.length / 2);
            return <div className={TABLAS}><CualTorneo cual={fase} onChange={setVisto} />{!ya && !t.ko.length && <p className={m.bracketNote}>{!espera && t.torneo.some((r) => r.pj) ? 'Si la liga terminara hoy, se cruzarían así.' : 'El cuadro se arma con la tabla.'}</p>}<Bracket key={fase} stages={ya ? jugado(t.ape!.ko) : !espera && t.seeds?.length && t.torneo.some((r) => r.pj) ? bracketOf(t.seeds, t.ko) : blankBracket(t.cut, t.conf, t.form)} last={fase === 'Apertura' ? medio : t.rounds.length} name={name} kit={kit} onTeam={onTeam} /></div>; }
        return <>{!on && !t.ko.length && <p className={m.bracketNote}>{t.tables ? 'El cuadro se arma cuando terminan los grupos.' : t.now ? 'Si la liga terminara hoy, se cruzarían así.' : 'El cuadro se arma con la tabla.'}</p>}<Bracket stages={t.mia ? leagueBracket(t.mia) : t.tables ? cuadro(t.cut, first ?? null, t.ko) : t.seeds?.length ? bracketOf(t.seeds, t.ko) : t.now && !t.mix ? bracketOf(t.rows.slice(Number(t.sube === 'espera'), t.cut + Number(t.sube === 'espera')).map((r) => r.id), t.ko) : blankBracket(t.cut, t.conf, t.form, Number(t.sube === 'espera'))} last={t.rounds.length} name={name} kit={kit} onTeam={onTeam} /></>;
    }
    const side = (id: string, won: boolean) => <span data-win={won || undefined}><Crest id={id} name={name(id)} kit={kit(id)} size={22} /> <TeamName onClick={() => onTeam(id)}>{name(id)}</TeamName></span>;
    return <div className={s.cols} data-one={!t.knockout || !t.ko.length || undefined}>
        {t.knockout && t.ko.length > 0 && <div className={s.stack}>{t.ko.slice().reverse().map((day, i) => <div key={i}><h3>{t.ids.length > 8 && i === t.ko.length - 1 ? 'Primera ronda' : ROUND(day.length)}</h3><ul className={s.results}>{day.map((r) => <li key={r.h}>{side(r.h, winnerOf(r) === r.h)}<b>{r.hs}-{r.as}</b>{side(r.a, winnerOf(r) === r.a)}</li>)}</ul></div>)}</div>}
        {t.knockout ? !t.ko.length && <p className={s.lead}>Todavía no empezó. La juegan {t.ids.length} clubes.</p> : <Fixture key={t.now} etapas={(t as Copa).etapas} rounds={t.rounds} results={t.results} now={Math.max(0, t.now - 1)} mine={mine[0]} name={name} kit={kit} onTeam={onTeam} />}
    </div>;
}
/** El cuadro de una copa con grupos: lo jugado y, en blanco, lo que falta. */
export function cuadro(size: number, first: string[] | null, ko: Around['ko']) {
    const out = []; let left: (string | null)[] = first ?? Array.from({ length: size }, () => null);
    for (let n = size / 2, k = 0; n >= 1; n /= 2, k++) {
        const day = ko[k], pairs = Array.from({ length: n }, (_, i) => [left[i * 2], left[i * 2 + 1]] as const);
        out.push({ name: ROUND(n), day: k + 1, games: pairs.map(([h, a], i) => ({ h, a, from: ['Por definir', 'Por definir'] as [string, string], r: day?.[i] ?? null })) });
        left = pairs.map((_, i) => (day?.[i] ? winnerOf(day[i]) : null));
    }
    return out;
}
