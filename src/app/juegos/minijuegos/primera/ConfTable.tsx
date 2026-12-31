/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useState, type ComponentProps } from 'react';
import type { Conf } from '@/features/primera/data/eras';
import { Stepper } from './menu';
import { Radio, Table } from './ui';
import s from './game.module.css';

/** La tabla de una liga. Con conferencias se elige cuál se mira, la propia de entrada, y al final está la general. Si cuentan solo los puntos, es una sola que dice de cuál es cada club. */
export default function ConfTable({ conf, rows, zone, ...rest }: Omit<ComponentProps<typeof Table>, 'group'> & { conf?: Pick<Conf, 'names' | 'of' | 'mode'> | null }) {
    const mia = conf ? Math.max(0, conf.of.findIndex((z) => rest.mine.some((id) => z.includes(id)))) : 0, [ver, setVer] = useState(String(mia)), una = !conf || conf.mode === 'general', z = una || ver === 'general' ? undefined : conf.of[Number(ver)] ?? conf.of[0];
    const de = conf ? (id: string) => conf.names[conf.of.findIndex((q) => q.includes(id))] : undefined;
    if (una) return <Table {...rest} rows={rows} zone={zone} group={de} />;
    // La general va por puntos; qué se juega cada uno sale de su lugar en la conferencia.
    const shown = z ? rows.filter((r) => z.includes(r.id)) : conf.mode === 'grupos' ? rows.slice().sort((a, b) => b.pts - a.pts || (b.pf - b.pc) - (a.pf - a.pc)) : rows;
    const options = [...conf.names.map((label, i) => ({ id: String(i), label })), { id: 'general', label: 'General' }], q = { value: ver, onChange: setVer, options };
    // Con muchos grupos, una solapa para cada uno no entra en el celular.
    return <div className={s.general}>{options.length > 5 ? <Stepper label="Grupo" {...q} /> : <Radio label="Qué ver" {...q} />}
        <Table {...rest} rows={shown} zone={(r) => zone(r, rows.indexOf(r))} group={z ? undefined : de} /></div>;
}
