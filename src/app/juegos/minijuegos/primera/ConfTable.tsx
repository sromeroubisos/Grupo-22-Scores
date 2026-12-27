/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { ComponentProps } from 'react';
import type { Conf } from '@/features/primera/data/eras';
import { Table } from './ui';
import s from './game.module.css';

/** La tabla de una liga. Donde cada conferencia va por su lado, una tabla para cada una; si no, una sola que dice de cuál es cada club. */
export default function ConfTable({ conf, rows, zone, ...rest }: Omit<ComponentProps<typeof Table>, 'group'> & { conf?: Pick<Conf, 'names' | 'of' | 'mode'> | null }) {
    if (conf?.mode !== 'grupos') return <Table {...rest} rows={rows} zone={zone} group={conf ? (id) => conf.names[conf.of.findIndex((z) => z.includes(id))] : undefined} />;
    return <div className={`${s.stack} ${s.confs}`}>{conf.of.map((z, i) => <div key={conf.names[i]}><h3>{conf.names[i]}</h3><Table {...rest} rows={rows.filter((r) => z.includes(r.id))} zone={(r) => zone(r, rows.indexOf(r))} /></div>)}</div>;
}
