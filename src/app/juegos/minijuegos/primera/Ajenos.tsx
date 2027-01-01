/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { LEAST, leagueById } from '@/features/primera/data/leagues';
import { findClub } from '@/features/primera/data/model';
import { clubesAjeno, clubOf, editAjeno, MAX_AJENO, type Career } from '@/features/primera/season/club';
import type { Taller } from './DivisionEditor';
import { Solapas } from './Medida';
import { Sheet } from './menu';
import { Hojas } from './paginas';
import { TeamPicker } from './QuickMatch';
import { Crest, useBack } from './ui';
import { Uniones } from './Uniones';
import s from './game.module.css';
import n from './start.module.css';

/** Los clubes de un torneo que no es el propio, desde la carrera: se sacan, se suman de otro lado y, en el Super Rugby Américas, entran las uniones. */
export default function Ajenos({ c, id, name, taller, onChange, onBack }: { c: Career; id: string; name: string; taller: Taller; onChange: (c: Career) => void; onBack: () => void }) {
    const siempre = leagueById(c.sport, id)!.clubs, was = clubesAjeno(c, id, true), uniones = id === 'sra', [ver, setVer] = useState(uniones ? 'uniones' : 'clubes'), [l, setL] = useState(was), [suma, setSuma] = useState(false);
    useBack(suma ? null : onBack);
    const libre = !c.day && !c.results.length && !c.live, mios = c.divs.flat(), igual = (a: string[], b: string[]) => a.length === b.length && a.every((x) => b.includes(x)), sobra = l.length >= MAX_AJENO;
    const toca = (x: string) => setL((q) => (q.includes(x) ? q.filter((y) => y !== x) : q.length < MAX_AJENO && !mios.includes(x) ? [...q, x] : q));
    const todos = [...new Set([...l, ...was, ...siempre])].filter((x) => findClub(c.sport, x)), why = l.length < LEAST ? `Hacen falta ${LEAST} equipos` : igual(l, was) ? 'Sin cambios' : null;
    return <section className={`${s.form} ${n.wide}`}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>{name}</h2>{uniones && <Solapas label="Qué ver" value={ver} onChange={setVer} options={[{ id: 'uniones', label: 'Uniones' }, { id: 'clubes', label: 'Equipos' }]} />}<button type="button" className={`${s.go} ${n.save}`} disabled={!!why} onClick={() => { onChange(editAjeno(c, id, l)); onBack(); }}>{why ?? 'Guardar'}</button></header>
        {ver === 'uniones' ? <Uniones alta value={l} tope={MAX_AJENO} onPick={toca} onTodas={(ids, entran) => setL((q) => (entran ? [...q, ...ids.filter((x) => !q.includes(x))] : q.filter((x) => !ids.includes(x))))} />
            : <Hojas alta que="clubes" min={200} alto={50} className={n.teams} label="Equipos" head={<><h3>{`Equipos: ${l.length}`}</h3><button type="button" className={s.alt} disabled={sobra} onClick={() => setSuma(true)}>Sumar</button><button type="button" className={s.alt} disabled={igual(l, siempre)} onClick={() => setL(siempre.slice())}>Los de siempre</button><p className={s.note} style={{ margin: 0 }}>{libre ? 'Cambia este año.' : `Cambia en la temporada ${c.season + 1}.`}</p></>}
                items={todos.map((x) => { const q = clubOf(c, x), on = l.includes(x); return <li key={x}><button type="button" data-out={!on || undefined} aria-label={on ? `Sacar a ${q.name}` : `Dejar a ${q.name}`} onClick={() => toca(x)}><Crest id={x} name={q.name} kit={q.kit} size={32} /><span>{q.name}</span><b aria-hidden="true">{on ? '×' : '+'}</b></button></li>; })} />}
        {suma && <Sheet wide title="Sumar clubes" onClose={() => setSuma(false)}><div className={n.sumar}><p className={s.note}>De cualquier país, con el nivel que tienen. Los de tu liga no pueden.</p><TeamPicker sport={c.sport} gender={c.gender} own={taller.teams} skip="sel" value={l} onPick={(q) => toca(q.id)} /></div></Sheet>}
    </section>;
}
