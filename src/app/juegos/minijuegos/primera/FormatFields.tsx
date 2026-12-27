/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { Sport } from '@/features/primera/data/model';
import type { Cut, Laps } from '@/features/primera/season/custom';
import { cutFor, FORM_CUTS as CUT, FORM_RULES as RULES, nexts, tabled, thirdFits, titleSize, type Form } from '@/features/primera/season/forma';
import { consolation, plate } from '@/features/primera/season/formato';
import { Stepper } from './menu';
import s from './game.module.css';

const yes = [{ id: 'no', label: 'No' }, { id: 'si', label: 'Sí' }];

/** El formato con flechas. Solo muestra lo que tiene sentido con lo ya elegido. */
export default function FormatFields({ sport, form, teams, onChange }: { sport: Sport; form: Form; teams: number; onChange: (f: Form) => void }) {
    const f = { ...form, playoff: cutFor(form.playoff, titleSize(form.next, teams, form.zones)) }, next = f.next ?? 0;
    const put = (p: Partial<Form>) => {
        const q = { ...f, ...p, own: f.own && (p.zones ?? f.zones) === f.zones && (p.next ?? next) === next };
        // La media rueda y la segunda fase de un torneo son de esas zonas: si cambian, se arman de nuevo.
        if (q.part && (p.legs !== undefined || q.zones !== f.zones)) { delete q.part; q.legs = q.legs || 1; }
        if (q.next && (!nexts(teams, q.zones).includes(q.next) && (q.next > 0 || q.zones !== f.zones))) delete q.next;
        if (!tabled(q)) delete q.next;
        if (q.next === 2 && !q.playoff) q.playoff = 4;
        q.playoff = cutFor(q.playoff, titleSize(q.next, teams, q.zones));
        if (q.zones > 1 && !q.playoff && !q.own && !q.next) q.playoff = 4; if (q.zones < 2 || (q.cross < 0 && q.zones !== f.zones)) q.cross = 0; if (q.zones > 1 && !q.legs && !q.cross && !q.part) q.cross = Math.floor(teams / q.zones); onChange(q);
    };
    const table = tabled(f), cut = CUT.filter(([v]) => v <= titleSize(next, teams, f.zones) && (v || f.own || (next ? next !== 2 : f.zones < 2))).map(([v, label]): [Cut, string] => [v, v || !f.own ? label : 'Como fue']), size = table ? f.playoff : teams, spare = next ? 0 : table ? consolation(teams - size, size, 3).length : plate(teams) ? 1 : 0, zones = [...new Set([1, 2, 3, 4, 5, 6, 8, f.zones])].sort((a, b) => a - b).filter((z) => z === 1 || z === f.zones || teams / z >= 3), after = [...(next < 0 ? [-1] : []), ...nexts(teams, f.zones)], row = Math.floor(teams / f.zones);
    return <>
        <div className={s.prefs} data-form>
            <Stepper label="Formato" value={f.part ? 'media' : String(f.legs)} onChange={(v) => put({ legs: Number(v) as Laps })} options={[...(f.part ? [{ id: 'media', label: 'Media rueda' }] : []), { id: '1', label: 'Una rueda' }, { id: '2', label: 'Ida y vuelta' }, { id: '3', label: 'Tres ruedas' }, { id: '0', label: f.zones > 1 ? 'Solo entre zonas' : 'Copa directa' }]} />
            {table && zones.length > 1 && <Stepper label="Zonas" value={String(f.zones)} onChange={(v) => put({ zones: Number(v) })} options={zones.map((z) => ({ id: String(z), label: z === 1 ? 'Una tabla' : `${z} zonas` }))} />}
            {table && f.zones > 1 && <Stepper label="Contra las otras zonas" value={String(Math.min(f.cross, row))} onChange={(v) => put({ cross: Number(v) })} options={[...(f.cross < 0 ? [{ id: '-1', label: 'Como fue' }] : []), ...Array.from({ length: row + 1 }, (_, i) => ({ id: String(i), label: !i ? 'No juegan' : i === row ? 'Contra todos' : i === 1 ? 'Un partido' : `${i} partidos` })).slice(f.legs ? 0 : 1)]} />}
            {table && after.length > 1 && <Stepper label="Segunda fase" value={String(next)} onChange={(v) => put({ next: Number(v) })} options={after.map((v) => ({ id: String(v), label: v < 0 ? 'Como fue' : ['No hay', 'Campeonato y permanencia', 'Dos zonas cruzadas'][v] }))} />}
            {table && <Stepper label="Playoffs" value={String(f.playoff)} onChange={(v) => put({ playoff: Number(v) as Cut })} options={cut.map(([v, label]) => ({ id: String(v), label }))} />}
            {thirdFits(f, size) && <Stepper label="Tercer puesto" value={f.third ? 'si' : 'no'} onChange={(v) => put({ third: v === 'si' })} options={yes} />}
            {size > 1 && spare > 0 && <Stepper label="Copas de consuelo" value={String(Math.min(f.cups, spare))} onChange={(v) => put({ cups: Number(v) })} options={['Ninguna', 'De Plata', 'Plata y Bronce', 'Tres copas'].slice(0, spare + 1).map((label, i) => ({ id: String(i), label }))} />}
        </div>
        <h3>Reglas</h3>
        <div className={s.prefs} data-form>
            {table && <Stepper label="Puntos" value={f.rule} onChange={(v) => put({ rule: v })} options={RULES[sport].map(([id, label]) => ({ id, label }))} />}
            {sport === 'rugby' && <Stepper label="El try vale" value={String(f.tryPts)} onChange={(v) => put({ tryPts: Number(v) as 3 | 4 | 5 })} options={[5, 4, 3].map((v) => ({ id: String(v), label: `${v} puntos` }))} />}
            {sport === 'rugby' && <Stepper label="Jugadores" value={f.seven ? 'si' : 'no'} onChange={(v) => put({ seven: v === 'si' })} options={[{ id: 'no', label: 'Quince' }, { id: 'si', label: 'Seven' }]} />}
        </div>
    </>;
}
