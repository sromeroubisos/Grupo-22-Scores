/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { faceOff } from '@/features/primera/data/model';
import { compara, difDe, equipos, hizo, type Reto } from '@/features/primera/daily/reto';
import { difficultiesOf } from '@/features/primera/match/core';
import { Escala } from './escala';
import MatchScreen from './MatchScreen';
import { pasar } from './paso';
import { enlace, mandarReto } from './reto';
import { BigCrest } from './ui';
import s from './game.module.css';
import k from './menu.module.css';
import d from './desafio.module.css';

/** El botón que manda un desafío, con lo que pasó al lado. */
export function MandarReto({ reto, label, main, suelto }: { reto: Reto; label: string; main?: boolean; /** Adentro de un cartel, con el estilo de sus otros botones. */ suelto?: boolean }) {
    const [q, setQ] = useState<'copiado' | 'no' | null>(null);
    return <><button type="button" className={main ? s.go : suelto ? undefined : s.alt} onClick={async () => { const x = await mandarReto(reto); setQ(x === 'copiado' || x === 'no' ? x : null); }}>{q === 'copiado' ? (suelto ? 'Enlace copiado' : 'Enlace copiado: pegalo en un mensaje') : label}</button>
        {q === 'no' && <input className={d.link} readOnly value={enlace(reto)} aria-label="El enlace del desafío" onFocus={(e) => e.target.select()} />}<span className={s.sr} role="status">{q === 'copiado' ? 'Enlace copiado' : ''}</span></>;
}

/** Te desafiaron: el mismo partido que jugó el otro, y el resultado que hay que superar. */
export default function RetoMode({ reto, nombre, onBack }: { /** `roto`: el enlace no se entiende. */ reto: Reto | 'roto'; /** Cómo te llamás, para contestar. */ nombre: string; onBack: () => void }) {
    if (reto === 'roto') return <section className={k.match}><header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Desafío de un amigo</h2></header>
        <div className={d.card} data-roto><p className={d.what}><strong>Este enlace no se puede abrir</strong></p><p className={d.goal}>Puede haber llegado cortado. Pedí que te lo manden de nuevo.</p></div><div className={k.play}><button type="button" className={s.go} onClick={onBack}>Ir al juego</button></div></section>;
    return <Jugable reto={reto} nombre={nombre} onBack={onBack} />;
}
function Jugable({ reto: r, nombre, onBack }: { reto: Reto; nombre: string; onBack: () => void }) {
    const [juego, setJuego] = useState(0), [mio, setMio] = useState<[number, number] | null>(null), q = useMemo(() => equipos(r), [r]), female = q.clubes[0].gender === 'f', quien = r.de || 'Tu rival', a = r.de || 'tu rival', yo = q.clubes[r.side];
    if (juego) { const f = faceOff(r.sport, q.home, q.away); return <Escala local={f.local}><MatchScreen key={juego} manual sport={r.sport} home={f.home} away={f.away} human={r.side} difficulty={r.difficulty} seconds={r.seconds} seed={r.seed} knockout={r.seven} weather={r.lluvia ? 'lluvia' : 'seco'} female={female} title="Desafío de un amigo" quitNote="El desafío queda sin contestar. Podés jugarlo de nuevo." onEnd={(x) => pasar(() => { setMio([x.score[0], x.score[1]]); setJuego(0); }, true)} onQuit={() => pasar(() => setJuego(0), true)} /></Escala>; }
    const c = mio && compara(r, mio), marca = mio ?? r.score, dif = difDe(r, marca);
    return <section className={k.match}>
        <header><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Desafío de un amigo</h2><p className={d.como}>{r.seven && <span>Seven</span>}<span>{difficultiesOf(r.sport).find((x) => x.id === r.difficulty)!.label}</span><span>{Math.round(r.seconds / 60)} min</span><span>{r.lluvia ? 'Lluvia' : 'Seco'}</span></p></header>
        <div className={d.card}>
            <p className={d.what}><strong>{c === null ? hizo(r, quien, yo.name) : c > 0 ? `Le ganaste a ${a}` : c < 0 ? `${quien} sigue arriba` : 'Quedaron iguales'}</strong></p>
            <div className={d.face}>{q.clubes.map((x, i) => <div key={x.id} data-me={r.side === i || undefined}><BigCrest id={x.id} name={x.name} kit={x.kit} /><strong>{x.name}</strong>{r.side === i && <small>Jugás con este</small>}</div>)}
                <p className={d.score}><b>{marca[0]} - {marca[1]}</b><span>{mio ? `${quien}: ${r.score[0]}-${r.score[1]}` : quien}</span></p></div>
            <p className={d.goal}>{mio ? <><span>{dif > 0 ? `Ganaste por ${dif}.` : dif < 0 ? `Perdiste por ${-dif}.` : 'Empataste.'}</span> <span>{hizo(r, quien, yo.name)}</span></> : 'Hacelo mejor: vale la diferencia y, si es la misma, lo que anotes.'}</p>
        </div>
        <div className={k.play} data-pair={mio ? true : undefined}><button type="button" className={mio ? s.alt : s.go} onClick={() => pasar(() => setJuego(Date.now()))}>{mio ? 'Jugar de nuevo' : `Jugar con ${yo.name}`}</button>{mio && <MandarReto reto={{ ...r, score: mio, de: nombre }} label="Mandar mi resultado" main />}</div>
    </section>;
}
