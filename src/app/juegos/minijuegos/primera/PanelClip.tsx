/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
'use client';

import { useEffect, useState } from 'react';
import { bajar, compartir } from './placa';
import s from './match.module.css';
import t from './clip.module.css';

export interface Video { blob: Blob; url: string; nombre: string; /** Está en H.264, que es lo que abren todos. */ comun: boolean }
/** El video ya está: se mira y se manda. */
export default function PanelClip({ v, onDone }: { v: Video | null; onDone: () => void }) {
    const [que, setQue] = useState('');
    const [manda] = useState(() => { try { return !!v && !!navigator.canShare?.({ files: [new File([v.blob], v.nombre, { type: v.blob.type })] }); } catch { return false; } });
    useEffect(() => () => { if (v) setTimeout(() => URL.revokeObjectURL(v.url), 60_000); }, [v]);
    if (!v) return <><h2>No se pudo hacer el video</h2><p>Este dispositivo no pudo grabar la jugada. Probá con el navegador actualizado.</p><div className={s.row}><button type="button" className={s.main} data-first onClick={onDone}>Volver</button></div></>;
    return <div className={t.dos}>
        <video className={t.video} src={v.url} autoPlay loop muted playsInline controls />
        <div><h2>Tu video está listo</h2>{!v.comun && <p>Este navegador no graba en el formato más común. WhatsApp e Instagram pueden no aceptarlo.</p>}
            <div className={t.botones}>{manda && <button type="button" className={s.main} data-first onClick={() => { void compartir(v.blob, v.nombre, 'Primera').then((r) => setQue(r === 'enviada' ? 'Listo, compartido.' : r === 'guardada' ? 'Quedó en tus descargas.' : '')); }}>Compartir</button>}
                <button type="button" className={manda ? undefined : s.main} onClick={() => { bajar(v.blob, v.nombre); setQue('Quedó en tus descargas.'); }}>Guardar en el dispositivo</button><button type="button" onClick={onDone}>Volver</button></div>
            <p role="status">{que}</p></div>
    </div>;
}
