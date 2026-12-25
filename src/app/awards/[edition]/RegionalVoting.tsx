'use client';

// Salida 22 Awards en modo votación: no hay postulaciones. La editorial carga los
// cinco candidatos de cada torneo (los del carrusel) y cada espacio de voto se abre
// a la hora en que sale su carrusel. Antes de abrir, los candidatos no viajan.

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { useAuth } from '@/context/AuthContext';
import { AWARD_SECTIONS, isCategoryOpen, type AwardCategory, type AwardEditionConfig, type AwardSection } from '@/lib/awards/config';
import type { AwardsPublicResult, FinalistView, VoteTally } from '@/lib/server/awards';
import EditionLogo from '../EditionLogo';
import base from '../awards.module.css';
import styles from './regional.module.css';
import { callApi, errorOf } from './AdminPanel';

interface Props {
    config: AwardEditionConfig;
    state: AwardsPublicResult;
    /** La hora del servidor al armar la página: el primer render del navegador usa la misma. */
    serverNow: number;
    /** Cómo van los votos: llega solo si quien mira es super_admin. */
    tally?: VoteTally | null;
}

const TZ = 'America/Argentina/Buenos_Aires';

function dayKey(date: Date): string {
    return new Intl.DateTimeFormat('es-AR', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

/** "hoy 14:15" / "jueves 3, 9:15". Hora argentina fija: servidor y navegador escriben lo mismo. */
function whenLabel(iso: string | undefined, now: number): string {
    if (!iso) return 'pronto';
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return 'pronto';
    const time = new Intl.DateTimeFormat('es-AR', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: false }).format(date);
    const today = new Date(Number.isFinite(now) ? now : Date.now());
    if (dayKey(date) === dayKey(today)) return `hoy ${time}`;
    const day = new Intl.DateTimeFormat('es-AR', { timeZone: TZ, weekday: 'long', day: 'numeric' }).format(date);
    return `${day}, ${time}`;
}

/** "Faltan 25 min" solo el mismo día: más lejos, alcanza con la fecha. */
function countdown(iso: string | undefined, now: number): string | null {
    if (!iso) return null;
    const ms = Date.parse(iso) - now;
    if (!Number.isFinite(ms) || ms <= 0 || ms > 12 * 60 * 60 * 1000) return null;
    const minutes = Math.ceil(ms / 60000);
    if (minutes < 60) return `Faltan ${minutes} min`;
    const hours = Math.floor(minutes / 60);
    const rest = minutes % 60;
    return `Faltan ${hours} h${rest ? ` ${rest} min` : ''}`;
}

function regionName(category: AwardCategory): string {
    return category.name.replace(/^Jugador del año · /, '');
}

function Crest({ logoUrl, name }: { logoUrl: string | null; name: string }) {
    const [broken, setBroken] = useState(false);
    return (
        <span className={styles.crest}>
            {logoUrl && !broken ? (
                // Junto al nombre del club: decorativo.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logoUrl} alt="" loading="lazy" onError={() => setBroken(true)} />
            ) : (
                <span aria-hidden="true">{name.trim().charAt(0).toUpperCase()}</span>
            )}
        </span>
    );
}

// ── Un espacio de voto abierto ────────────────────────────────────────────

function Ballot({
    config,
    category,
    finalists,
    initialVote,
    closed,
    signedIn,
    onNeedLogin,
}: {
    config: AwardEditionConfig;
    category: AwardCategory;
    finalists: FinalistView[];
    initialVote: string | null;
    closed: boolean;
    signedIn: boolean;
    onNeedLogin: () => void;
}) {
    const router = useRouter();
    const [selected, setSelected] = useState<string | null>(initialVote);
    const [saved, setSaved] = useState<string | null>(initialVote);
    const [busy, setBusy] = useState(false);
    const [notice, setNotice] = useState<{ tone: 'ok' | 'bad'; text: string } | null>(null);

    // La terna (los del carrusel) va en filas; los extras (p. ej. el resto del XV ideal),
    // en un desplegable abajo. Se vota igual a uno u otro: un voto por torneo.
    const nominees = finalists.filter((f) => !f.extra);
    const extras = finalists.filter((f) => f.extra && !f.writeIn);
    const myWriteIn = finalists.find((f) => f.writeIn && f.id === saved) ?? null;
    const [writeName, setWriteName] = useState('');
    const [writeClub, setWriteClub] = useState('');
    const writeReady = writeName.trim().length >= 3 && writeClub.trim().length >= 2;
    const chosen = finalists.find((f) => f.id === selected) ?? null;
    const chosenExtra = chosen?.extra ? chosen : null;
    const changed = selected !== saved;
    const focusId = (selected && nominees.some((f) => f.id === selected) ? selected : null) ?? nominees[0]?.id ?? null;
    const extrasId = `aw-extra-${category.slug}`;
    const labelId = `aw-reg-${category.slug}`;

    async function vote() {
        if (!selected || closed) return;
        if (!signedIn) {
            onNeedLogin();
            return;
        }
        setBusy(true);
        setNotice(null);
        const result = await callApi(`/api/awards/${config.slug}/vote`, {
            method: 'POST',
            body: JSON.stringify({ category: category.slug, finalistId: selected }),
        });
        setBusy(false);
        if (!result.ok) {
            if (result.status === 401) onNeedLogin();
            setNotice({ tone: 'bad', text: errorOf(result, 'No se pudo guardar tu voto.') });
            return;
        }
        setSaved(selected);
        setNotice({ tone: 'ok', text: `Votaste a ${chosen?.name ?? ''}. Lo podés cambiar mientras siga abierta.` });
        router.refresh();
    }

    async function voteWriteIn(event: React.FormEvent) {
        event.preventDefault();
        if (!writeReady || closed) return;
        if (!signedIn) {
            onNeedLogin();
            return;
        }
        setBusy(true);
        setNotice(null);
        const result = await callApi(`/api/awards/${config.slug}/vote`, {
            method: 'POST',
            body: JSON.stringify({ category: category.slug, writeIn: { name: writeName.trim(), club: writeClub.trim() } }),
        });
        setBusy(false);
        if (!result.ok) {
            if (result.status === 401) onNeedLogin();
            setNotice({ tone: 'bad', text: errorOf(result, 'No se pudo guardar tu voto.') });
            return;
        }
        const id = (result.data as { finalistId?: string } | null)?.finalistId ?? null;
        setSaved(id);
        setSelected(id);
        setNotice({ tone: 'ok', text: `Votaste a ${writeName.trim()}. Lo podés cambiar mientras siga abierta.` });
        setWriteName('');
        setWriteClub('');
        router.refresh();
    }

    function onArrowKeys(event: React.KeyboardEvent<HTMLDivElement>) {
        const forward = event.key === 'ArrowDown' || event.key === 'ArrowRight';
        const backward = event.key === 'ArrowUp' || event.key === 'ArrowLeft';
        if ((!forward && !backward) || nominees.length === 0 || closed) return;
        event.preventDefault();
        const current = nominees.findIndex((f) => f.id === (selected ?? focusId));
        const index = current < 0 ? 0 : (current + (forward ? 1 : -1) + nominees.length) % nominees.length;
        setSelected(nominees[index].id);
        setNotice(null);
        event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[index]?.focus();
    }

    if (finalists.length === 0) {
        return <p className={styles.quiet}>Los candidatos se están cargando. Volvé en unos minutos.</p>;
    }

    if (closed) {
        // Resultados: el orden y el porcentaje de cada uno.
        // Un extra aparece en los resultados solo si alguien lo votó.
        const ordered = finalists
            .filter((f) => !f.extra || (f.votes ?? 0) > 0)
            .sort((a, b) => (b.votes ?? 0) - (a.votes ?? 0));
        const hasVotes = (ordered[0]?.votes ?? 0) > 0;
        return (
            <ol className={styles.results}>
                {ordered.map((f, i) => (
                    <li key={f.id} data-winner={hasVotes && i === 0}>
                        <Crest logoUrl={f.logoUrl} name={f.clubName ?? f.name} />
                        <span className={styles.resultName}>
                            <b>{f.name}</b>
                            <small data-idioma-tipo="puesto">{[f.note, f.clubName].filter(Boolean).join(' · ')}</small>
                            <i className={styles.meter}><i style={{ width: `${f.percent ?? 0}%` }} /></i>
                        </span>
                        <strong>{f.percent ?? 0}%</strong>
                    </li>
                ))}
            </ol>
        );
    }

    return (
        <>
            <div className={styles.cands} role="radiogroup" aria-labelledby={labelId} onKeyDown={onArrowKeys}>
                {nominees.map((f) => {
                    const on = selected === f.id;
                    return (
                        <button
                            key={f.id}
                            type="button"
                            role="radio"
                            aria-checked={on}
                            tabIndex={f.id === focusId ? 0 : -1}
                            className={styles.cand}
                            onClick={() => { setSelected(f.id); setNotice(null); }}
                        >
                            <Crest logoUrl={f.logoUrl} name={f.clubName ?? f.name} />
                            <span className={styles.candText}>
                                <b className={styles.name}>{f.name}</b>
                                <span className={styles.meta} data-idioma-tipo="puesto">
                                    {[f.note, f.clubName].filter(Boolean).join(' · ')}
                                    {saved === f.id ? <em className={styles.mine}>Tu voto</em> : null}
                                </span>
                            </span>
                            <span className={styles.check} aria-hidden="true" />
                        </button>
                    );
                })}
            </div>
            {extras.length > 0 ? (
                <div className={styles.extra} data-on={Boolean(chosenExtra)}>
                    <label htmlFor={extrasId} className={styles.extraLabel}>
                        {category.extras?.label ?? '¿Otro del XV ideal?'}
                        {chosenExtra && saved === chosenExtra.id ? <em className={styles.mine}>Tu voto</em> : null}
                    </label>
                    <select
                        id={extrasId}
                        className={styles.extraSelect}
                        value={chosenExtra?.id ?? ''}
                        onChange={(event) => { setSelected(event.target.value || saved); setNotice(null); }}
                    >
                        <option value="">{category.extras?.placeholder ?? 'Elegí un jugador que no está en la terna'}</option>
                        {extras.map((f) => (
                            <option key={f.id} value={f.id}>
                                {f.name} — {[f.note, f.clubName].filter(Boolean).join(' · ')}
                            </option>
                        ))}
                    </select>
                </div>
            ) : null}
            {category.writeIn ? (
                <form className={styles.extra} onSubmit={voteWriteIn} aria-label="Postular a otro entrenador">
                    <p className={styles.extraLabel}>
                        ¿Tu entrenador no está? Postulalo y votalo
                        {myWriteIn ? <em className={styles.mine}>Tu voto: {myWriteIn.name} · {myWriteIn.clubName}</em> : null}
                    </p>
                    <input
                        className={styles.writeInput}
                        aria-label="Nombre del entrenador"
                        placeholder="Nombre del entrenador"
                        maxLength={80}
                        value={writeName}
                        onChange={(event) => setWriteName(event.target.value)}
                    />
                    <input
                        className={styles.writeInput}
                        aria-label="Club del entrenador"
                        placeholder="Club"
                        maxLength={80}
                        value={writeClub}
                        onChange={(event) => setWriteClub(event.target.value)}
                    />
                    <button type="submit" className={`${base.btn} ${styles.voteBtn}`} disabled={!writeReady || busy}>
                        {busy ? 'Guardando…' : writeReady ? 'Votar a este entrenador' : 'Completá nombre y club'}
                    </button>
                </form>
            ) : null}
            <div className={styles.bar}>
                <p className={styles.barMsg} role="status">
                    {notice ? <span data-tone={notice.tone}>{notice.text}</span>
                        : !selected ? 'Tocá un candidato para elegirlo.'
                            : !changed ? `Tu voto: ${chosen?.name ?? ''}.`
                                : `Vas a votar a ${chosen?.name ?? ''}.`}
                </p>
                <button
                    type="button"
                    className={`${base.btn} ${base.btnPrimary} ${styles.voteBtn}`}
                    disabled={!selected || !changed || busy}
                    onClick={vote}
                >
                    {busy ? 'Guardando…' : !signedIn ? 'Entrar y votar' : saved ? 'Cambiar voto' : 'Votar'}
                </button>
            </div>
        </>
    );
}

// ── La página ─────────────────────────────────────────────────────────────

// ── Pestaña "Votos" (solo super_admin) ────────────────────────────────────

const VOTE_TIME = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
});

function voteTime(iso: string | null): string {
    if (!iso) return '';
    const at = Date.parse(iso);
    return Number.isFinite(at) ? VOTE_TIME.format(at) : '';
}

function leaderLine(rows: VoteTally['categories'][number]['rows'], total: number): string {
    if (total === 0) return 'Todavía sin votos';
    const top = rows[0];
    const tied = rows.filter((r) => r.votes === top.votes);
    if (tied.length > 1) return `Empate: ${tied.map((r) => r.name).join(', ')} (${top.votes} c/u)`;
    const lead = top.votes - (rows[1]?.votes ?? 0);
    return `Va ganando ${top.name} · ${top.percent}% · ${lead} ${lead === 1 ? 'voto' : 'votos'} de ventaja`;
}

/** Los candidatos de un torneo con sus votos. Tocar a uno muestra quiénes lo votaron. */
function TallyDialog({
    cat,
    category,
    onClose,
}: {
    cat: VoteTally['categories'][number];
    category: AwardCategory;
    onClose: () => void;
}) {
    const closeRef = useRef<HTMLButtonElement>(null);
    const titleId = `aw-tally-dlg-${cat.category}`;
    const shown = cat.rows.filter((r) => !r.extra || r.votes > 0);
    const silentExtras = cat.rows.length - shown.length;

    useEffect(() => {
        const previous = document.activeElement as HTMLElement | null;
        closeRef.current?.focus();
        const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') onClose(); };
        document.addEventListener('keydown', onKey);
        const overflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKey);
            document.body.style.overflow = overflow;
            previous?.focus();
        };
    }, [onClose]);

    return (
        <div className={styles.dlgBackdrop} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
            <div className={styles.dlg} role="dialog" aria-modal="true" aria-labelledby={titleId}>
                <div className={styles.dlgHead}>
                    <div>
                        <h4 id={titleId} className={styles.dlgTitle}>{regionName(category)}</h4>
                        <p className={styles.tallyLeader} data-empty={cat.total === 0}>
                            {cat.total} {cat.total === 1 ? 'voto' : 'votos'} · {leaderLine(cat.rows, cat.total)}
                        </p>
                    </div>
                    <button ref={closeRef} type="button" className={styles.dlgClose} aria-label="Cerrar" onClick={onClose}>×</button>
                </div>
                <ol className={`${styles.tallyList} ${styles.dlgBody}`}>
                    {shown.map((r, i) => (
                        <li key={r.id} data-lead={cat.total > 0 && i === 0 && r.votes > (shown[1]?.votes ?? 0)}>
                            <details className={styles.tallyRow}>
                                <summary>
                                    <span className={styles.tallyName}>
                                        {r.name}
                                        {r.extra ? <em className={styles.tallyExtra}>{r.writeIn ? 'Postulado' : category.extras?.tag ?? 'XV ideal'}</em> : null}
                                        <small>{[r.note, r.clubName].filter(Boolean).join(' · ')}</small>
                                    </span>
                                    <strong>{r.votes} · {r.percent}%</strong>
                                    <i className={styles.meter}><i style={{ width: `${r.percent}%` }} /></i>
                                </summary>
                                {r.voters.length === 0 ? (
                                    <p className={styles.tallyEmpty}>Nadie lo votó todavía.</p>
                                ) : (
                                    <ul className={styles.voterList}>
                                        {r.voters.map((v, j) => (
                                            <li key={`${v.email ?? v.name}-${j}`}>
                                                <span className={styles.voterName}>
                                                    {v.name}
                                                    {v.email ? <small>{v.email}</small> : null}
                                                </span>
                                                <time dateTime={v.at ?? undefined}>{voteTime(v.at)}</time>
                                            </li>
                                        ))}
                                    </ul>
                                )}
                            </details>
                        </li>
                    ))}
                </ol>
                {silentExtras > 0 ? (
                    <p className={styles.tallyEmpty}>{silentExtras} {category.extras ? 'de los otros' : 'del XV ideal'} sin votos.</p>
                ) : null}
            </div>
        </div>
    );
}

function TallyPanel({ config, tally }: { config: AwardEditionConfig; tally: VoteTally }) {
    const router = useRouter();
    const [refreshing, setRefreshing] = useState(false);
    const byName = new Map(config.categories.map((c) => [c.slug, c]));
    // Primero los torneos que ya tienen candidatos; los que no, al final y en una línea.
    const loaded = tally.categories.filter((c) => c.rows.length > 0);
    const pending = tally.categories.filter((c) => c.rows.length === 0);
    // Un bloque por torneo; al tocarlo, sus candidatos y votos en una ventana al medio.
    const [openSlug, setOpenSlug] = useState<string | null>(null);
    const openCat = openSlug ? loaded.find((c) => c.category === openSlug) ?? null : null;
    const openCategory = openSlug ? byName.get(openSlug) ?? null : null;

    function refresh() {
        setRefreshing(true);
        router.refresh();
        // router.refresh no avisa cuándo termina: el botón vuelve solo.
        window.setTimeout(() => setRefreshing(false), 1200);
    }

    return (
        <section className={styles.tally} aria-labelledby="aw-tally">
            <div className={styles.tallyHead}>
                <div>
                    <p className={styles.kicker}>Solo superadmin · no lo ve nadie más</p>
                    <h3 id="aw-tally" className={styles.tallyTitle}>Cómo van los votos</h3>
                    <p className={styles.tallySub}>
                        {tally.voters} {tally.voters === 1 ? 'persona votó' : 'personas votaron'} · {tally.totalVotes} {tally.totalVotes === 1 ? 'voto' : 'votos'} en total
                    </p>
                </div>
                <button type="button" className={`${base.btn} ${styles.tallyRefresh}`} onClick={refresh} disabled={refreshing}>
                    {refreshing ? 'Actualizando…' : 'Actualizar'}
                </button>
            </div>
            <div className={styles.tallyGrid}>
                {loaded.map((cat) => {
                    const category = byName.get(cat.category);
                    if (!category) return null;
                    return (
                        <button
                            key={cat.category}
                            type="button"
                            className={styles.tallyBlock}
                            aria-haspopup="dialog"
                            onClick={() => setOpenSlug(cat.category)}
                        >
                            <span className={styles.tallyCardHead}>
                                <b>{regionName(category)}</b>
                                <span>{cat.total} {cat.total === 1 ? 'voto' : 'votos'}</span>
                            </span>
                            <span className={styles.tallyLeader} data-empty={cat.total === 0}>{leaderLine(cat.rows, cat.total)}</span>
                        </button>
                    );
                })}
            </div>
            {openCat && openCategory ? (
                <TallyDialog cat={openCat} category={openCategory} onClose={() => setOpenSlug(null)} />
            ) : null}
            {pending.length > 0 ? (
                <p className={styles.tallyEmpty}>
                    Sin candidatos cargados todavía: {pending.map((c) => { const cat = byName.get(c.category); return cat ? regionName(cat) : c.category; }).join(', ')}.
                </p>
            ) : null}
        </section>
    );
}

export default function RegionalVoting({ config, state, serverNow, tally }: Props) {
    const { user, login } = useAuth();
    const router = useRouter();
    const signedIn = Boolean(user);
    const toLogin = () => login('fan', typeof window === 'undefined' ? undefined : `${window.location.pathname}${window.location.search}`);

    // El reloj de los espacios: cada 30 s (para la cuenta regresiva) y, cuando llega la
    // hora de uno, se vuelve a pedir la página para que traiga a sus candidatos.
    const [now, setNow] = useState(() => (Number.isFinite(serverNow) ? serverNow : Date.now()));
    useEffect(() => {
        setNow(Date.now());
        const timer = setInterval(() => setNow(Date.now()), 30_000);
        return () => clearInterval(timer);
    }, []);
    const curated = config.categories.filter((c) => c.curated);
    // Las pestañas: una sin categorías cargadas todavía dice "Próximamente".
    const sections = AWARD_SECTIONS.map((s) => ({ ...s, ready: curated.some((c) => (c.section ?? 'local') === s.key) }));
    const [tab, setTab] = useState<AwardSection | 'votos'>(() => sections.find((s) => s.ready)?.key ?? 'local');
    const regions = tab === 'votos' ? [] : curated.filter((c) => (c.section ?? 'local') === tab);
    const openCount = curated.filter((c) => isCategoryOpen(c, now)).length;
    const [seenOpen, setSeenOpen] = useState(openCount);
    useEffect(() => {
        if (openCount > seenOpen) {
            setSeenOpen(openCount);
            router.refresh();
        }
    }, [openCount, seenOpen, router]);

    if (state.available === false) {
        return (
            <div className={styles.page}>
                <header className={styles.head}><EditionLogo config={config} /></header>
                <p className={styles.quiet}>La votación abre pronto.</p>
            </div>
        );
    }

    const stageClosed = state.edition.stage === 'resultados';
    const finalistsOf = (slug: string) => state.finalists.filter((f) => f.category === slug);
    const goTo = (slug: string) => {
        document.getElementById(`slot-${slug}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };

    return (
        <div className={styles.page}>
            <nav className={styles.crumbs} aria-label="Awards">
                <Link href="/">Inicio</Link>
            </nav>

            <header className={styles.head}>
                <div className={styles.logo}><EditionLogo config={config} /></div>
                <div className={styles.headText}>
                    <p className={styles.kicker}>Salida 22 Awards · {state.edition.season}</p>
                    <h2 className={`${base.display} ${base.gold} ${styles.title}`}>{tab === 'entrenador' ? 'Entrenador del año' : 'Jugador del año'}</h2>
                    <p className={styles.sub}>
                        {tab === 'entrenador'
                            ? 'Cinco candidatos, o el que vos postules. Un voto, y lo podés cambiar.'
                            : 'Cinco candidatos por torneo. Un voto en cada uno, y lo podés cambiar. Cada votación abre cuando sale su carrusel.'}
                    </p>
                    {!signedIn ? (
                        <button type="button" className={`${base.btn} ${base.btnPrimary}`} onClick={toLogin}>Entrar con mi mail para votar</button>
                    ) : null}
                </div>
            </header>

            {/* Las pestañas: rugby local, internacional, entrenador y Super Rugby Américas. */}
            <div
                className={styles.tabs}
                role="tablist"
                aria-label="Premios"
                style={{ '--tabs': sections.length + (tally ? 1 : 0) } as React.CSSProperties}
            >
                {sections.map((s) => (
                    <button
                        key={s.key}
                        type="button"
                        role="tab"
                        id={`aw-tab-${s.key}`}
                        aria-selected={tab === s.key}
                        aria-controls="aw-tabpanel"
                        className={styles.tab}
                        onClick={() => setTab(s.key)}
                    >
                        <span>{s.label}</span>
                        {s.ready ? null : <em className={styles.soon}>Próximamente</em>}
                    </button>
                ))}
                {/* Solo super_admin: el conteo y quién votó a quién. */}
                {tally ? (
                    <button
                        type="button"
                        role="tab"
                        id="aw-tab-votos"
                        aria-selected={tab === 'votos'}
                        aria-controls="aw-tabpanel"
                        className={`${styles.tab} ${styles.tabAdmin}`}
                        onClick={() => setTab('votos')}
                    >
                        <span>Votos</span>
                        <em className={styles.soon}>{tally.totalVotes}</em>
                    </button>
                ) : null}
            </div>

            <div id="aw-tabpanel" role="tabpanel" aria-labelledby={`aw-tab-${tab}`}>
            {tab === 'votos' && tally ? (
                <TallyPanel config={config} tally={tally} />
            ) : regions.length === 0 ? (
                <div className={styles.comingSoon}>
                    <p className={styles.kicker}>Próximamente</p>
                    <h3 className={`${base.display} ${base.gold} ${styles.comingTitle}`}>{sections.find((s) => s.key === tab)?.label}</h3>
                    <p className={styles.sub}>Estamos armando los candidatos. La votación se abre con su carrusel.</p>
                </div>
            ) : (
            <>
            {/* El índice de torneos: de un vistazo, cuál está abierto y cuándo abre cada uno.
                Con una sola votación en la pestaña no hay nada que indexar. */}
            {regions.length > 1 ? (
            <nav className={styles.rail} aria-label="Torneos">
                {regions.map((category) => {
                    const open = isCategoryOpen(category, now);
                    const voted = Boolean(state.myVotes[category.slug]);
                    return (
                        <button key={category.slug} type="button" className={styles.railItem} data-open={open} onClick={() => goTo(category.slug)}>
                            <span className={styles.railDot} data-state={voted ? 'voted' : open ? 'open' : 'locked'} aria-hidden="true" />
                            <span className={styles.railName}>{regionName(category)}</span>
                            <span className={styles.railWhen}>{category.link ? 'XV ideal' : voted ? 'Votaste' : open ? 'Abierta' : whenLabel(category.opensAt, now)}</span>
                        </button>
                    );
                })}
            </nav>
            ) : null}

            <div className={styles.slots}>
                {regions.map((category) => {
                    const open = isCategoryOpen(category, now);
                    const voted = Boolean(state.myVotes[category.slug]);
                    const left = countdown(category.opensAt, now);
                    return (
                        <section
                            key={category.slug}
                            id={`slot-${category.slug}`}
                            className={styles.slot}
                            data-open={open}
                            aria-labelledby={`aw-reg-${category.slug}`}
                        >
                            <div className={styles.slotHead}>
                                <h3 id={`aw-reg-${category.slug}`} className={styles.slotTitle}>{regionName(category)}</h3>
                                <span className={styles.status} data-state={stageClosed && open ? 'closed' : voted ? 'voted' : open ? 'open' : 'locked'}>
                                    {category.link ? 'XV ideal' : stageClosed && open ? 'Resultado' : voted ? 'Ya votaste' : open ? 'Votación abierta' : `Abre ${whenLabel(category.opensAt, now)}`}
                                </span>
                            </div>
                            {category.link ? (
                                <div className={styles.linkSlot}>
                                    <p className={styles.lockedText}>{category.link.text}</p>
                                    <Link href={category.link.href} className={`${base.btn} ${base.btnPrimary}`}>{category.link.label}</Link>
                                </div>
                            ) : open ? (
                                <Ballot
                                    key={`${category.slug}-${finalistsOf(category.slug).filter((f) => !f.writeIn).length}`}
                                    config={config}
                                    category={category}
                                    finalists={finalistsOf(category.slug)}
                                    initialVote={state.myVotes[category.slug] ?? null}
                                    closed={stageClosed}
                                    signedIn={signedIn}
                                    onNeedLogin={toLogin}
                                />
                            ) : (
                                <p className={styles.lockedText}>
                                    Los cinco candidatos se conocen con el carrusel{left ? `. ${left}.` : '.'}
                                </p>
                            )}
                        </section>
                    );
                })}
            </div>
            </>
            )}
            </div>
        </div>
    );
}
