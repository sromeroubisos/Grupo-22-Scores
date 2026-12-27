/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import type { Club, Gender, Sport } from '@/features/primera/data/model';
import { Sheet } from './menu';
import { TeamPicker } from './QuickMatch';
import { Crest } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

/** El botón que muestra el clásico elegido y abre la lista. */
export function ClasicoBtn({ club, onOpen }: { club?: Club; onOpen: () => void }) {
    return <button type="button" className={club ? m.crestBtn : s.alt} onClick={onOpen}>{club ? <><Crest id={club.id} name={club.name} kit={club.kit} size={40} /><span>Clásico: {club.name}</span></> : 'Elegir un clásico'}</button>;
}
/** Contra quién es el clásico de un club propio. `self`: el que se está armando, que no se ofrece. */
export function ClasicoSheet({ sport, gender, own, value, self, among, onPick, onClose }: { sport: Sport; gender: Gender; own: Club[]; value?: string; self?: string; /** Los del torneo, que van primero. */ among?: string[]; onPick: (id: string | undefined) => void; onClose: () => void }) {
    return <Sheet wide title="El clásico" onClose={onClose}><p className={s.note}>En el partido rápido te toca de entrada. En tu club se juega cuando compartan división o se crucen en una copa, y pesa más en la hinchada.</p>
        {value && <button type="button" className={s.alt} onClick={() => onPick(undefined)}>Sacar el clásico</button>}
        <TeamPicker sport={sport} gender={gender} own={own.filter((q) => q.id !== self)} skip="sel" among={among} value={value} onPick={(q) => onPick(q.id)} /></Sheet>;
}
