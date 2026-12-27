/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
import { otroPuesto, POS_LABEL, type Player } from '@/features/primera/data/model';

/** Su puesto y, si rinde en otro, los dos. */
export default function Puesto({ p }: { p: Player }) { const q = otroPuesto(p); return q ? <>{POS_LABEL[p.pos]} / {POS_LABEL[q]}</> : <>{POS_LABEL[p.pos]}</>; }
