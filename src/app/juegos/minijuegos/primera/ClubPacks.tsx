'use client';

import { useState } from 'react';
import { openPack, packBlock, pickCard, sellPack, shopOf, type Career } from '@/features/primera/season/club';
import { ALBUM_STEP, CARDS, luckyPacks, MAX_PACKS, packCost, packRange, packsFor } from '@/features/primera/season/packs';
import PackOpening, { onTop, PackArt } from './PackOpening';
import s from './game.module.css';
import k from './menu.module.css';
import g from './packs.module.css';

/** Los sobres de Mi Club: se abren, se elige uno y va al plantel. Las chances están a la vista antes de abrir. */
export default function ClubPacks({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const ut = c.ut, [show, setShow] = useState<'nuevo' | 'ver' | null>(null), [got, setGot] = useState('');
    if (!ut) return null;
    const shop = shopOf(c), rugby = c.sport === 'rugby';
    return <>
        {ut.open && show && onTop(<PackOpening c={c} fresh={show === 'nuevo'} onLater={() => setShow(null)} onPick={(id) => { const q = pickCard(c, id); setShow(null); setGot(q === c ? '' : q.news.slice(0, 2).join(' ')); onChange(q); }} onSell={() => { const q = sellPack(c); setShow(null); setGot(q.news[0]); onChange(q); }} />)}
        <p className={k.top} role="status">{got || `Cada sobre trae ${CARDS} jugadores de clubes reales: te quedás con uno o vendés el sobre. Cuanto mejor es el jugador, menos sale.`}</p>
        {ut.open && <p style={{ margin: '0 0 12px' }}><button type="button" className={s.go} style={{ padding: '0 22px' }} onClick={() => setShow('ver')}>Elegir del sobre que abriste</button></p>}
        <ul className={g.shop} data-n={rugby ? 'todos' : undefined}>{packsFor(c.sport, c.gender).map((q) => { const r = packRange(q.id, shop), own = ut.own[q.id] ?? 0, why = packBlock(c, q.id), cost = packCost(q.id, shop).toLocaleString('es-AR'), up = luckyPacks(q.id, shop); return <li key={q.id}><PackArt pack={q.id} sport={c.sport} /><div><strong>{q.label}{own > 0 && ` · tenés ${own}`}</strong><small>De {r.from} a {r.to}.{up > 0 && ` ${up} de cada 100 traen algo mejor.`}<b>{cost} créditos</b></small><button type="button" className={own > 0 && !why ? s.go : s.alt} disabled={!!why} onClick={() => { setGot(''); setShow('nuevo'); onChange(openPack(c, q.id)); }}>{why ?? (own > 0 ? 'Abrir' : 'Comprar')}</button></div></li>; })}</ul>
        <p className={s.note}>Compraste {ut.bought} de {MAX_PACKS} esta temporada. Los demás se ganan: con el desafío semanal, ascendiendo o terminando arriba. Son créditos del juego, no plata.</p>
        <p className={s.note}>Álbum: {ut.album.length} {ut.album.length === 1 ? 'club' : 'clubes'}. {ALBUM_STEP - (ut.album.length % ALBUM_STEP)} más y ganás {rugby ? 'otro sobre' : 'un sobre de oro'}.</p>
    </>;
}
