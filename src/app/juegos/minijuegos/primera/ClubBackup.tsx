/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useRef, useState } from 'react';
import type { Sport } from '@/features/primera/data/model';
import { packCareer, unpackCareer } from '@/features/primera/season/backup';
import { divisionName, type Career } from '@/features/primera/season/club';
import { oldCopy, protect } from './storage';
import s from './game.module.css';
import m from './modes.module.css';

/** Guardar el club en un archivo o como texto, y traerlo de vuelta. Sin cuenta y sin servidor. */
export default function ClubBackup({ sport, career: c, real, onImport }: { /** Desde el Modo carrera. */ real?: boolean; sport: Sport; career: Career | null; onImport: (c: Career) => void }) {
    const [said, setSaid] = useState(''), [bad, setBad] = useState(''), [open, setOpen] = useState(false), [text, setText] = useState(''), [found, setFound] = useState<Career | null>(null), [shown, setShown] = useState('');
    const file = useRef<HTMLInputElement>(null);
    const safe = async () => { const ok = await protect(); return ok ? ' Además, este navegador va a cuidar la partida.' : ''; };
    const download = async () => {
        const url = URL.createObjectURL(new Blob([packCareer(c!)], { type: 'text/plain' })), a = document.createElement('a');
        a.href = url; a.download = `${c!.you.name.normalize('NFD').replace(/[^\w]+/g, '-').toLowerCase()}-${sport}-temporada-${c!.season}.txt`;
        document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000);
        setSaid(`Se guardó un archivo con tu club.${await safe()}`);
    };
    const copy = async () => {
        const t = packCareer(c!);
        try { await navigator.clipboard.writeText(t); setShown(''); setSaid(`Copiaste el código. Pegalo en un mensaje o en una nota.${await safe()}`); } catch { setShown(t); setSaid('No se pudo copiar solo. Seleccioná el código y copialo.'); }
    };
    const check = (t: string) => { const r = unpackCareer(t, sport); setSaid(''); const q = r.ok ? r.career : null, wrong = !!q && !real && !q.ut; setFound(q && !wrong ? (real ? { ...q, ut: null } : q) : null); setBad(r.ok === false ? r.why : wrong ? 'Es una copia del Modo carrera. Traela desde ahí.' : ''); };
    const pick = async (f: File | undefined) => {
        if (!f) return;
        if (f.size > 3_000_000) { setFound(null); setBad('El archivo es demasiado grande para ser una copia del club.'); return; }
        try { check(await f.text()); } catch { setFound(null); setBad('No se pudo leer el archivo.'); }
    };
    return <div className={m.backup}>
        <p className={s.note}>{c ? 'La partida vive en este navegador. Con una copia la recuperás si se borra o la llevás a otro dispositivo.' : '¿Ya tenías un club? Traelo con su archivo o su código.'}</p>
        <div className={s.actions}>
            {c && <><button type="button" className={s.alt} onClick={download}>Guardar en un archivo</button><button type="button" className={s.alt} onClick={copy}>Copiar el código</button></>}
            <button type="button" className={s.alt} aria-expanded={open} onClick={() => { setOpen((v) => !v); setFound(null); setBad(''); }}>Importar un club</button>
            {c?.even && !real && <button type="button" className={s.alt} onClick={() => { const t = oldCopy(sport); if (t) check(t); else { setFound(null); setBad('En este dispositivo no hay una copia de antes del cambio.'); } }}>Ver la copia de antes del cambio</button>}
        </div>
        {shown && <label>Código del club<textarea readOnly rows={3} value={shown} onFocus={(e) => e.target.select()} /></label>}
        {open && <div className={m.backup}>
            <div className={s.actions}><button type="button" className={s.alt} onClick={() => file.current?.click()}>Elegir el archivo</button><input ref={file} type="file" accept=".txt,text/plain" hidden onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }} /></div>
            <label>O pegá el código<textarea rows={3} value={text} spellCheck={false} onChange={(e) => { setText(e.target.value); setFound(null); setBad(''); }} /></label>
            <button type="button" className={s.alt} disabled={!text.trim()} onClick={() => check(text)}>{text.trim() ? 'Revisar el código' : 'Pegá un código para revisarlo'}</button>
        </div>}
        <p role="alert" className={m.bad}>{bad}</p>
        {found && <div className={s.ask}><h3>{found.you.name}</h3><p>{divisionName(found.div, found)}, temporada {found.season}. {found.credits} créditos y {found.squad.length} jugadores.</p>
            <div className={s.actions}><button type="button" className={c ? s.danger : s.go} onClick={() => { onImport(found); setFound(null); setOpen(false); setText(''); setSaid(`${found.you.name} está de vuelta.`); void protect(); }}>{c ? `Reemplazar a ${c.you.name}` : 'Traer este club'}</button><button type="button" className={s.alt} onClick={() => setFound(null)}>Cancelar</button></div></div>}
        <p role="status" className={s.done}>{said}</p>
    </div>;
}
