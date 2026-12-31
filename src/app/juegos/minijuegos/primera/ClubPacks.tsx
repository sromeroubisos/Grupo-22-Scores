/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type ReactNode } from 'react';
import { keepCards, packable, totsFor, openPack, packBlock, sellPack, shopOf, type Career } from '@/features/primera/season/club';
import { ALBUM_STEP, packCost, packsFor, TOTS_PACK, totsEvery, type Pack } from '@/features/primera/season/packs';
import { cambiar, listCard, quickCard, trOf } from '@/features/primera/season/traspasos';
import { LEGENDS } from '@/features/primera/data/legends';
import { LegendList, legendsIn } from './IconFin';
import PackOpening, { onTop, PackArt } from './PackOpening';
import { Ponerle } from './Traspasos';
import type { Mercado } from './traspasosRed';
import s from './game.module.css';
import g from './packs.module.css';

/** Los sobres de Mi Club: se abren y los cinco son tuyos; al que no sirve, se lo vende. Entran todos en una pantalla, también en el celular. */
export default function ClubPacks({ c, red, onChange }: { c: Career; red: Mercado; onChange: (c: Career) => void }) {
    const ut = c.ut, [show, setShow] = useState<'nuevo' | 'ver' | null>(null), [got, setGot] = useState(''), [ask, setAsk] = useState<string | null>(null), [all, setAll] = useState(false), greats = c.sport === 'rugby' && c.gender === 'm';
    if (!ut) return null;
    const n = ut.mej?.length ?? 0, shop = shopOf(c), tots = totsFor(c), trae = (id: Pack) => totsEvery(id, 0, { ...shop, tots }) > 0, falta = ALBUM_STEP - (ut.album.length % ALBUM_STEP), shut = (q: Career) => { setShow(null); setGot(q === c ? '' : q.news.slice(0, 2).join(' ')); onChange(q); };
    /** Uno sale del sobre: si era el último, el sobre se cierra. */
    const out = (q: Career) => { if (q === c) return; if (q.ut!.open) { setGot(q.news[0] ?? ''); onChange(q); } else shut(q); };
    /** Un sobre: qué trae, cuánto cuesta y el botón. */
    const uno = ({ id, label, mas }: { id: Pack; label: string; mas?: ReactNode }) => { const own = ut.own[id] ?? 0, why = packBlock(c, id); return <li key={id} data-tots={id === 'tots' || undefined}><PackArt pack={id} sport={c.sport} /><div><strong>{label}{own > 0 && ` · tenés ${own}`}</strong>{mas}<b>{packCost(id, shop).toLocaleString('es-AR')} créditos</b><button type="button" className={own > 0 && !why ? s.go : s.alt} disabled={!!why} onClick={() => { setGot(''); setShow('nuevo'); onChange(openPack(c, id)); }}>{why ?? (own > 0 ? 'Abrir' : 'Comprar')}</button></div></li>; };
    return <>
        {ut.open && show && onTop(<PackOpening c={c} fresh={show === 'nuevo'} said={got} onLater={() => { setShow(null); setGot(''); }} onKeep={() => shut(keepCards(c))} onSellAll={() => shut(sellPack(c))} onSell={(id) => out(quickCard(c, id))} onSwap={(id) => { setGot(''); onChange(cambiar(c, id)); }} onList={(id) => { out(listCard(c, id)); setAsk(id); }} />)}
        {ask && trOf(c).list.some((q) => q.p.id === ask) && onTop(<div className={g.over}><Ponerle c={c} pid={ask} red={red} onChange={onChange} onClose={(said) => { setAsk(null); if (said) setGot(said); }} /></div>)}
        <div className={g.cabeza}><p role="status">{got || (falta === 1 ? 'Te falta 1 club en el álbum para otro sobre.' : `Te faltan ${falta} clubes en el álbum para otro sobre.`)}{!got && n > 0 && <> {n === 1 ? 'Tenés 1 mejora sin poner: se le pone a un jugador desde su ficha.' : `Tenés ${n} mejoras sin poner: se le ponen a un jugador desde su ficha.`}</>}</p>
            {ut.open ? <button type="button" className={s.go} onClick={() => setShow('ver')}>Ver el sobre que abriste</button> : greats && <button type="button" className={s.alt} onClick={() => setAll(true)}>Leyendas: {legendsIn(c).size} de {LEGENDS.length}</button>}</div>
        <ul className={g.shop} data-n={c.sport === 'rugby' ? 'todos' : undefined}>{packsFor(c.sport, c.even).map((q) => { return uno({ id: q.id, label: q.label, mas: <>{greats && q.id === 'oro' && <small data-mas>Puede traer una leyenda.</small>}{trae(q.id) && <small data-mas>Puede traer a uno de los equipos de la temporada.</small>}</> }); })}
            {packable(c) && uno({ id: 'tots', label: TOTS_PACK.label, mas: <small data-mas>{trae('tots') ? 'Siempre trae a uno de los equipos de la temporada.' : 'Ya tenés a todos los de los equipos de la temporada.'}</small> })}</ul>
        {all && <LegendList c={c} onClose={() => setAll(false)} />}
    </>;
}
