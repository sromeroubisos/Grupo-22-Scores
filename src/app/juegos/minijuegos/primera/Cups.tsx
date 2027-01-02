/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { emblemOf } from '@/features/primera/data/emblems';
import type { Kit } from '@/features/primera/data/model';
import { CONTI_DAYS, contiBracket, contiGames, contiTables, inConti } from '@/features/primera/season/continental';
import { LAND_NAME } from '@/features/primera/season/cupos';
import { EURO_LAND, euroSide } from '@/features/primera/season/eurocopas';
import { LIGA_MUNDIAL, REPECHAJE } from '@/features/primera/season/mundial';
import { torneoVer, canEdit, paisCopas, subeDe, ascRound, firstSube, porMundial, canPath, clubOf, isReg, commonWith, contiName, contiStage, copaFor, cupName, cuposOf, cupRound, cupStages, grupoDias, euroOf, homeName, divisionName, extraBracket, extraDays, extraName, localRound, sharedNext, firstName, IN_GROUPS, ME, rounds, shieldOf, standings, titleBracket, titleCut, mixOf, upByKo, whoEnters, WORLD_CUP, type Career, sharedName } from '@/features/primera/season/club';
import { marcha, type Stage } from '@/features/primera/season/bracket';
import { caida } from '@/features/primera/season/llave';
import { groupTables, type Comun, TURNOS } from '@/features/primera/season/comun';
import { SHIELD } from '@/features/primera/season/escudo';
import { nationalOf, qualified } from '@/features/primera/season/nacional';
import { table, type Result, type Row } from '@/features/primera/season/league';
import { titlePrizes } from '@/features/primera/season/zones';
import { cuadro } from './Around';
import { CualTorneo, type Cual } from './Medida';
import Bracket from './Bracket';
import CuposTable, { CuposHelp, EuroHelp, EuroTable } from './Cupos';
import { EmblemMark } from './emblem';
import { GroupCards } from './Torneos';
import { NationalCard, nationalState } from './Nacional';
import Campeones from './Campeones';
import { YearList } from './Years';
import { Sheet } from './menu';
import Nombre from './Nombre';
import { Crest, Table, TeamName } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

export interface CupState { id: string; title: string; /** Cómo viene tu club. */ state: string; /** Sigue en carrera. */ on: boolean; hint: string; next: { name: string; pairs: [string, string][] } | null; /** Las rondas jugadas del cuadro. */ ko: Result[][]; /** Los que esperan rival en la ronda siguiente. */ byes?: string[]; /** Cómo se llama la primera ronda, si no es por la cantidad. */ first?: string; /** Si empieza con grupos. */ cup?: Comun }
const word = (out: string | null, on: boolean, now: string, wait: boolean) => (out === 'Campeón' ? 'La ganaste' : out ? `Quedaste afuera: ${out.toLowerCase()}` : !on ? 'No la jugás' : wait ? 'Pasaste directo a la ronda siguiente' : `Seguís en carrera: ${now.toLowerCase()}`);
/** Cuántas fechas de la Copa Continental se jugaron. */
const contiDone = (c: Career) => c.cal.slice(0, c.day).filter((d) => d.k === 'conti').length;
/** Las copas del año, además de la liga: la continental, la de la división, la nacional y las de los campeones. */
export function cupsOf(c: Career): CupState[] {
    const out: CupState[] = [], q = c.conti, cut = titleCut(c), mine = c.cup.pairs.some((p) => p.includes(ME)), wait = !!c.cup.byes?.includes(ME), ko = c.cup.ko ?? (c.cup.results.length ? [c.cup.results] : []);
    if (q && inConti(q, ME)) { const n = contiDone(c), stage = contiStage(Math.min(n, CONTI_DAYS - 1)); out.push({ id: 'conti', title: contiName(c), state: word(q.out, true, stage, false), on: !q.out, hint: '', next: n < CONTI_DAYS ? { name: stage, pairs: contiGames(q, n) } : null, ko: [] }); }
    if (porMundial(c) && c.asc) { const l = c.asc; out.push({ id: 'sube', title: REPECHAJE, state: l.out === 'Campeón' ? 'La ganaste: ascendés' : word(l.out, true, ascRound(c), l.byes.includes(ME)), on: !l.out, hint: `Los campeones de cada región, a un solo partido. El que la gana sube a la ${LIGA_MUNDIAL}.`, next: l.pairs.length ? { name: ascRound(c), pairs: l.pairs } : null, ko: l.ko, byes: l.pairs.length ? l.byes : [], first: firstSube(c) }); }
    for (const k of TURNOS) { const l = c[k]; if (!l) continue;
        const next = sharedNext(c, k), groups = !!l.grp && !l.ko.length && !l.pairs.length, on = !l.out && (groups || [...l.byes, ...l.pairs.flat()].includes(ME)), ligas = commonWith(c, k), with_ = ligas.length > 4 ? `${ligas.length} divisiones` : ligas.join(', ');
        out.push({ id: k, title: sharedName(c, k), state: word(l.out, on, groups ? IN_GROUPS : localRound(c, k), l.byes.includes(ME)), on, hint: c.real ? (l.grp ? `En grupos y después a un partido, con clubes de: ${with_}.` : `A un partido, con los clubes de: ${with_}.`) : isReg(c, c.div) ? 'La juegan los clubes de tu grupo.' : 'La juegan los clubes de tu división.', next, ko: l.ko, byes: l.byes, first: l.byes.length ? 'Primera ronda' : firstName(l), ...(l.grp ? { cup: l } : {}) });
    }
    if (!c.real || cut > 0) out.push({ id: 'copa', title: c.real ? (upByKo(c) ? `${divisionName(c.div, c)}: por el ascenso` : `${divisionName(c.div, c)}: por el título`) : cupName(c), state: c.real && !c.cup.pairs.length && !ko.length ? 'Se juega al terminar la liga' : word(c.cup.out, mine || wait, cupRound(c), wait), on: !c.cup.out && (mine || wait), hint: c.real ? `${whoEnters(c)} ${subeDe(c) === 'espera' ? 'El que gana la final sube.' : 'El campeón es el que gana la final.'}` : `${c.cup.size} clubes de ${homeName(c)}, de todas las divisiones, a un solo partido.`, next: c.cup.pairs.length ? { name: cupRound(c), pairs: c.cup.pairs } : null, ko, byes: c.cup.byes });
    return out;
}
interface Teams { c: Career; name: (id: string) => string; kit: (id: string) => Kit; onTeam: (id: string) => void }
/** Los dieciséis en cuatro grupos y el cuadro que sigue, la juegue o no el club. */
function Continental({ c, name, kit, onTeam }: Teams) {
    const q = c.conti!, [open, setOpen] = useState<number | null>(null), n = contiDone(c), T = contiTables(q, c.sport), mine = inConti(q, ME), next = n < CONTI_DAYS ? contiGames(q, n).find((p) => p.includes(ME)) : undefined, title = (i: number) => `Grupo ${'ABCD'[i]}`;
    const groups = <div className={m.contiGroups}><GroupCards tables={T} title={title} pass={2} me={ME} name={name} kit={kit} onPick={setOpen} /></div>, tree = <Bracket stages={contiBracket(q)} me={ME} name={name} kit={kit} onTeam={onTeam} />;
    return <>
        <p className={s.note}>{mine ? '' : 'Entran los ocho primeros de Primera que no bajaron. '}Dieciséis clubes: ocho de {homeName(c)} y ocho de la región vecina. Pasan los dos primeros de cada grupo. El campeón juega el {WORLD_CUP} al año siguiente.</p>
        {next && !q.out && <p className={m.cupState}>Lo que viene: {name(next[0] === ME ? next[1] : next[0])}</p>}
        {q.ko.length || q.pairs.length ? <>{tree}{groups}</> : <>{groups}{tree}</>}
        {open !== null && <Sheet wide title={title(open)} onClose={() => setOpen(null)}><Table sport={c.sport} rows={T[open]} name={name} kit={kit} mine={[ME]} zone={(_: Row, i) => (i < 2 ? { kind: 'playoff', label: 'Pasan de ronda' } : null)} /></Sheet>}
    </>;
}
/** Los grupos de una copa entre ligas y, cuando terminan, el cuadro. */
function Grupos({ c, q, name, kit, onTeam }: Teams & { q: Comun }) {
    const [open, setOpen] = useState<number | null>(null), g = q.grp!, T = groupTables(c.sport, g), title = (i: number) => `Grupo ${'ABCDEFGH'[i]}`, size = g.of.length * g.pass, first = q.ko[0]?.flatMap((r) => [r.h, r.a]) ?? (q.pairs.length ? q.pairs.flat() : null);
    const groups = <div className={m.contiGroups}><GroupCards tables={T} title={title} pass={g.pass} me={ME} name={name} kit={kit} onPick={setOpen} /></div>, tree = <Bracket stages={cuadro(size, first, q.ko)} me={ME} name={name} kit={kit} onTeam={onTeam} />;
    return <>{first ? <>{tree}{groups}</> : <>{groups}{tree}</>}
        {open !== null && <Sheet wide title={title(open)} onClose={() => setOpen(null)}><Table sport={c.sport} rows={T[open]} name={name} kit={kit} mine={[ME]} zone={(_: Row, i) => (i < g.pass ? { kind: 'playoff', label: 'Pasan de ronda' } : null)} /></Sheet>}</>;
}
/** El cuadro de una copa. Con muchas rondas se ven tres por vez, desde la que se está jugando. */
function Llave({ stages, name, kit, onTeam }: Omit<Teams, 'c'> & { stages: Stage[] }) {
    const now = stages.findIndex((q) => q.games.some((g) => !g.r)), last = Math.max(0, stages.length - VISTAS), [from, setFrom] = useState(Math.min(last, now < 0 ? last : now));
    if (!stages.length) return null;
    return <div className={m.llave}>{last > 0 && <div role="group" aria-label="Rondas" className={m.rondas}>{stages.slice(0, last + 1).map((q, i) => <button key={q.name} type="button" className={s.alt} aria-pressed={i === from} onClick={() => setFrom(i)}>{i === last ? 'La definición' : q.name}</button>)}</div>}
        <Bracket stages={stages.slice(from, from + VISTAS)} me={ME} name={name} kit={kit} onTeam={onTeam} /></div>;
}
/** El cuadro por el título. Con Apertura y Clausura, el de cualquiera de los dos. */
function Titulo({ c, ...q }: Teams) {
    const [visto, setVisto] = useState<Cual | null>(null), cual = visto && visto !== 'Anual' ? visto : torneoVer(c);
    return <>{cual && <CualTorneo cual={cual} onChange={setVisto} />}<Llave key={cual ?? ''} stages={titleBracket(c, cual ?? undefined)?.stages ?? []} {...q} /></>;
}
const VISTAS = 3;
/** El torneo que se ganó con la temporada anterior: el grupo, si lo hay, y el cuadro. */
function Extra({ c, name, kit, onTeam }: Teams) {
    const q = c.champs!, [open, setOpen] = useState(false), done = extraDays(c), R = cupStages(q), pre = Number(!!q.previa), lost = caida(q), rows = q.grp ? table(c.sport, q.grp.ids, q.grp.results) : [];
    // La fase previa es un partido suelto, antes de los grupos; el resto, en el cuadro.
    const list = q.rivals.slice(0, pre).map((id, i) => ({ id, i }));
    return <>{(q.before ?? []).map((t) => <p key={t} className={m.cupState} data-on>{t}: campeón</p>)}{q.then && <p className={s.note}>Después jugás la {q.then}.</p>}
        {rows.length > 0 && <div className={m.contiGroups}><GroupCards tables={[rows]} title={() => 'Tu grupo'} pass={2} me={ME} name={name} kit={kit} onPick={() => setOpen(true)} /></div>}
        {(!q.grp || q.grp.results.length >= grupoDias(q) * 2) && <Llave stages={extraBracket(c)} name={name} kit={kit} onTeam={onTeam} />}
        {list.length > 0 && <ul className={s.results}>{list.map(({ id, i }) => <li key={i}><span>{R[i]}</span><b>{i === lost ? 'Perdido' : i < done ? 'Ganado' : 'vs'}</b><span><Crest id={id} name={name(id)} kit={kit(id)} size={22} /> <TeamName onClick={() => onTeam(id)}>{name(id)}</TeamName></span></li>)}</ul>}
        {open && <Sheet wide title="Tu grupo" onClose={() => setOpen(false)}><Table sport={c.sport} rows={rows} name={name} kit={kit} mine={[ME]} zone={(_: Row, i) => (i < 2 ? { kind: 'playoff', label: 'Pasan de ronda' } : null)} /></Sheet>}</>;
}
export const extraState = (c: Career) => { const q = c.champs!; return q.out === 'Campeón' ? 'La ganaste' : q.out ? `Quedaste afuera: ${q.out.toLowerCase()}` : `Seguís en carrera: ${(cupStages(q)[extraDays(c)] ?? 'por jugar').toLowerCase()}`; };
/** A qué copa por cupos se iría con el puesto de hoy. */
function today(c: Career): string {
    const pos = standings(c).findIndex((r) => r.id === ME) + 1, played = c.results.length > 0, to = copaFor(c, pos, false), cut = titleCut(c), won = pos <= cut && !mixOf(c) ? titlePrizes(cut, (p) => copaFor(c, p, p === 1)) : [];
    return won.length > 0 && played ? (won.length === 1 && !won[0].includes(':') ? `Con el puesto de hoy jugás los playoffs, y el año que viene, la ${won[0]}.` : `Con el puesto de hoy jugás los playoffs, y ahí se define el año que viene. ${won.join('. ')}.`) : to && played ? `Con el puesto de hoy, el año que viene jugás la ${to}.` : played ? 'Con el puesto de hoy no entrás el año que viene.' : cut > 0 ? 'El campeón de tu liga clasifica primero; después, el otro finalista, y el resto sale de la tabla.' : 'Los lugares del año que viene salen de la tabla de tu liga.';
}
/** Las copas, una por renglón, y al lado la que se eligió. */
export default function Cups({ c, abre = null, onTeam, onChange, onEdit }: { c: Career; /** La que se tocó en Torneos. */ abre?: string | null; onTeam: (id: string) => void; onChange: (c: Career) => void; /** Abre el editor del torneo, donde se elige qué copas hay. */ onEdit?: () => void }) {
    const name = (id: string) => clubOf(c, id).name, kit = (id: string): Kit => clubOf(c, id).kit, teams = { c, name, kit, onTeam }, q = c.conti, own = cupsOf(c), cupos = c.real?.path === 'pais' || c.real?.path === 'liga' ? undefined : cuposOf(c), euro = euroOf(c), land = (cupos && paisCopas(c)) ?? c.real?.land ?? '', league = c.real?.tiers.find((t) => t.id in EURO_LAND)?.id;
    const side = (id: string, won?: boolean) => <span data-win={won || undefined}><Crest id={id} name={name(id)} kit={kit(id)} size={22} /> <TeamName onClick={() => onTeam(id)}>{name(id)}</TeamName></span>, me = (h: string, a: string) => h === ME || a === ME || undefined;
    const rows = (k: CupState) => <><p className={s.note}>{k.hint}</p>{k.cup && k.next && !k.ko.length && k.next.pairs.some((p) => p.includes(ME)) && <p className={m.cupState}>Lo que viene: {name(k.next.pairs.find((p) => p.includes(ME))!.find((id) => id !== ME)!)}</p>}{!k.cup && (k.id === 'copa' && c.real ? <Titulo {...teams} /> : <Llave stages={marcha(k.ko, k.next?.pairs ?? [], k.byes ?? [], k.first)} name={name} kit={kit} onTeam={onTeam} />)}</>;
    const nat = useMemo(() => nationalOf(c), [c]), shield = shieldOf(c);
    /** Cuándo se vuelve a poner en juego: la próxima fecha en la que el dueño es local. */
    const duel = shield && !c.closed ? rounds(c).slice(c.cal.slice(0, c.day).filter((d) => d.k === 'liga').length).flat().find(([h]) => h === shield.now) : undefined;
    const list: { id: string; title: string; state: string; on?: boolean; plain?: boolean; body: () => ReactNode }[] = [
        ...own.map((k) => ({ id: k.id, title: k.title, state: k.state, on: k.on, body: () => (k.id === 'conti' ? <Continental {...teams} /> : <>{rows(k)}{k.cup && <Grupos {...teams} q={k.cup} />}</>) })),
        ...(porMundial(c) && !c.asc ? [{ id: 'sube', title: REPECHAJE, state: 'La juega el campeón', body: () => <p className={s.lead}>El campeón de tu Primera la juega al terminar la liga, contra los campeones de las otras regiones. El que la gana sube a la {LIGA_MUNDIAL}.</p> }] : []),
        ...(q && !inConti(q, ME) ? [{ id: 'conti', title: contiName(c), state: q.champion ? `Campeón: ${name(q.champion)}` : 'Se juega sin tu club', body: () => <Continental {...teams} /> }] : []),
        ...(c.champs ? [{ id: 'extra', title: extraName(c), state: extraState(c), on: !c.champs.out, body: () => <Extra key={extraName(c)} {...teams} /> }] : c.real ? [] : [{ id: 'extra', title: WORLD_CUP, state: 'No la jugás', body: () => <p className={s.lead}>{c.mun ? (q ? `Es contra los mejores de otros países. La juegan, al año siguiente, el que gana la ${contiName(c)} y los cuatro primeros de la ${LIGA_MUNDIAL}.` : `Es contra los mejores de otros países. La juegan, al año siguiente, el campeón de Primera y los cuatro primeros de la ${LIGA_MUNDIAL}.`) : q ? `Es contra los mejores de otros países. La juega, al año siguiente, el que gana la ${contiName(c)}.` : 'Es contra los mejores de otros países. La juega, al año siguiente, el campeón de Primera.'}</p> }]),
        ...(shield ? [{ id: 'shield', title: SHIELD, state: shield.now === ME ? 'Lo tenés vos' : `Lo tiene ${name(shield.now)}`, on: shield.now === ME, body: () => <><p className={s.note}>Pasa de mano en mano. El que lo tiene lo defiende cada vez que juega de local por la liga, y el que le gana ahí se lo lleva. Si empatan, no cambia de dueño.</p>
            {duel && <div><h3>El próximo desafío</h3><ul className={s.results}><li data-mine={me(...duel)}>{side(duel[0])}<b>vs</b>{side(duel[1])}</li></ul></div>}
            {shield.games.length > 0 && <div><h3>Los desafíos del año</h3><ul className={s.results}>{shield.games.slice().reverse().map(({ r }, i) => <li key={shield.games.length - i} data-mine={me(r.h, r.a)}>{side(r.h, r.hs >= r.as)}<b>{r.hs}-{r.as}</b>{side(r.a, r.as > r.hs)}</li>)}</ul></div>}</> }] : []),
        ...(nat ? [{ id: 'nacional', title: nat.circuit.name, state: nationalState(c, nat), on: c.closed ? qualified(c) : nat.inn.includes(ME), body: () => <NationalCard c={c} q={nat} onTeam={onTeam} /> }] : []),
        ...(cupos ? [{ id: 'america', title: 'Lugares en América', state: LAND_NAME[land] ? `${LAND_NAME[land]}: ${cupos.now.lib[land]} y ${cupos.now.sud[land]}` : 'De cada país', body: () => <><p className={s.note}>{today(c)}</p><CuposTable q={cupos} land={land} /><CuposHelp una={!!cupos.own} /></> }] : []),
        ...(euro ? [{ id: 'europa', title: 'Lugares en Europa', state: league ? `${EURO_LAND[league]}: ${euro.now.cl[league]}, ${euro.now.el[league]} y ${euro.now.co[league]}` : 'De cada liga', body: () => <><p className={s.note}>{today(c)}</p><EuroTable q={euro} league={league} /><EuroHelp /></> }] : []),
        ...(c.history.length || c.closed ? [{ id: 'campeones', title: 'Campeones', state: 'De todos los torneos', plain: true, body: () => <Campeones c={c} /> }] : []),
        ...(c.history.length ? [{ id: 'antes', title: 'Temporadas anteriores', state: 'Cómo te fue cada año', plain: true, body: () => <YearList c={c} /> }] : []),
    ];
    const [nombra, setNombra] = useState<string | null>(null), [asked, pick] = useState<string | null>(abre), /** En un teléfono se ve la lista o la copa, no las dos: el cuadro necesita el ancho. */ [lista, setLista] = useState(false), on = list.find((k) => k.id === asked) ?? list.find((k) => k.on) ?? list[0], toca = canPath(c) || canEdit(c);
    if (!on) return <div className={s.stack}><p className={s.lead}>En esta liga el campeón sale de la tabla y este año no clasificaste a otro torneo.</p>{toca && onEdit && <button type="button" className={s.alt} onClick={onEdit}>Crear o cambiar copas</button>}</div>;
    return <div className={m.cupBox} data-lista={lista || undefined}><div>
        <ul aria-label="Copas">{list.map((k) => <li key={k.id}><button type="button" aria-pressed={k === on} onClick={() => { pick(k.id); setLista(false); }}>{k.plain ? <i aria-hidden="true" /> : <EmblemMark emblem={emblemOf({ sport: c.sport, name: k.id === 'america' ? 'Libertadores' : k.id === 'europa' ? 'Liga de Campeones' : k.title })} size={38} />}<span><strong>{k.title}</strong><small data-on={k.on || undefined}>{k.state}</small></span></button></li>)}</ul>
        {toca && onEdit && <button type="button" className={s.alt} onClick={onEdit}>Crear o cambiar copas</button>}
    </div><div key={on.id} className={m.cupIn}><h3>{on.title}<button type="button" className={`${s.alt} ${m.aLista}`} onClick={() => setLista(true)}>Todas las copas</button>{toca && onEdit && <button type="button" className={`${s.alt} ${m.aLista}`} onClick={onEdit}>Crear o cambiar</button>}{on.id !== 'liga' && <button type="button" className={`${s.alt} ${m.aLista}`} onClick={() => setNombra(on.title)}>Cambiar nombre</button>}</h3>{nombra && <Nombre c={c} name={nombra} onChange={onChange} onClose={() => setNombra(null)} />}<p className={m.cupState} data-on={on.on || undefined}>{on.state}</p>{on.id === 'extra' && c.champs?.name && euroSide(c.champs.name) && c.champs.previa && <p className={s.note}>Tu liga entra por la fase previa. Si la perdés, seguís en la copa de abajo.</p>}{on.body()}</div></div>;
}
