/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { badgeOf, FIELDS, SHAPES, suggest, SYMBOLS, TONES, TOPS, type Badge } from '@/features/primera/data/badges';
import type { Kit } from '@/features/primera/data/model';
import { conImagen, drawBadge } from '@/features/primera/render/badge';
import { alCambiar, cargarEscudos, subirEscudo, versionEscudos } from './escudos';
import { Stepper } from './menu';
import s from './game.module.css';
import m from './modes.module.css';

/** El escudo de un club. Siempre va al lado de su nombre, así que no se lee dos veces. */
export function Shield({ name, kit, size, big }: { name: string; kit: Kit; size: number; /** Se estira al lugar que tenga. */ big?: boolean }) {
    const ref = useRef<HTMLCanvasElement>(null), q = badgeOf(name, kit), last = useRef(q), subidos = useSyncExternalStore(alCambiar, versionEscudos, () => 0);
    const again = q.img ? subidos : 0;
    useEffect(() => { last.current = q; cargarEscudos(); });
    useEffect(() => {
        const cv = ref.current!; let on = true; cv.width = cv.height = Math.round(size * Math.min(3, Math.max(2, devicePixelRatio)));
        const rugby = cv.closest<HTMLElement>('[data-sport]')?.dataset.sport !== 'hockey';
        const draw = () => { const g = cv.getContext('2d'); if (g && on) drawBadge(g, last.current, cv.width, rugby); };
        draw(); void document.fonts.load('900 40px Outfit').catch(() => {}).then(draw); void conImagen(last.current).then(draw);
        return () => { on = false; };
    }, [q.key, size, again]);
    return <canvas ref={ref} aria-hidden="true" className={m.shield} style={big ? undefined : { width: size, height: size }} />;
}

/** Armar el escudo eligiendo de listas: los colores son los de la camiseta y cualquier combinación queda bien. */
export function BadgeEditor({ name, kit, onChange }: { name: string; kit: Kit; onChange: (k: Kit) => void }) {
    const [n, setN] = useState(0), [said, setSaid] = useState(''), file = useRef<HTMLInputElement>(null), q = badgeOf(name, kit), text = kit.badge?.text, own = !!kit.badge?.img;
    const put = (p: Partial<Badge>) => onChange({ ...kit, badge: { shape: q.shape, field: q.field, symbol: q.symbol, top: q.top, tone: q.tone, ...(text ? { text } : {}), ...p } });
    const up = async (f: File | undefined) => { if (!f) return; setSaid('Preparando la imagen'); const r = await subirEscudo(f); if ('error' in r) setSaid(r.error); else { setSaid(''); put({ img: r.id }); } };
    return <div className={m.badge} data-own={own || undefined}>
        <div><Shield name={name} kit={kit} size={190} />{!own && <button type="button" className={s.alt} onClick={() => { setN(n + 1); put(suggest(name, kit, n + 1)); }}>Proponer otro</button>}
            <button type="button" className={s.alt} onClick={() => file.current?.click()}>{own ? 'Subir otra imagen' : 'Subir una imagen'}</button><input ref={file} type="file" accept="image/png" hidden onChange={(e) => { void up(e.target.files?.[0]); e.target.value = ''; }} /></div>
        {own ? <div className={m.badgeOwn}><h3>Escudo subido</h3><p className={s.note}>La imagen queda guardada solo en este dispositivo. No se sube a internet ni entra en la copia de seguridad.</p><button type="button" className={s.alt} onClick={() => put({ img: undefined })}>Volver al escudo armado</button><p className={s.note} role="status">{said}</p></div> : <div>
            {said && <p className={s.note} role="status">{said}</p>}
            <div className={m.shapes} role="radiogroup" aria-label="Forma">{SHAPES.map((o) => <button key={o.id} type="button" role="radio" aria-checked={q.shape === o.id} aria-label={o.label} title={o.label} onClick={() => put({ shape: o.id })}>
                <Shield name={name} kit={{ ...kit, badge: { shape: o.id, field: q.field, symbol: q.symbol, top: q.top, tone: q.tone, ...(text ? { text } : {}) } }} size={40} /></button>)}</div>
            <Stepper label="Fondo" value={q.field} options={[...FIELDS]} onChange={(v) => put({ field: v as Badge['field'] })} />
            <Stepper label="Símbolo" value={q.symbol} options={[...SYMBOLS]} onChange={(v) => put({ symbol: v as Badge['symbol'] })} />
            <Stepper label="Arriba" value={q.top} options={TOPS.filter((t) => t.id !== 'sigla' || q.symbol !== 'sigla')} onChange={(v) => put({ top: v as Badge['top'] })} />
            <Stepper label="Colores" value={q.tone} options={[...TONES]} onChange={(v) => put({ tone: v as Badge['tone'] })} />
            <p className={s.note}>La imagen tiene que ser un PNG de 500 × 500. Queda solo en este dispositivo.</p>
        </div>}
    </div>;
}
