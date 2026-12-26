/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import type { Armado, Base } from '@/features/primera/data/base';
import { TOPE } from '@/features/primera/data/creado';
import { findClub, nameOf, ovr, POS_LABEL, type Club, type Player, type Sport } from '@/features/primera/data/model';
import { norm } from '@/features/primera/data/paises';
import { conFormacion, traerClub, traerFormacion, traerJugador, tuyo } from '@/features/primera/data/partes';
import { Confirm, Sheet } from './menu';
import { TeamPicker } from './QuickMatch';
import { Crest } from './ui';
import s from './game.module.css';
import m from './modes.module.css';
import c from './comunidad.module.css';

type Listas = Pick<Armado, 'edits' | 'teams'>;
/** Lo que se lleva a otro club: un jugador o, sin él, la formación. */
interface Lleva { p: Player | null }

/** Una base de datos por dentro, para descargar una parte: un club, su formación o un jugador. */
export default function Partes({ sport, base, foco, q, onPoner, onClose }: { sport: Sport; base: Base; /** El jugador, si se comparte uno solo. */ foco?: Player; /** Lo armado a mano que hay hoy. */ q: Listas; /** Falso si no entró en el dispositivo. */ onPoner: (q: Listas) => boolean; onClose: () => void }) {
    const all = [...base.edits, ...base.teams], [club, setClub] = useState<Club | null>(all.length === 1 ? all[0] : null), [lleva, setLleva] = useState<Lleva | null>(foco ? { p: foco } : null), [otro, setOtro] = useState(false);
    const [word, setWord] = useState(''), [said, setSaid] = useState(''), [why, setWhy] = useState(''), [ask, setAsk] = useState<{ title: string; text: string; yes: string; run: () => void } | null>(null);
    const done = (n: Listas | null, ok: string) => {
        setAsk(null); setOtro(false); if (!foco) setLleva(null); setSaid(''); setWhy('');
        if (!n) setWhy(`En ese plantel ya hay ${TOPE} jugadores. Elegí otro club.`); else if (onPoner(n)) setSaid(ok); else setWhy('No queda lugar en este dispositivo para guardarlo.');
    };
    const entero = (x: Club) => { const run = () => done(traerClub(q, x), `${x.name} ya está en tu juego.`); if (tuyo(q, x.id)) setAsk({ title: 'Ese club ya lo cambiaste', text: 'El tuyo se borra y queda el que descargás.', yes: 'Reemplazarlo', run }); else run(); };
    const llevar = (to: Club) => {
        if (lleva!.p) { const p = lleva!.p; done(traerJugador(sport, q, to, p, club!), `${nameOf(p)} ya juega en ${to.name}.`); return; }
        const run = () => done(traerFormacion(sport, q, to, club!), `${to.name} ya juega con la formación de ${club!.name}.`);
        if (tuyo(q, to.id)) setAsk({ title: `Cambiar el plantel de ${to.name}`, text: `Los jugadores que tiene ahora salen y entran los de ${club!.name}.`, yes: 'Cambiarlo', run }); else run();
    };
    const dialog = ask && <Confirm title={ask.title} text={ask.text} yes={ask.yes} danger onYes={ask.run} onClose={() => setAsk(null)} />;
    if (club && lleva && otro) return <><Sheet wide title="¿A qué club va?" onClose={() => setOtro(false)}><TeamPicker sport={sport} gender={club.gender} own={q.teams} value={club.id} onPick={llevar} /></Sheet>{dialog}</>;
    if (club && lleva) {
        // El mismo club, si está en el juego: uno inventado por otro hay que descargarlo primero.
        const here = tuyo(q, club.id) ?? findClub(sport, club.id);
        return <><Sheet title="¿A qué club va?" onClose={() => (foco ? onClose() : setLleva(null))}>
            <p role="alert" className={m.bad}>{why}</p><p role="status" className={s.done}>{said}</p>
            <p>{lleva.p ? <><span translate="no">{nameOf(lleva.p)}</span> · {POS_LABEL[lleva.p.pos]}</> : <>La formación de {club.name}</>}</p>
            <div className={`${s.actions} ${c.pie}`}>{here && <button type="button" className={s.go} onClick={() => llevar(here)}>{here.name}</button>}<button type="button" className={here ? s.alt : s.go} onClick={() => setOtro(true)}>{here ? 'Elegir otro club' : 'Elegir un club'}</button></div>
        </Sheet>{dialog}</>;
    }
    if (club) return <><Sheet wide title={club.name} onClose={() => { setSaid(''); setWhy(''); if (all.length === 1) onClose(); else setClub(null); }}>
        <p role="alert" className={m.bad}>{why}</p><p role="status" className={s.done}>{said}</p>
        <div className={s.actions}><button type="button" className={s.go} onClick={() => entero(club)}>Descargar el club</button>{conFormacion(sport, club) && <button type="button" className={s.alt} onClick={() => { setSaid(''); setLleva({ p: null }); }}>Descargar la formación</button>}</div>
        <p className={s.note}>{conFormacion(sport, club) ? 'El club viene con su nombre, su camiseta y su plantel. La formación trae solo a los jugadores y cómo se paran.' : 'Trae otro nombre u otra camiseta. El plantel es el del juego.'}</p>
        {!!club.squad?.length && <><h3 className={c.solo}>Un jugador solo</h3><ul className={c.gente}>{club.squad.map((p) => <li key={p.id}><button type="button" onClick={() => { setSaid(''); setLleva({ p }); }}><b>{ovr(p)}</b><strong translate="no">{nameOf(p)}</strong><small>{POS_LABEL[p.pos]}</small></button></li>)}</ul></>}
    </Sheet>{dialog}</>;
    const list = all.filter((x) => norm(x.name).includes(norm(word.trim())));
    return <Sheet wide title="¿Qué querés descargar?" onClose={onClose}>
        {all.length > 8 && <label className={c.nombre}>Buscar un club<input type="search" value={word} autoComplete="off" onChange={(e) => setWord(e.target.value)} /></label>}
        <p className={s.note}>Elegí un club. Adentro podés llevarte también la formación o un jugador solo.</p>
        {list.length ? <ul className={c.gente}>{list.map((x) => <li key={x.id}><button type="button" onClick={() => setClub(x)}><Crest id={x.id} name={x.name} kit={x.kit} size={34} /><strong translate="no">{x.name}</strong><small>{x.level}</small></button></li>)}</ul> : <p>No hay ningún club con ese nombre.</p>}
    </Sheet>;
}
