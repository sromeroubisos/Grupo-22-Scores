/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
import { Fragment } from 'react';
import { POS_LABEL, susPuestos, type Player } from '@/features/primera/data/model';

/** De qué juega: su puesto y los otros en los que rinde, hasta tres. */
export default function Puesto({ p }: { p: Player }) { return <>{susPuestos(p).map((q, i) => <Fragment key={q}>{i > 0 && ' / '}{POS_LABEL[q]}</Fragment>)}</>; }
