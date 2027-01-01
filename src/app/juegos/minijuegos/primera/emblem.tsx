/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useRef } from 'react';
import { emblemOf, split, type Emblem } from '@/features/primera/data/emblems';
import type { Torneo } from '@/features/primera/data/marcador';
import { tr } from './idioma/tr';
import { leagueById } from '@/features/primera/data/leagues';
import { drawEmblem } from '@/features/primera/render/emblem';
import { contiName, cupName, divisionName, extraName, type Career, type Next, sharedName } from '@/features/primera/season/club';
import { esTurno } from '@/features/primera/season/comun';

/** El mismo dibujo con el nombre en el idioma de la pantalla. */
export const enIdioma = (e: Emblem): Emblem => { const name = tr(e.name); return name === e.name ? e : { ...e, name, lines: split(name), sub: tr(e.sub) }; };
/** El emblema de una competencia. Siempre va al lado de su nombre, así que no se lee dos veces. */
export function EmblemMark({ emblem, size }: { emblem: Emblem; size: number }) {
    const ref = useRef<HTMLCanvasElement>(null), last = useRef(emblem), dice = tr(emblem.name);
    useEffect(() => { last.current = emblem; });
    useEffect(() => {
        const cv = ref.current!; let on = true; cv.width = cv.height = Math.round(size * Math.min(3, Math.max(2, devicePixelRatio)));
        const draw = () => { const g = cv.getContext('2d'); if (g && on) drawEmblem(g, enIdioma(last.current), cv.width); };
        draw(); void document.fonts.load('900 40px Outfit').catch(() => {}).then(draw);
        return () => { on = false; };
    }, [emblem.key, dice, size]);
    return <canvas ref={ref} aria-hidden="true" style={{ width: size, height: size, flex: 'none' }} />;
}
/** Liga o copa, para el marcador. La reclasificación y el ascenso son de la liga. */
export const torneoDe = (n: Next): Torneo => (['liga', 'reclas', 'ascenso'].includes(n.kind) ? 'liga' : 'copa');
/** El de una división de la carrera: la liga real, o la de Mi Club. */
export function divisionEmblem(c: Career, i: number): Emblem {
    const l = c.real?.tiers[i] ? leagueById(c.sport, c.real.tiers[i].id) : undefined;
    return emblemOf({ sport: c.sport, name: divisionName(i, c), zone: l?.zone ?? (c.real?.noa && i > 3 ? c.real.zone : undefined), tier: Math.max(0, i > 3 && c.real?.noa ? i - 4 : i) });
}
export const nextEmblem = (c: Career, n: Next): Emblem => (n.kind === 'campeones' ? emblemOf({ sport: c.sport, name: extraName(c) }) : n.kind === 'conti' ? emblemOf({ sport: c.sport, name: contiName(c) }) : esTurno(n.kind) ? emblemOf({ sport: c.sport, name: sharedName(c, n.kind) }) : n.kind === 'copa' && !c.real ? emblemOf({ sport: c.sport, name: cupName(c) }) : divisionEmblem(c, c.div));
