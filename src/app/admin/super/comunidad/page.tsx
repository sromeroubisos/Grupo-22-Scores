'use client';

import { useCallback, useEffect, useState } from 'react';

import styles from '../page.module.css';

interface Fila {
    id: string;
    kind: 'base' | 'logos';
    sport: 'rugby' | 'hockey' | null;
    title: string;
    state: 'revision' | 'publicado' | 'rechazado';
    why: string | null;
    size: number;
    summary: { clase?: keyof typeof CLASE; clubes?: number; nuevos?: number; divisiones?: number; logos?: number; nombres?: number; muestra?: string[] };
    downloads: number;
    created_at: string;
    autor: { nick: string } | null;
    /** Lo que publicó la casa: no es de ninguna cuenta y sale con esta firma. */
    signed: string | null;
    avisos: { count: number }[];
}

const CLASE = { club: 'Club', jugador: 'Jugador', torneo: 'Torneo', division: 'División', nombres: 'Nombres' } as const;
const ESTADO = { revision: 'En revisión', publicado: 'Publicada', rechazado: 'Rechazada' } as const;
const PILL = { revision: 'pillWarning', publicado: 'pillSuccess', rechazado: 'pillDanger' } as const;
const trae = (q: Fila['summary']) =>
    [
        q.logos && `${q.logos} logos`,
        q.nombres && `${q.nombres} nombres de clubes`,
        q.clubes && `${q.clubes} clubes cambiados`,
        q.nuevos && `${q.nuevos} clubes nuevos`,
        q.divisiones && `${q.divisiones} divisiones`,
    ]
        .filter(Boolean)
        .join(' · ');

/** Lo que la gente quiere compartir en la Comunidad de Primera. Nada se ve en el juego hasta aprobarlo acá. */
export default function ComunidadPage() {
    const [lista, setLista] = useState<Fila[] | null>(null);
    const [error, setError] = useState('');
    const [busy, setBusy] = useState<string | null>(null);
    /** La que se está por rechazar, y el motivo que se escribe. */
    const [no, setNo] = useState<{ id: string; porque: string } | null>(null);

    const cargar = useCallback(async () => {
        try {
            const r = await fetch('/api/admin/super/comunidad', { cache: 'no-store' });
            const d = await r.json();
            if (r.ok) setLista(d.lista);
            else setError(d.error);
        } catch {
            setError('No se pudo leer la Comunidad.');
        }
    }, []);
    useEffect(() => {
        void cargar();
    }, [cargar]);

    const hacer = async (id: string, body: Record<string, string>) => {
        setBusy(id);
        setError('');
        try {
            const r = await fetch('/api/admin/super/comunidad', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, ...body }),
            });
            const d = await r.json();
            if (!r.ok) setError(d.error);
            else if (d.url) window.location.assign(d.url);
            else {
                setNo(null);
                await cargar();
            }
        } catch {
            setError('No se pudo hacer. Probá de nuevo.');
        }
        setBusy(null);
    };

    const tabla = (filas: Fila[]) => (
        <div style={{ overflowX: 'auto' }}>
            <table className={styles.table}>
                <thead>
                    <tr>
                        <th>Publicación</th>
                        <th>Trae</th>
                        <th>Avisos</th>
                        <th>Descargas</th>
                        <th>Estado</th>
                        <th>Acciones</th>
                    </tr>
                </thead>
                <tbody>
                    {filas.map((q) => (
                        <tr key={q.id} className={styles.tableRow}>
                            <td>
                                <strong>{q.title}</strong>
                                <br />
                                {q.signed ? `De la casa, firmado ${q.signed}` : (q.autor?.nick ?? 'Sin nombre')} · {q.kind === 'logos' ? 'Logos' : q.summary.clase ? CLASE[q.summary.clase] : 'Base de datos'} ·{' '}
                                {q.sport === 'hockey' ? 'Hockey' : q.sport === 'rugby' ? 'Rugby' : 'Los dos deportes'}
                            </td>
                            <td>
                                {trae(q.summary)} · {(q.size / 1e6).toLocaleString('es-AR', { maximumFractionDigits: 1 })} MB
                                {q.summary.muestra?.length ? (
                                    <details>
                                        <summary>Ver los nombres</summary>
                                        {q.summary.muestra.join(', ')}
                                    </details>
                                ) : null}
                            </td>
                            <td>{q.avisos[0]?.count ?? 0}</td>
                            <td>{q.downloads.toLocaleString('es-AR')}</td>
                            <td>
                                <span className={`${styles.pill} ${styles[PILL[q.state]] ?? ''}`}>{ESTADO[q.state]}</span>
                                {q.state === 'rechazado' && q.why ? <div>{q.why}</div> : null}
                            </td>
                            <td>
                                {no?.id === q.id ? (
                                    <form
                                        style={{ display: 'grid', gap: 8, minWidth: 220 }}
                                        onSubmit={(e) => {
                                            e.preventDefault();
                                            void hacer(q.id, { hacer: 'rechazar', porque: no.porque });
                                        }}
                                    >
                                        <label>
                                            Motivo, lo lee quien la publicó
                                            <input
                                                autoFocus
                                                maxLength={200}
                                                value={no.porque}
                                                onChange={(e) => setNo({ id: q.id, porque: e.target.value })}
                                                style={{ width: '100%', minHeight: 36, padding: '0 8px' }}
                                            />
                                        </label>
                                        <div style={{ display: 'flex', gap: 8 }}>
                                            <button type="submit" className={styles.actionBtn} disabled={!no.porque.trim() || busy === q.id}>
                                                {no.porque.trim() ? 'Rechazar' : 'Falta el motivo'}
                                            </button>
                                            <button type="button" className={styles.actionBtn} onClick={() => setNo(null)}>
                                                Volver
                                            </button>
                                        </div>
                                    </form>
                                ) : (
                                    <div style={{ display: 'flex', gap: 8, minWidth: 260 }}>
                                        <button type="button" className={styles.actionBtn} disabled={busy === q.id} onClick={() => void hacer(q.id, { hacer: 'ver' })}>
                                            Bajar
                                        </button>
                                        {q.state !== 'publicado' && (
                                            <button type="button" className={styles.actionBtn} disabled={busy === q.id} onClick={() => void hacer(q.id, { hacer: 'aprobar' })}>
                                                Aprobar
                                            </button>
                                        )}
                                        {q.state !== 'rechazado' && (
                                            <button type="button" className={styles.actionBtn} disabled={busy === q.id} onClick={() => setNo({ id: q.id, porque: '' })}>
                                                Rechazar
                                            </button>
                                        )}
                                    </div>
                                )}
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
    const espera = lista?.filter((q) => q.state === 'revision') ?? [];
    const resto = lista?.filter((q) => q.state !== 'revision') ?? [];

    return (
        <>
            <header className={styles.header}>
                <div className={styles.headerLeft}>
                    <h1 className={styles.pageTitle}>Comunidad de Primera</h1>
                    <p className={styles.pageSubtitle}>Bases de datos y logos que publica la gente en el juego</p>
                </div>
            </header>
            <div className={styles.content}>
                {error && <p role="alert">{error}</p>}
                {!lista && !error && <p role="status">Cargando</p>}
                {lista && (
                    <>
                        <section className={styles.section}>
                            <div className={styles.card}>
                                <div className={styles.cardHeader}>
                                    <h2 className={styles.cardTitle}>Para revisar ({espera.length})</h2>
                                </div>
                                {espera.length ? tabla(espera) : <p style={{ padding: 16 }}>No hay nada para revisar.</p>}
                            </div>
                        </section>
                        {resto.length > 0 && (
                            <section className={styles.section}>
                                <div className={styles.card}>
                                    <div className={styles.cardHeader}>
                                        <h2 className={styles.cardTitle}>Ya revisadas</h2>
                                    </div>
                                    {tabla(resto)}
                                </div>
                            </section>
                        )}
                    </>
                )}
            </div>
        </>
    );
}
