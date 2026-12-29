/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
import { conComa } from '@/features/primera/season/clima';
import n from './nota.module.css';

/** El color de un puntaje: rojo, naranja, amarillo, verde, turquesa y, el diez, azul. */
export const colorNota = (v: number) => (v >= 10 ? 'diez' : v >= 9 ? 'nueve' : v >= 7 ? 'bien' : v >= 5 ? 'medio' : v >= 4 ? 'flojo' : 'mal');
/** El puntaje de «Tu jugador», con su color. */
export default function Nota({ v }: { v: number }) { return <span className={n.nota} data-v={colorNota(v)} aria-label={`Puntaje ${conComa(v)}`}>{conComa(v)}</span>; }
