/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useRef, useState } from 'react';
import { nameOf, ovr, type Player } from '@/features/primera/data/model';
import { enAlbum, MAX_ALBUM, TITULOS, type Recuerdo, type Titulo } from '@/features/primera/season/album';
import { guardarCarta, sacarCarta, titularCarta, type Career } from '@/features/primera/season/club';
import { Escala } from './escala';
import { tr } from './idioma/tr';
import { Confirm, Sheet } from './menu';
import Mosaico from './Mosaico';
import { Carta } from './PackOpening';
import { compartir, placaCarta } from './placa';
import s from './game.module.css';
import a from './album.module.css';

const label = (t: Titulo) => TITULOS.find((q) => q.id === t)!.label, cuantos = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
/** La carta como quedó: va en la escala que se muestra y con los colores de ese día. */
const Guardada = ({ c, q, w }: { c: Career; q: Recuerdo; w: string }) => <Escala><Carta c={{ sport: c.sport, gender: c.gender, you: { kit: q.k } }} p={q.p} w={w} /></Escala>;
const hizo = (c: Career, q: Recuerdo) => `${cuantos(q.pj, 'partido', 'partidos')} · ${cuantos(q.g, c.sport === 'rugby' ? 'try' : 'gol', c.sport === 'rugby' ? 'tries' : 'goles')}`;

/** El álbum del club: las cartas guardadas de recuerdo, con su título. */
export default function Album({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const l = c.album ?? [], [sel, setSel] = useState<string | null>(null), [add, setAdd] = useState(false), [out, setOut] = useState(false), [said, setSaid] = useState(''), carta = useRef<HTMLDivElement>(null);
    const q = l.find((x) => x.p.id === sel), here = !!q && c.squad.some((p) => p.id === q.p.id), full = l.length >= MAX_ALBUM, libres = c.squad.filter((p) => !enAlbum(l, p.id)).sort((x, y) => ovr(y) - ovr(x) || x.id.localeCompare(y.id));
    const open = (id: string) => { setSaid(''); setSel(id); }, sumar = (p: Player) => { onChange(guardarCarta(c, p.id)); setAdd(false); open(p.id); };
    const mandar = async (x: Recuerdo) => {
        const img = await placaCarta({ carta: carta.current, name: nameOf(x.p), titulo: x.t === 'nada' ? '' : tr(label(x.t)), club: c.you.name, sub: tr(`Temporada ${x.n}`), dato: tr(hizo(c, x)), kit: x.k }), how = img && await compartir(img, 'carta-del-album.png', nameOf(x.p));
        setSaid(how === 'guardada' ? 'Se guardó la imagen.' : how ? '' : 'No se pudo armar la imagen.');
    };
    return <>
        <div className={a.arriba}><p>{l.length ? `${l.length} de ${MAX_ALBUM} cartas` : 'Guardá la carta de un jugador y queda como está hoy, aunque después lo vendas o se retire.'}</p>
            <button type="button" className={s.alt} disabled={full || !libres.length} onClick={() => setAdd(true)}>{full ? 'El álbum está completo' : libres.length ? 'Sumar un jugador' : 'Ya están todos'}</button></div>
        {l.length > 0 && <ul className={a.album} aria-label="Álbum del club">{[...l].reverse().map((x) => <li key={x.p.id} className={a.t} data-t={x.t}><button type="button" aria-label={`Ver a ${nameOf(x.p)}`} onClick={() => open(x.p.id)}><Guardada c={c} q={x} w="min(100cqi - 24px, 150px)" /><b>{label(x.t)}</b><small>Temporada {x.n}</small></button></li>)}</ul>}
        {add && <Sheet wide title="Sumar un jugador" onClose={() => setAdd(false)}><Mosaico c={c} label="El plantel" l={libres} onOpen={sumar} /></Sheet>}
        {q && <Sheet wide title={nameOf(q.p)} onClose={() => setSel(null)}><div className={a.ficha}>
            <div ref={carta} className={`${a.marco} ${a.t}`} data-t={q.t}><Guardada c={c} q={q} w="clamp(130px, min(22cqw, 46cqh), 210px)" /></div>
            <div><h3>¿Qué es para el club?</h3><div className={a.titulos} role="radiogroup" aria-label="Título">{TITULOS.map((t) => <button key={t.id} type="button" role="radio" className={a.t} aria-checked={q.t === t.id} data-t={t.id} onClick={() => onChange(titularCarta(c, q.p.id, t.id))}>{t.label}</button>)}</div>
                <p className={s.note}><span>Quedó así en la temporada {q.n}.</span> <span>{hizo(c, q)}</span>{!here && <> <span>Ya no está en el club.</span></>}</p>{said && <p className={s.note} role="status">{said}</p>}
                <div className={a.botones}><button type="button" className={s.go} onClick={() => void mandar(q)}>Compartir</button>{here && <button type="button" className={s.alt} onClick={() => { onChange(guardarCarta(c, q.p.id)); setSaid('La carta quedó como está hoy.'); }}>Poner al día</button>}<button type="button" className={s.alt} onClick={() => setOut(true)}>Sacar del álbum</button></div></div>
        </div></Sheet>}
        {q && out && <Confirm danger title={`Sacar a ${nameOf(q.p)}`} text={here ? 'La carta se borra del álbum. El jugador sigue en el club.' : 'Ya no está en el club: esta carta no se puede volver a armar.'} yes="Sacar del álbum" no="Dejarla" onClose={() => setOut(false)} onYes={() => { setOut(false); setSel(null); onChange(sacarCarta(c, q.p.id)); }} />}
    </>;
}
