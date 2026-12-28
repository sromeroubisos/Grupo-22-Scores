/*
 * El álbum del club: las cartas que se guardan de recuerdo. Cada una queda como estaba ese día —valoración, cara, colores y
 * lo que llevaba hecho— aunque después el jugador cambie, se venda o se retire. No pesa en nada: es memoria. Puro.
 */
import { SKILL_KEYS, type Kit, type Player } from '../data/model.ts';

export type Titulo = 'nada' | 'idolo' | 'casa' | 'capitan' | 'record' | 'ascenso' | 'leyenda';
/** Los títulos que se le pueden poner, en el orden en que se ofrecen. */
export const TITULOS: { id: Titulo; label: string }[] = [
    { id: 'nada', label: 'Sin título' }, { id: 'idolo', label: 'Ídolo del club' }, { id: 'casa', label: 'De la casa' }, { id: 'capitan', label: 'Capitán' },
    { id: 'record', label: 'Récord del club' }, { id: 'ascenso', label: 'Héroe del ascenso' }, { id: 'leyenda', label: 'Leyenda del club' },
];
/** `p`: el jugador, en la escala que se muestra. `n`: la temporada. `yrs`, `pj` y `g`: lo que llevaba en el club. */
export interface Recuerdo { p: Player; k: Kit; t: Titulo; n: number; yrs: number; pj: number; g: number }
/** Cuántas cartas entran. La partida se guarda entera en el dispositivo y en la cuenta. */
export const MAX_ALBUM = 40;

/** El jugador como queda en la carta: sin lo que es solo de ese día. */
export function congelar(p: Player): Player {
    const q: Player = { ...p, sk: { ...p.sk }, look: { ...p.look }, energy: 100, inj: 0, pj: 0, goals: 0 };
    delete q.ban; delete q.sel; delete q.min; delete q.caps;
    return q;
}
export const enAlbum = (l: Recuerdo[] | undefined, id: string) => l?.find((q) => q.p.id === id);
/** Guarda una carta. Si ya estaba, la pone al día en su lugar. Sin espacio, queda como estaba. */
export function pegar(l: Recuerdo[] | undefined, q: Recuerdo): Recuerdo[] {
    const all = l ?? [], i = all.findIndex((x) => x.p.id === q.p.id);
    return i >= 0 ? all.map((x, k) => (k === i ? q : x)) : all.length >= MAX_ALBUM ? all : [...all, q];
}
/** Si se puede abrir: lo que viene en una copia de seguridad no se da por bueno. */
export function soundAlbum(l: unknown): boolean {
    if (l === undefined) return true;
    const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v), str = (v: unknown) => typeof v === 'string', hex = (v: unknown) => str(v) && /^#[0-9a-f]{6}$/i.test(v as string);
    return Array.isArray(l) && l.length <= MAX_ALBUM && l.every((q: Recuerdo | null) => !!q && TITULOS.some((t) => t.id === q.t) && [q.n, q.yrs, q.pj, q.g].every(num) && hex(q.k?.a) && hex(q.k?.b) && hex(q.k?.shorts)
        && str(q.p?.id) && str(q.p.first) && str(q.p.last) && str(q.p.pos) && num(q.p.age) && num(q.p.pot) && hex(q.p.look?.skin) && hex(q.p.look?.hair) && SKILL_KEYS.every((k) => num(q.p.sk?.[k]) && q.p.sk[k] >= 0 && q.p.sk[k] <= 99));
}
