/* Las perillas de la táctica: las mismas en la semana y desde el banco. */
import type { Sport, Tactics } from '@/features/primera/data/model';

export const DIALS: { k: Exclude<keyof Tactics, 'formation' | 'jugadas' | 'propias' | 'defensa'>; label: Record<Sport, string>; lo: string; hi: string }[] = [
    { k: 'ancho', label: { rugby: 'Ancho del ataque', hockey: 'Ancho del ataque' }, lo: 'Cerrado', hi: 'A las bandas' },
    { k: 'ritmo', label: { rugby: 'Ritmo', hockey: 'Ritmo' }, lo: 'Pausado', hi: 'A mil' },
    { k: 'presion', label: { rugby: 'Subida de la defensa', hockey: 'Presión' }, lo: 'Esperar', hi: 'Salir a buscar' },
    { k: 'pie', label: { rugby: 'Juego de pie', hockey: 'Juego largo' }, lo: 'Poco', hi: 'Mucho' },
];
