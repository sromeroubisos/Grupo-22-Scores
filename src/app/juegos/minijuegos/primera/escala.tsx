'use client';

import { createContext, useContext, type ReactNode } from 'react';
import { shownLocal } from '@/features/primera/data/scale';

/* En qué escala se leen las valoraciones de lo que está adentro. Sin nada, tal como vienen. */
type Shown = (v: number) => number;
const Ctx = createContext<Shown>(Math.round);
/** Pasa una valoración, una habilidad o un techo al número que se muestra. */
export const useEscala = () => useContext(Ctx);
/** `local`: lo de adentro viene en la escala de los clubes amateurs y se muestra en la mundial. Ver `data/scale.ts`. `see`: otra forma de leerlas, la de un partido (`onPitch`). */
export const Escala = ({ local = false, see, children }: { local?: boolean; see?: Shown; children: ReactNode }) => <Ctx.Provider value={see ?? (local ? shownLocal : Math.round)}>{children}</Ctx.Provider>;
