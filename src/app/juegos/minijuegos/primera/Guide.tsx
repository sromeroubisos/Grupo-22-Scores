/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
import type { Sport } from '@/features/primera/data/model';
import { GUIDE, type Chapter } from './guideText';
import m from './modes.module.css';

/** Un capítulo del tutorial: tarjetas cortas, una idea en cada una. */
export default function Guide({ sport, chapter }: { sport: Sport; chapter: Chapter }) {
    return <ul className={m.guide}>{GUIDE[chapter](sport).map(([t, d]) => <li key={t}><strong>{t}</strong><p>{d}</p></li>)}</ul>;
}
