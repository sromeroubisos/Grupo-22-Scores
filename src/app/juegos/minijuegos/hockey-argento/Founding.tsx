'use client';

/* El primer paso de Mi Club: nombre, colores y dibujo de la camiseta. */
import { useState } from 'react';
import type { Founding as Founded } from './club';
import { Choice, Sprite } from './piezas';
import { makeTeam, type Gender } from './teams';
import type { Pattern } from '../rugby-seven/sprites';
import styles from './hockey.module.css';

const COLORS: [string, string][] = [
    ['#c8102e', 'Rojo'], ['#ef7d1a', 'Naranja'], ['#f0c419', 'Amarillo'], ['#0e7a46', 'Verde'], ['#7cc6ec', 'Celeste'], ['#1f4fa0', 'Azul'], ['#1b2848', 'Azul marino'], ['#6b3fa0', 'Violeta'], ['#f4f4f4', 'Blanco'], ['#26262b', 'Negro'],
];
const PATTERNS: { id: Pattern; label: string }[] = [{ id: 'liso', label: 'Lisa' }, { id: 'aros', label: 'Aros' }, { id: 'banda', label: 'Banda' }, { id: 'bastones', label: 'Bastones' }, { id: 'cuartos', label: 'Cuartos' }];
const FIRST = ['Atlético', 'Hockey Club', 'Deportivo', 'Social', 'Unión'];
const LAST = ['del Bajo', 'La Ribera', 'Los Teros', 'El Ombú', 'del Oeste', 'Las Lomas', 'El Faro', 'Los Aromos'];
const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];

function Colors({ label, value, onChange }: { label: string; value: string; onChange: (c: string) => void }) {
    return (
        <div className={styles.swatches} role="radiogroup" aria-label={label}>
            <span>{label}</span>
            {COLORS.map(([c, name]) => <button key={c} type="button" role="radio" aria-checked={value === c} aria-label={name} style={{ background: c }} onClick={() => onChange(c)} />)}
        </div>
    );
}

export default function Founding({ gender, from, onDone }: { gender: Gender; from: Founded | null; onDone: (f: Founded) => void }) {
    const [name, setName] = useState(() => from?.name ?? `${any(FIRST)} ${any(LAST)}`);
    const [shirt, setShirt] = useState(from?.kit.shirt ?? '#0e7a46');
    const [shirt2, setShirt2] = useState(from?.kit.shirt2 ?? '#f4f4f4');
    const [pattern, setPattern] = useState<Pattern>(from?.kit.pattern ?? 'aros');
    const kit = { shirt, shirt2, shorts: shirt2, socks: shirt, pattern };
    const ok = name.trim().length >= 3;
    return (
        <div className={styles.found}>
            <div className={styles.foundKit}>
                <Sprite team={makeTeam('mc-muestra', name, 'MC', kit, 50, gender)} scale={5} />
                <strong>{name.trim() || 'Sin nombre'}</strong>
            </div>
            <div className={styles.settings}>
                <div className={styles.nameRow}>
                    <input className={styles.nameInput} value={name} maxLength={22} onChange={(e) => setName(e.target.value)} aria-label="Nombre del club" />
                    <button type="button" className={styles.ghost} onClick={() => setName(`${any(FIRST)} ${any(LAST)}`)}>Otro nombre</button>
                </div>
                <Colors label="Camiseta" value={shirt} onChange={setShirt} />
                <Colors label="Segundo" value={shirt2} onChange={setShirt2} />
                <Choice<Pattern> label="Dibujo" value={pattern} options={PATTERNS} onChange={setPattern} />
                {!ok && <p className={styles.note} role="status">Poné un nombre de al menos tres letras para seguir.</p>}
                <button type="button" className={styles.primary} disabled={!ok} onClick={() => onDone({ name: name.trim(), kit, gender })}>Seguir</button>
            </div>
        </div>
    );
}
