/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { adentroDe, anotar, armar, DESAFIOS, estrellas, ETAPAS, metros, pasados, PATADAS, pieDe, POR_ETAPA, suyas, viento, type Avance, type Desafio } from '@/features/primera/daily/pateador';
import { findClub, type Club } from '@/features/primera/data/model';
import MatchScreen from './MatchScreen';
import { pasar } from './paso';
import s from './game.module.css';
import g from './match.module.css';
import k from './menu.module.css';
import p from './pateador.module.css';

const VIENTO = ['Sin viento.', 'Viento suave.', 'Viento fuerte.'];
/** Qué hay que hacer, en una línea. */
function detalle(d: Desafio): string {
    const [a, b] = metros(d);
    return [
        d.partido ? `Perdés ${d.partido[1]} a ${d.partido[0]} y te quedan cinco penales, de ${a} a ${b} metros.` : `Cinco patadas, de ${a} a ${b} metros.`,
        VIENTO[viento(d)], ...(d.lluvia ? ['Llueve.'] : []), d.partido ? `Con ${d.piden} adentro lo ganás.` : `Con ${d.piden} adentro pasás.`,
    ].join(' ');
}
function Estrellas({ n, big }: { n: number; big?: boolean }) {
    return <span className={p.estrellas} data-big={big || undefined} role="img" aria-label={n === 1 ? '1 estrella de 3' : `${n} estrellas de 3`}>{[0, 1, 2].map((i) => <svg key={i} viewBox="0 0 24 24" data-on={i < n || undefined} aria-hidden="true"><path d="M12 1.800l3.100 6.600 7.200.900-5.300 5 1.400 7.100L12 17.900l-6.400 3.500L7 14.300l-5.300-5 7.200-.900z" /></svg>)}</span>;
}

/** De dónde se patea, visto desde arriba, con los palos en el fondo. Solo donde sobra alto. */
const Lugares = ({ d }: { d: Desafio }) => <svg viewBox="0 0 74 58" className={p.lugares} aria-hidden="true"><path d="M2 6V57M72 6V57M2 6H72M2 28H72" /><path d="M34.200 6V1M39.800 6V1" data-palos />{d.tiros.map((q, i) => <circle key={i} cx={37 + q.lado} cy={6 + q.fondo} r="1.700" />)}</svg>;

/** La carrera de pateador: una escalera de desafíos de cinco patadas a los palos. */
export default function PateadorMode({ club, nombre, avance, onAvance, onBack }: { club: Club | undefined; nombre: string; avance: Avance; onAvance: (a: Avance) => void; onBack: () => void }) {
    const hechos = pasados(avance), pie = pieDe(avance), [elegido, setElegido] = useState(Math.min(hechos, DESAFIOS.length - 1)), [etapa, setEtapa] = useState(DESAFIOS[elegido].etapa);
    /** El que se está jugando, con lo que había hecho hasta ahí. */
    const [juega, setJuega] = useState<{ d: Desafio; vez: number; antes: Avance; pie: number } | null>(null);
    const yo = club ?? findClub('rugby', 'nat-arg')!, partido = useMemo(() => juega && armar(juega.d, juega.pie, nombre, yo), [juega, nombre, yo]);
    const jugar = (n: number) => { setElegido(n); setEtapa(DESAFIOS[n].etapa); setJuega({ d: DESAFIOS[n], vez: (juega?.vez ?? 0) + 1, antes: avance, pie }); };
    /** Vuelve a la lista. Si acaba de pasar uno, queda elegido el que se abrió. */
    const lista = () => pasar(() => { if (juega && hechos > pasados(juega.antes) && hechos < DESAFIOS.length) { setElegido(hechos); setEtapa(DESAFIOS[hechos].etapa); } setJuega(null); }, true);

    if (juega && partido) return <MatchScreen key={juega.vez} sport="rugby" home={partido.home} away={partido.away} human={0} female={yo.gender === 'f'} title="Carrera de pateador" practice={juega.d.title} drill="palos" {...partido.opt}
        onLate={(r) => { const a = anotar(avance, juega.d, adentroDe(juega.d, r.score[0])); if (a !== avance) onAvance(a); }}
        latePanel={(r) => {
            const { d, antes } = juega, n = adentroDe(d, r.score[0]), e = estrellas(d, n), luego = anotar(antes, d, n), sube = pieDe(luego) > pieDe(antes), sigue = d.n + 1 < DESAFIOS.length && pasados(luego) > d.n;
            const fin = d.n === DESAFIOS.length - 1 && e > 0;
            return <div className={p.final}><h2>{d.partido ? (e ? 'Lo ganaste' : 'Se te escapó') : e ? 'Desafío cumplido' : 'Esta vez no se dio'}</h2><Estrellas n={e} big />
                <p>{d.partido ? `Terminó ${r.score[0]} a ${r.score[1]}. ` : ''}{`Metiste ${n} de ${PATADAS}.`}{e ? '' : ` Hacían falta ${d.piden}.`}</p>
                {sube ? <p className={p.sube}>{fin ? 'Pasaste los veinticuatro desafíos.' : `Pasaste a la etapa ${ETAPAS[d.etapa + 1].name}.`} {`Tu Pie sube a ${pieDe(luego)}.`}</p> : e > 0 && e < 3 && <p>Con las cinco, tres estrellas.</p>}
                <div className={g.row}>{e > 0 && sigue && <button type="button" data-main data-first onClick={() => jugar(d.n + 1)}>Seguir</button>}<button type="button" data-main={!e || undefined} data-first={!e || undefined} onClick={() => jugar(d.n)}>Probar de nuevo</button><button type="button" onClick={lista}>Ver los desafíos</button></div></div>;
        }}
        onEnd={lista} onQuit={lista} />;

    const d = DESAFIOS[elegido], total = DESAFIOS.reduce((v, q) => v + suyas(avance, q), 0);
    return <section className={`${k.match} ${p.modo}`}>
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Carrera de pateador</h2><p className={p.vos}><span>Tu Pie <b>{pie}</b></span><span>{`${total} de ${DESAFIOS.length * 3} estrellas`}</span></p></header>
        <div className={`${k.sub} ${p.etapas}`} role="group" aria-label="Etapas">{ETAPAS.map((q, i) => <button key={q.id} type="button" aria-current={etapa === i || undefined} onClick={() => { setEtapa(i); const n = i * POR_ETAPA; if (n <= hechos) setElegido(Math.min(Math.max(hechos, n), n + POR_ETAPA - 1, DESAFIOS.length - 1)); }}>{q.name}</button>)}</div>
        <ol className={p.lista}>{DESAFIOS.slice(etapa * POR_ETAPA, (etapa + 1) * POR_ETAPA).map((q) => { const abierto = q.n <= hechos; return <li key={q.id}><button type="button" disabled={!abierto} aria-pressed={abierto && elegido === q.n} onClick={() => setElegido(q.n)}>
            <Lugares d={q} /><b>{q.n + 1}</b><strong>{q.title}</strong>{abierto ? <Estrellas n={suyas(avance, q)} /> : <small>{`Se abre al pasar el ${q.n}`}</small>}</button></li>; })}</ol>
        <div className={p.pie}><p aria-live="polite"><strong>{d.title}</strong><span>{detalle(d)}</span></p><button type="button" className={s.go} onClick={() => pasar(() => jugar(elegido))}>Jugar</button></div>
    </section>;
}
