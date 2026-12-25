/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import { CLUBS, type Sport } from '@/features/primera/data/model';
import { leerPack, type Pack } from '@/features/primera/data/pack';
import { alCambiar, versionEscudos } from './escudos';
import { instalarLogos, packInstalado, quitarLogos } from './packLogos';
import { Confirm } from './menu';
import { protect } from './storage';
import { Crest } from './ui';
import s from './game.module.css';
import m from './modes.module.css';

const de = (sport: Sport) => CLUBS[sport].filter((c) => c.group !== 'sel');
const cuantos = (sport: Sport, equipos: Record<string, string>) => de(sport).filter((c) => equipos[c.id]).length;

/** Traer un pack de logos desde un archivo, cambiarlo o sacarlo. A la derecha se ve cómo quedan los equipos. */
export default function Logos({ sport, onBack }: { sport: Sport; onBack: () => void }) {
    useSyncExternalStore(alCambiar, versionEscudos, () => 0);
    const [said, setSaid] = useState(''), [bad, setBad] = useState(''), [busy, setBusy] = useState(false), [ask, setAsk] = useState<Pack | 'quitar' | null>(null), file = useRef<HTMLInputElement>(null);
    const hay = packInstalado(), show = de(sport).filter((c) => !hay || hay.equipos[c.id]).sort((a, b) => b.level - a.level || (a.id < b.id ? -1 : 1)).filter((c, i, l) => l.findIndex((q) => q.name === c.name) === i).slice(0, 24);
    const put = async (p: Pack) => {
        setAsk(null); setBusy(true); const ok = await instalarLogos(p, sport); setBusy(false);
        if (!ok) { setBad('No queda lugar en este dispositivo para guardar el pack.'); return; }
        void protect(); setSaid(p.malos ? `Pack listo. ${p.malos} imágenes no son PNG de 500 × 500 y quedaron afuera.` : 'Pack listo.');
    };
    const pick = async (f: File | undefined) => {
        if (!f) return; setBad(''); setSaid(''); setBusy(true);
        const all = new Set([...de('rugby'), ...de('hockey')].map((c) => c.id)), r = await leerPack(f, (id) => all.has(id)); setBusy(false);
        if (r.ok === false) setBad(r.why); else if (packInstalado()) setAsk(r.pack); else await put(r.pack);
    };
    return <section className={s.quick}>
        <header className={s.bar}><button type="button" className={s.back} onClick={onBack}>Volver</button><h2>Pack de logos</h2></header>
        <div className={s.setup}>
            {hay ? <><h3 translate={hay.nombre ? 'no' : undefined}>{hay.nombre || 'Tu pack'}</h3><p className={m.logosHas}>Con logo: {cuantos('rugby', hay.equipos)} equipos de rugby y {cuantos('hockey', hay.equipos)} de hockey.</p></>
                : <p className={m.logosHas}>Cambiá los escudos del juego por los logos que quieras. Es un archivo .zip con un PNG de 500 × 500 por equipo.</p>}
            <div className={s.actions}><button type="button" className={hay ? s.alt : s.go} disabled={busy} onClick={() => file.current?.click()}>{busy ? 'Abriendo el pack' : hay ? 'Cambiar el pack' : 'Elegir el archivo'}</button>{hay && <button type="button" className={s.alt} disabled={busy} onClick={() => setAsk('quitar')}>Quitar el pack</button>}
                <input ref={file} type="file" accept=".zip,application/zip" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></div>
            <p role="alert" className={m.bad}>{bad}</p><p role="status" className={s.done}>{said}</p>
            <p className={s.note}>El equipo que no está en el pack sigue con su escudo. Los logos quedan solo en este dispositivo.</p>
        </div>
        <div className={m.logos} aria-hidden="true">{show.map((c) => <Crest key={c.id} id={c.id} name={c.name} kit={c.kit} size={64} />)}</div>
        {ask === 'quitar' && <Confirm title="Quitar el pack" text="Todos los equipos vuelven al escudo del juego. Para usarlo de nuevo vas a necesitar el archivo." yes="Quitarlo" danger onYes={() => { setAsk(null); setSaid(''); void quitarLogos().then((ok) => { if (!ok) setBad('No se pudo quitar el pack.'); }); }} onClose={() => setAsk(null)} />}
        {ask && ask !== 'quitar' && <Confirm title="Cambiar el pack" text="El que tenés puesto se borra y queda el nuevo." yes="Cambiarlo" danger onYes={() => void put(ask)} onClose={() => setAsk(null)} />}
    </section>;
}
