/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState } from 'react';
import { keepCards, logrosFor, openPack, packBlock, sellPack, shopOf, type Career } from '@/features/primera/season/club';
import { ALBUM_STEP, CARDS, LEGEND_EVERY, LOGRO_EVERY, logrosIn, MAX_PACKS, packChance, packCost, packRange, packsFor } from '@/features/primera/season/packs';
import { listCard, quickCard, trOf } from '@/features/primera/season/traspasos';
import { LEGENDS } from '@/features/primera/data/legends';
import { LegendList, legendsIn } from './IconFin';
import PackOpening, { onTop, PackArt } from './PackOpening';
import { Ponerle } from './Traspasos';
import type { Mercado } from './traspasosRed';
import s from './game.module.css';
import k from './menu.module.css';
import g from './packs.module.css';

/** Los sobres de Mi Club: se abren y los cinco son tuyos; al que no sirve, se lo vende. Las chances están a la vista antes de abrir. */
export default function ClubPacks({ c, red, onChange }: { c: Career; red: Mercado; onChange: (c: Career) => void }) {
    const ut = c.ut, [show, setShow] = useState<'nuevo' | 'ver' | null>(null), [got, setGot] = useState(''), [ask, setAsk] = useState<string | null>(null), [all, setAll] = useState(false), greats = c.sport === 'rugby' && c.gender === 'm';
    if (!ut) return null;
    const shop = shopOf(c), logros = logrosFor(c), shut = (q: Career) => { setShow(null); setGot(q === c ? '' : q.news.slice(0, 2).join(' ')); onChange(q); };
    /** Uno sale del sobre: si era el último, el sobre se cierra. */
    const out = (q: Career) => { if (q === c) return; if (q.ut!.open) { setGot(q.news[0] ?? ''); onChange(q); } else shut(q); };
    return <>
        {ut.open && show && onTop(<PackOpening c={c} fresh={show === 'nuevo'} said={got} onLater={() => { setShow(null); setGot(''); }} onKeep={() => shut(keepCards(c))} onSellAll={() => shut(sellPack(c))} onSell={(id) => out(quickCard(c, id))} onList={(id) => { out(listCard(c, id)); setAsk(id); }} />)}
        {ask && trOf(c).list.some((q) => q.p.id === ask) && onTop(<div className={g.over}><Ponerle c={c} pid={ask} red={red} onChange={onChange} onClose={(said) => { setAsk(null); if (said) setGot(said); }} /></div>)}
        <p className={k.top} role="status">{got || `Cada sobre trae ${CARDS} jugadores de clubes reales y son todos tuyos: van a la reserva, y al que no te sirve lo vendés.`}</p>
        {ut.open && <p style={{ margin: '0 0 12px' }}><button type="button" className={s.go} style={{ padding: '0 22px' }} onClick={() => setShow('ver')}>Ver el sobre que abriste</button></p>}
        <ul className={g.shop} data-n={c.sport === 'rugby' ? 'todos' : undefined}>{packsFor(c.sport, c.even).map((q) => { const r = packRange(q.id, shop), own = ut.own[q.id] ?? 0, why = packBlock(c, q.id), of = (v: number) => Math.round(packChance(q.id, v, shop)); return <li key={q.id}><PackArt pack={q.id} sport={c.sport} /><div><strong>{q.label}{own > 0 && ` · tenés ${own}`}</strong><small>De {r.from} a {r.to}.{q.bands && ` De cada 100 sobres, ${of(80)} traen uno de 80 o más y ${of(84)} uno de 84 o más.`}{greats && q.id === 'oro' && ` Uno de cada ${LEGEND_EVERY} trae una leyenda o uno de Lo mejor de 2026.`}{logrosIn(q.id, { ...shop, logros }).length > 0 && ` Uno de cada ${LOGRO_EVERY} trae la versión especial de una figura del año.`}<b>{packCost(q.id, shop).toLocaleString('es-AR')} créditos</b></small><button type="button" className={own > 0 && !why ? s.go : s.alt} disabled={!!why} onClick={() => { setGot(''); setShow('nuevo'); onChange(openPack(c, q.id)); }}>{why ?? (own > 0 ? 'Abrir' : 'Comprar')}</button></div></li>; })}</ul>
        <p className={s.note}>Compraste {ut.bought} de {MAX_PACKS} esta temporada. Los demás se ganan: con el desafío semanal, ascendiendo o terminando arriba. Son créditos del juego, no plata.</p>
        <p className={s.note}>Álbum: {ut.album.length} {ut.album.length === 1 ? 'club' : 'clubes'}. {ALBUM_STEP - (ut.album.length % ALBUM_STEP)} más y ganás otro sobre.</p>
        {greats && <p><button type="button" className={s.alt} onClick={() => setAll(true)}>Leyendas: {legendsIn(c).size} de {LEGENDS.length}</button></p>}
        {all && <LegendList c={c} onClose={() => setAll(false)} />}
    </>;
}
