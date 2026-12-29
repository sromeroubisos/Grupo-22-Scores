/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useMemo, useState } from 'react';
import { FORMATIONS, ovr, POS_LABEL, slotsOf, type Kit, type MatchTeam, type Sport } from '@/features/primera/data/model';
import type { Result } from '@/features/primera/season/league';
import { idealDe, JOVEN, type Quienes } from '@/features/primera/season/premios';
import { useEscala } from './escala';
import Quince from './Quince';
import { Radio } from './ui';
import s from './game.module.css';
import p from './premios.module.css';

/** El equipo ideal de lo que va del torneo: de la liga, del club o de los más jóvenes. Los propios van en dorado. */
export default function Ideal({ sport, female, results, squad, seed, orden, name, kit, mine }: { sport: Sport; female: boolean; results: Result[]; squad: (id: string) => MatchTeam; seed: number; /** Los clubes, del primero al último. */ orden: string[]; name: (id: string) => string; kit: (id: string) => Kit; mine?: string[] }) {
    const [de, setDe] = useState<Quienes>('liga'), see = useEscala(), slots = slotsOf(sport, FORMATIONS[sport][0].id), own = mine?.length === 1 && results.some((r) => r.h === mine[0] || r.a === mine[0]);
    // Rearmar los planteles es caro: solo cuando se jugó algo nuevo.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    const l = useMemo(() => { const seen = new Map<string, MatchTeam>(), of = (id: string) => { let t = seen.get(id); if (!t) { t = squad(id); seen.set(id, t); } return t; }; return idealDe(sport, results, of, seed, orden, de, mine?.[0])?.map((q) => q && { q, uno: of(q[2]).players.find((x) => x.id === q[0]) }) ?? null; }, [sport, results, seed, de]);
    const n = l?.filter((x) => x && mine?.includes(x.q[2])).length ?? 0;
    return <div className={p.premios}>
        <div className={p.arriba}><Radio label="De quiénes" value={de} onChange={(v) => setDe(v as Quienes)} options={[{ id: 'liga', label: 'De todos' }, ...(own ? [{ id: 'club', label: 'Tu club' }] : []), { id: 'sub21', label: `Sub ${JOVEN}` }]} />{own && de !== 'club' && l && <p className={s.note}>{n === 0 ? 'Todavía no hay nadie de tu club.' : n === 1 ? 'Hay 1 de tu club.' : `Hay ${n} de tu club.`}</p>}</div>
        {l ? <Quince sport={sport} female={female} l={l.map((x, i) => ({ n: i + 1, name: x ? x.q[1] : 'Nadie', sub: x ? name(x.q[2]) : POS_LABEL[slots[i].pos], mio: !!x && !!mine?.includes(x.q[2]), kit: kit(x?.q[2] ?? orden[0]), ...(x?.uno ? { p: x.uno, v: see(ovr(x.uno)) } : {}) }))} /> : <p className={s.note}>Todavía no jugó nadie de esa edad.</p>}
    </div>;
}
