'use client';

/* Mi Club entre partidos: el plantel, el mercado y las instalaciones. */
import { useState } from 'react';
import {
    autoLineup, build, buildBlock, buildCost, BUILD_MAX, BUILDINGS, clubLevel, improve, improveBlock, improveCost, memberOvr, ovrAt, priceOf, saleOf, sell, sellBlock, sign, signBlock, SLOT_POS, SQUAD_MAX, swap,
    type Club, type Member,
} from './club';
import { Face, posName } from './piezas';
import { growthCap, type RunState } from './season';
import type { Skills } from './teams';
import styles from './hockey.module.css';

type Change = (fn: (c: Club) => Club) => void;
interface Props {
    run: RunState;
    club: Club;
    onClub: Change;
}

const SKILLS: [keyof Skills, string][] = [['spd', 'Velocidad'], ['drb', 'Bocha'], ['sht', 'Remate'], ['tkl', 'Marca']];

function SkillBars({ m }: { m: Member }) {
    return (
        <dl className={styles.skills}>
            {SKILLS.map(([k, label]) => (
                <div key={k}><dt>{k === 'tkl' && m.pos === 0 ? 'Reflejos' : label}</dt><dd><i style={{ width: `${m.sk[k] * 10}%` }} aria-hidden="true" /><b>{Math.round(m.sk[k] * 10)}</b></dd></div>
            ))}
        </dl>
    );
}

/** Un botón que, apagado, dice por qué. */
function Act({ label, block, onClick, main }: { label: string; block: string | null; onClick: () => void; main?: boolean }) {
    return (
        <>
            <button type="button" className={main ? styles.primary : styles.ghost} disabled={!!block} onClick={onClick}>{label}</button>
            {block && <p className={styles.note}>{block}</p>}
        </>
    );
}

export function ClubSquad({ run, club, onClub }: Props) {
    const fem = run.gender === 'damas';
    const [pick, setPick] = useState(club.lineup[5]);
    const [moving, setMoving] = useState(false);
    const [sure, setSure] = useState(false);
    const m = club.squad.find((x) => x.id === pick) ?? club.squad[0];
    const bench = club.squad.filter((x) => !club.lineup.includes(x.id)).sort((a, b) => a.pos - b.pos || memberOvr(b) - memberOvr(a));
    const starts = club.lineup.includes(m.id);
    const cap = growthCap(run);
    const choose = (id: number) => {
        setSure(false);
        if (moving && id !== m.id) {
            onClub((c) => swap(c, m.id, id));
            setMoving(false);
        } else setPick(id);
    };
    const card = (x: Member, slot: number | null) => (
        <button key={x.id} type="button" aria-pressed={x.id === m.id} disabled={moving && !starts && slot === null && x.id !== m.id} onClick={() => choose(x.id)}>
            <Face name={x.name} id={x.id} gender={run.gender} kit={club.kit} keeper={x.pos === 0} />
            <span className={styles.teamText}><span>{x.name}</span><small>{posName(slot === null ? x.pos : SLOT_POS[slot], fem)}{slot !== null && SLOT_POS[slot] !== x.pos ? ' · Fuera de puesto' : ''} · {x.age} años</small></span>
            <b aria-label={`Valoración ${slot === null ? memberOvr(x) : ovrAt(x, slot)}`}>{slot === null ? memberOvr(x) : ovrAt(x, slot)}</b>
        </button>
    );
    return (
        <div className={styles.split}>
            <div className={styles.lists}>
                <h3>Titulares · Nivel {Math.round(clubLevel(club))}</h3>
                <div className={styles.teams}>{club.lineup.map((id, i) => card(club.squad.find((x) => x.id === id) as Member, i))}</div>
                <h3>Suplentes</h3>
                <div className={styles.teams}>{bench.map((x) => card(x, null))}</div>
            </div>
            <section className={styles.detail} aria-label={m.name}>
                <h3>{m.name} <b>{memberOvr(m)}</b></h3>
                <small>{posName(m.pos, fem)} · {m.age} años · Vale {priceOf(m)}</small>
                <SkillBars m={m} />
                {moving ? (
                    <>
                        <p className={styles.note} role="status">{starts ? 'Tocá con quién cambia de lugar.' : 'Tocá a quién reemplaza.'}</p>
                        <button type="button" className={styles.ghost} onClick={() => setMoving(false)}>Cancelar</button>
                    </>
                ) : sure ? (
                    <>
                        <p className={styles.note} role="status">Se va del club y cobrás {saleOf(m)} créditos.</p>
                        <button type="button" className={styles.danger} onClick={() => { setSure(false); onClub((c) => sell(c, m.id)); }}>Vender</button>
                        <button type="button" className={styles.ghost} autoFocus onClick={() => setSure(false)}>No</button>
                    </>
                ) : (
                    <>
                        <Act main label={`Mejorar · ${improveCost(club, m)}`} block={improveBlock(club, m, cap)} onClick={() => onClub((c) => improve(c, m.id, cap))} />
                        <div className={styles.pair}>
                            <button type="button" className={styles.ghost} onClick={() => setMoving(true)}>Cambiar</button>
                            <button type="button" className={styles.ghost} disabled={!!sellBlock(club, m)} onClick={() => setSure(true)}>Vender</button>
                        </div>
                        {sellBlock(club, m) && <p className={styles.note}>No se puede vender. {sellBlock(club, m)}</p>}
                        <button type="button" className={styles.linkBtn} onClick={() => onClub(autoLineup)}>Armar el mejor equipo</button>
                    </>
                )}
            </section>
        </div>
    );
}

export function ClubMarket({ run, club, onClub }: Props) {
    const fem = run.gender === 'damas';
    const [pick, setPick] = useState<number | null>(null);
    const m = club.market.find((x) => x.id === pick) ?? club.market[0];
    if (!m) return <p className={styles.note}>No queda nadie para fichar. El mercado se renueva a mitad de la liga y al empezar cada temporada.</p>;
    const mine = club.squad.filter((x) => x.pos === m.pos).map(memberOvr);
    return (
        <div className={styles.split}>
            <div className={styles.lists}>
                <h3>Para fichar · Plantel {club.squad.length} de {SQUAD_MAX}</h3>
                <div className={styles.teams}>
                    {club.market.map((x) => (
                        <button key={x.id} type="button" aria-pressed={x === m} onClick={() => setPick(x.id)}>
                            <Face name={x.name} id={x.id} gender={run.gender} kit={club.kit} keeper={x.pos === 0} />
                            <span className={styles.teamText}><span>{x.name}</span><small>{posName(x.pos, fem)} · {priceOf(x)} créditos</small></span>
                            <b aria-label={`Valoración ${memberOvr(x)}`}>{memberOvr(x)}</b>
                        </button>
                    ))}
                </div>
                <p className={styles.note}>Se renueva a mitad de la liga y al empezar cada temporada.</p>
            </div>
            <section className={styles.detail} aria-label={m.name}>
                <h3>{m.name} <b>{memberOvr(m)}</b></h3>
                <small>{posName(m.pos, fem)} · {m.age} años{mine.length ? ` · En tu plantel, lo mejor en ese puesto es ${Math.max(...mine)}` : ''}</small>
                <SkillBars m={m} />
                <Act main label={`Fichar · ${priceOf(m)}`} block={signBlock(club, m)} onClick={() => onClub((c) => sign(c, m.id))} />
                <p className={styles.note}>Llega al banco. Desde Plantel le das un lugar entre los titulares.</p>
            </section>
        </div>
    );
}

export function ClubHouse({ club, onClub }: { club: Club; onClub: Change }) {
    return (
        <>
            <ul className={styles.houses}>
                {BUILDINGS.map((b) => {
                    const lvl = club.built[b.id];
                    const cost = buildCost(club, b.id);
                    return (
                        <li key={b.id}>
                            <h3>{b.name} <b>{lvl} de {BUILD_MAX}</b></h3>
                            <div className={styles.pips} aria-hidden="true">{Array.from({ length: BUILD_MAX }, (_, i) => <i key={i} data-on={i < lvl ? '1' : undefined} />)}</div>
                            <p className={styles.note}>{b.hint(lvl)}</p>
                            <Act label={cost === null ? 'Al máximo' : `Ampliar · ${cost}`} block={buildBlock(club, b.id)} onClick={() => onClub((c) => build(c, b.id))} />
                        </li>
                    );
                })}
            </ul>
            <p className={styles.note}>Sponsor de la temporada: {club.sponsor.name}, {club.sponsor.pay} {club.sponsor.pay === 1 ? 'crédito' : 'créditos'} por partido. Los créditos se ganan jugando: perder también suma, ganar suma más, y los títulos y el ascenso dejan un premio.</p>
        </>
    );
}
