/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useRef, useState } from 'react';
import { FORMATIONS, ovr, POS_LABEL, slotsOf } from '@/features/primera/data/model';
import { awardsOf, clubOf, leagueName, ME, teamFor, type Career } from '@/features/primera/season/club';
import { IDEAL, NOMBRE, type Premiado } from '@/features/primera/season/premios';
import { useEscala } from './escala';
import { tr } from './idioma/tr';
import { Sheet } from './menu';
import { CartaChica } from './PackOpening';
import { compartir, placa } from './placa';
import { Crest, Radio } from './ui';
import s from './game.module.css';
import p from './premios.module.css';

const CUALES = ['mvp', 'gol', 'tac', 'rev'] as const;
/** Los premios de la liga y el equipo ideal, con la placa para mandar. */
export default function Premios({ c, onClose }: { c: Career; onClose: () => void }) {
    const aw = useMemo(() => awardsOf(c), [c]), [ver, setVer] = useState('premios'), [said, setSaid] = useState(''), n = c.closed?.n ?? c.season;
    const what = c.sport === 'rugby' ? 'tries' : 'goles', unit = { gol: what, tac: c.sport === 'rugby' ? 'tackles' : 'recuperaciones' } as Record<string, string>, slots = slotsOf(c.sport, FORMATIONS[c.sport][0].id);
    // El quince, de la primera línea al fullback; en hockey, de los delanteros al arco.
    const filas = c.sport === 'rugby' ? [[0, 1, 2], [3, 4, 5, 7, 6], [8, 9, 11, 12], [10, 14, 13]] : (['DL', 'VO', 'DF', 'AR'] as const).map((pos) => slots.flatMap((q, i) => (q.pos === pos ? [i] : [])));
    const quien = useMemo(() => aw?.xv?.map((q) => (q[2] === ME ? c.squad : teamFor(c, q[2]).players).find((x) => x.id === q[0])) ?? [], [aw, c]), see = useEscala(), cartas = useRef<HTMLOListElement>(null);
    if (!aw) return null;
    const de = (q: Premiado) => clubOf(c, q[2]), mandar = async () => {
        const ideal = ver === 'xv' && !!aw.xv, sub = `${tr(leagueName(c))} · ${tr(`Temporada ${n}`)}`;
        const img = await placa(ideal ? { titulo: tr(IDEAL[c.sport]), sub, campo: aw.xv!.map((q, i) => ({ n: i + 1, name: q[1], club: de(q).name, kit: de(q).kit, mio: q[2] === ME })), filas, cartas: [...(cartas.current?.querySelectorAll<HTMLElement>(`.${p.carta}`) ?? [])] }
            : { titulo: tr('Premios de la liga'), sub, lista: CUALES.flatMap((k) => { const q = aw[k]; return q ? [{ que: tr(NOMBRE[c.sport][k]), name: q[1], club: de(q).name, kit: de(q).kit, dato: q[3] ? `${q[3]} ${tr(unit[k])}` : '', mio: q[2] === ME }] : []; }) });
        const how = img && await compartir(img, `${ideal ? 'equipo-ideal' : 'premios'}-temporada-${n}.png`, tr(IDEAL[c.sport]));
        setSaid(how === 'guardada' ? 'Se guardó la imagen.' : how ? '' : 'No se pudo armar la imagen.');
    };
    return <Sheet wide title="Premios de la temporada" onClose={onClose}><div className={p.premios}>
        <div className={p.arriba}>{aw.xv && <Radio label="Qué ver" value={ver} onChange={setVer} options={[{ id: 'premios', label: 'Premios' }, { id: 'xv', label: IDEAL[c.sport] }]} />}<button type="button" className={s.alt} onClick={() => void mandar()}>Compartir la placa</button></div>
        {said && <p className={s.note} role="status">{said}</p>}
        {ver === 'xv' && aw.xv ? <ol ref={cartas} className={p.ideal}>{aw.xv.map((q, i) => { const uno = quien[i]; return <li key={i} data-me={q[2] === ME || undefined} aria-label={`${i + 1}, ${q[1]}, ${POS_LABEL[slots[i].pos]}, ${de(q).name}`}>{uno && <i className={p.carta}><CartaChica c={{ sport: c.sport, gender: c.gender, you: { kit: de(q).kit } }} p={uno} v={see(ovr(uno))} /></i>}<b translate="no">{q[1]}</b><small>{i + 1}<span> · {de(q).name}</span></small></li>; })}</ol>
            : <ul className={p.cuatro}>{CUALES.map((k) => { const q = aw[k]; return q && <li key={k} data-me={q[2] === ME || undefined}><small>{NOMBRE[c.sport][k]}</small><Crest id={q[2]} name={de(q).name} kit={de(q).kit} size={46} /><strong translate="no">{q[1]}</strong><span>{de(q).name}</span>{q[3] ? <em>{q[3]} {unit[k]}</em> : null}</li>; })}</ul>}
    </div></Sheet>;
}
