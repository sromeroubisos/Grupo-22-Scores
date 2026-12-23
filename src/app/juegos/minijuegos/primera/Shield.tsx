'use client';

import { useEffect, useRef, useState } from 'react';
import { badgeOf, FIELDS, SHAPES, suggest, SYMBOLS, TONES, TOPS, type Badge } from '@/features/primera/data/badges';
import type { Kit } from '@/features/primera/data/model';
import { drawBadge } from '@/features/primera/render/badge';
import { Stepper } from './menu';
import s from './game.module.css';
import m from './modes.module.css';

/** El escudo de un club. Siempre va al lado de su nombre, así que no se lee dos veces. */
export function Shield({ name, kit, size, big }: { name: string; kit: Kit; size: number; /** Se estira al lugar que tenga. */ big?: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null), q = badgeOf(name, kit), last = useRef(q);
    useEffect(() => { last.current = q; });
    useEffect(() => {
        const cv = ref.current!; let on = true; cv.width = cv.height = Math.round(size * Math.min(3, Math.max(2, devicePixelRatio)));
        const rugby = cv.closest<HTMLElement>('[data-sport]')?.dataset.sport !== 'hockey';
        const draw = () => { const g = cv.getContext('2d'); if (g && on) drawBadge(g, last.current, cv.width, rugby); };
        draw(); void document.fonts.load('900 40px Outfit').catch(() => {}).then(draw);
        return () => { on = false; };
    }, [q.key, size]);
    return <canvas ref={ref} aria-hidden="true" className={m.shield} style={big ? undefined : { width: size, height: size }} />;
}

/** Armar el escudo eligiendo de listas: los colores son los de la camiseta y cualquier combinación queda bien. */
export function BadgeEditor({ name, kit, onChange }: { name: string; kit: Kit; onChange: (k: Kit) => void }) {
    const [n, setN] = useState(0), q = badgeOf(name, kit), text = kit.badge?.text;
    const put = (p: Partial<Badge>) => onChange({ ...kit, badge: { shape: q.shape, field: q.field, symbol: q.symbol, top: q.top, tone: q.tone, ...(text ? { text } : {}), ...p } });
    return <div className={m.badge}>
        <div><Shield name={name} kit={kit} size={190} /><button type="button" className={s.alt} onClick={() => { setN(n + 1); put(suggest(name, kit, n + 1)); }}>Proponer otro</button></div>
        <div>
            <div className={m.shapes} role="radiogroup" aria-label="Forma">{SHAPES.map((o) => <button key={o.id} type="button" role="radio" aria-checked={q.shape === o.id} aria-label={o.label} title={o.label} onClick={() => put({ shape: o.id })}>
                <Shield name={name} kit={{ ...kit, badge: { shape: o.id, field: q.field, symbol: q.symbol, top: q.top, tone: q.tone, ...(text ? { text } : {}) } }} size={40} /></button>)}</div>
            <Stepper label="Fondo" value={q.field} options={[...FIELDS]} onChange={(v) => put({ field: v as Badge['field'] })} />
            <Stepper label="Símbolo" value={q.symbol} options={[...SYMBOLS]} onChange={(v) => put({ symbol: v as Badge['symbol'] })} />
            <Stepper label="Arriba" value={q.top} options={TOPS.filter((t) => t.id !== 'sigla' || q.symbol !== 'sigla')} onChange={(v) => put({ top: v as Badge['top'] })} />
            <Stepper label="Colores" value={q.tone} options={[...TONES]} onChange={(v) => put({ tone: v as Badge['tone'] })} />
        </div>
    </div>;
}
