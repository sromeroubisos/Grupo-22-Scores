'use client';

import { nameOf, findClub, POS_LABEL } from '@/features/primera/data/model';
import { openPack, packBlock, pickCard, rivalLevel, type Career } from '@/features/primera/season/club';
import { ALBUM_STEP, CARDS, MAX_PACKS, packCost, packRange, PACKS, STAR } from '@/features/primera/season/packs';
import { ovr } from '@/features/primera/data/model';
import s from './game.module.css';
import k from './menu.module.css';
import m from './modes.module.css';

const originName = (c: Career, id?: string) => (id ? findClub(c.sport, id)?.name : undefined);

/** Los sobres de Mi Club: se abren, se elige uno y va al plantel. Las chances están a la vista antes de abrir. */
export default function ClubPacks({ c, onChange }: { c: Career; onChange: (c: Career) => void }) {
    const ut = c.ut;
    if (!ut) return null;
    const base = rivalLevel(c);
    if (ut.open) {
        const to = packRange(ut.open.pack, base).to, best = (pos: string) => Math.max(0, ...c.squad.filter((x) => x.pos === pos).map(ovr));
        return <><p className={k.top} role="status">Elegí uno. Los otros se van.</p>
            <ul className={m.draw}>{ut.open.cards.map((p) => { const v = ovr(p), by = v - best(p.pos); return <li key={p.id}><button type="button" data-star={v > to || undefined} onClick={() => onChange(pickCard(c, p.id))}><b>{v}</b><strong>{nameOf(p)}</strong><small>{POS_LABEL[p.pos]} · {p.age} años</small><small>Puede llegar a {p.pot}</small><small>{originName(c, p.club)}</small><small>{by > 0 ? `Mejora ${by} en su puesto` : 'No mejora a tu titular'}</small></button></li>; })}</ul></>;
    }
    return <>
        <p className={k.top}>Cada sobre trae {CARDS} jugadores de clubes reales y te quedás con uno. {STAR} de cada 100 traen una figura.</p>
        <ul className={m.packs}>{PACKS.map((q) => { const r = packRange(q.id, base), own = ut.own[q.id], why = packBlock(c, q.id); return <li key={q.id} data-p={q.id}><i aria-hidden="true" /><strong>{q.label}{own > 0 && ` · tenés ${own}`}</strong><small>De {r.from} a {r.to}. La figura, hasta {r.star}.</small><button type="button" className={own > 0 ? s.go : s.alt} disabled={!!why} onClick={() => onChange(openPack(c, q.id))}>{why ?? (own > 0 ? 'Abrir' : `Comprar por ${packCost(q.id, base)}`)}</button></li>; })}</ul>
        <p className={s.note}>Compraste {ut.bought} de {MAX_PACKS} esta temporada. Los demás se ganan: con el desafío semanal, ascendiendo o terminando arriba. Son créditos del juego, no plata.</p>
        <p className={s.note}>Álbum: {ut.album.length} {ut.album.length === 1 ? 'club' : 'clubes'}. {ALBUM_STEP - (ut.album.length % ALBUM_STEP)} más y ganás un sobre de oro.</p>
    </>;
}
