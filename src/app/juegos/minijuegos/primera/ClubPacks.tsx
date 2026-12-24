'use client';

import { useState } from 'react';
import { openPack, packBlock, pickCard, rivalLevel, type Career } from '@/features/primera/season/club';
import { ALBUM_STEP, CARDS, MAX_PACKS, packCost, packRange, PACKS, STAR } from '@/features/primera/season/packs';
import PackOpening, { onTop, PackArt } from './PackOpening';
import s from './game.module.css';
import k from './menu.module.css';
import g from './packs.module.css';

/** Los sobres de Mi Club: se abren, se elige uno y va al plantel. Las chances están a la vista antes de abrir. */
export default function ClubPacks({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const ut = c.ut, [show, setShow] = useState<'nuevo' | 'ver' | null>(null), [got, setGot] = useState('');
    if (!ut) return null;
    const base = rivalLevel(c);
    return <>
        {ut.open && show && onTop(<PackOpening c={c} fresh={show === 'nuevo'} onLater={() => setShow(null)} onPick={(id) => { const q = pickCard(c, id); setShow(null); setGot(q === c ? '' : q.news.slice(0, 2).join(' ')); onChange(q); }} />)}
        <p className={k.top} role="status">{got || `Cada sobre trae ${CARDS} jugadores de clubes reales y te quedás con uno. ${STAR} de cada 100 traen una figura.`}</p>
        {ut.open && <p><button type="button" className={s.go} style={{ padding: '0 22px' }} onClick={() => setShow('ver')}>Elegir del sobre que abriste</button></p>}
        <ul className={g.shop}>{PACKS.map((q) => { const r = packRange(q.id, base), own = ut.own[q.id], why = packBlock(c, q.id); return <li key={q.id}><PackArt pack={q.id} sport={c.sport} /><div><strong>{q.label}{own > 0 && ` · tenés ${own}`}</strong><small>De {r.from} a {r.to}. La figura, hasta {r.star}.</small><button type="button" className={own > 0 ? s.go : s.alt} disabled={!!why} onClick={() => { setGot(''); setShow('nuevo'); onChange(openPack(c, q.id)); }}>{why ?? (own > 0 ? 'Abrir' : `Comprar por ${packCost(q.id, base)}`)}</button></div></li>; })}</ul>
        <p className={s.note}>Compraste {ut.bought} de {MAX_PACKS} esta temporada. Los demás se ganan: con el desafío semanal, ascendiendo o terminando arriba. Son créditos del juego, no plata.</p>
        <p className={s.note}>Álbum: {ut.album.length} {ut.album.length === 1 ? 'club' : 'clubes'}. {ALBUM_STEP - (ut.album.length % ALBUM_STEP)} más y ganás un sobre de oro.</p>
    </>;
}
