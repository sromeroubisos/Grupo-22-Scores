'use client';

/* eslint-disable @next/next/no-img-element -- el wordmark es un PNG local chico. */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { FONT_FAMILIES, ROLE_DEFAULTS, fontFamilyDef, parseRoleFont, roleFontParam, type FontRole, type RoleFont } from './_lib/fonts';
import {
  DEFAULT_ROWS, KIND_DEFS, KIND_GROUPS, SCOREBOARD_STYLES, UUID_RE,
  hasScoreboard, idFrom, isList, isManual, isMatchKind, isScoreboardStyle, isTv, needsTournament, requiredPlan,
  type Kind, type KindDef,
} from './_builder/catalog';
import { PLAN_LABELS, planAtLeast, planRules, type BrandPosition, type OverlayPlan } from '@/lib/overlay/overlayPlan';
import { teamAcronym, type NameMode } from '@/lib/overlay/teamAcronym';
import { Canvas } from './_builder/Canvas';
import { Crest, MatchPicker, TournamentPicker, matchWhen, type OverlaySearchMatch } from './_builder/Pickers';
import ControlPanel from './control/[id]/ControlPanel';
import { TV_FAMILIES, TV_FAMILY_LABELS, readFamily, type TvFamily } from '@/lib/overlay/tvShow';
import { TV_LANGS, readTvLang, type TvLang } from '@/lib/overlay/tvWords';
import { TV_BACKDROPS, TV_BURSTS, TV_TRANSITIONS, readBackdrop, readBursts, readTransition, type TvBursts, type TvTransition } from '@/lib/overlay/tvMotion';
import { TV_NOTICES, readNotices, type TvNotices } from '@/lib/overlay/tvNotice';
import { LiveLink, MyOverlays, useSavedLinks, type SavedLinks } from './_builder/MyOverlays';
import { manualKind, reader, savedTarget } from './_builder/fromPath';
import { linkAirPath, normalizeLinkPath, type SavedLink } from '@/lib/overlay/overlayLinks';
import { teamFromClub, type TeamInfo } from './_builder/matchTeams';
import styles from './_builder/studio.module.css';

/**
 * Generador de overlays en dos pantallas:
 *
 *  1. Galería: todos los gráficos con su muestra en vivo. Se elige uno.
 *  2. Editor: los datos (buscando por nombre o pegando el link), qué se ve,
 *     colores y nombres, y —un nivel más adentro— tipografías, ubicación y
 *     fondo. A la derecha, la vista previa y la URL para OBS o vMix.
 *
 * El gráfico elegido va en `?grafico=` para que el botón Atrás del navegador
 * vuelva a la galería.
 */

type PickedMatch = { id: string; home: TeamInfo | null; away: TeamInfo | null; when: string | null; context: string | null };
type PickedTournament = { id: string; name: string; logo: string | null };
type Options = {
  rounds: Array<{ id: string; name: string; phase: string | null }>;
  playoffPhases: Array<{ id: string; name: string }>;
  phases: Array<{ id: string; name: string }>;
  groups: Array<{ id: string; name: string; phaseId: string; phase: string | null }>;
};
type ManualCreated = { id: string; key: string; kind: 'marcador' | 'titular' | 'sponsors' };

const POSITIONS = [
  ['arriba-izq', 'Arriba izquierda'], ['arriba', 'Arriba centro'], ['arriba-der', 'Arriba derecha'],
  ['izq', 'Centro izquierda'], ['centro', 'Centro'], ['der', 'Centro derecha'],
  ['abajo-izq', 'Abajo izquierda'], ['abajo', 'Abajo centro'], ['abajo-der', 'Abajo derecha'],
] as const;

const SPORTS = [
  ['', 'Todos los deportes'], ['rugby', 'Rugby'], ['football', 'Fútbol'], ['field-hockey', 'Hockey'],
  ['basketball', 'Básquet'], ['volleyball', 'Vóley'], ['handball', 'Handball'], ['tennis', 'Tenis'],
  ['american-football', 'Fútbol americano'], ['futsal', 'Futsal'],
] as const;


const LEADER_STATS = [
  ['', 'Según el deporte'], ['puntos', 'Puntos'], ['tries', 'Tries (tryman)'], ['goles', 'Goles'],
  ['conversiones', 'Conversiones'], ['penales', 'Penales'], ['tarjetas', 'Tarjetas'],
] as const;

const ROLES: Array<{ id: FontRole; label: string; param: string }> = [
  { id: 'score', label: 'Resultado', param: 'resultado' },
  { id: 'num', label: 'Números', param: 'numeros' },
  { id: 'head', label: 'Títulos', param: 'titulos' },
  { id: 'text', label: 'Texto', param: 'texto' },
];


function todayKey() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' }).format(new Date());
}

function fromSearch(match: OverlaySearchMatch): PickedMatch {
  return {
    id: match.id,
    home: { name: match.home.name, short: match.home.short, color: match.home.color, logo: match.home.logo },
    away: { name: match.away.name, short: match.away.short, color: match.away.color, logo: match.away.logo },
    when: matchWhen(match.dateTime),
    context: [match.tournament, match.context].filter(Boolean).join(' · ') || null,
  };
}

/** Un partido elegido por link: se piden sus equipos para mostrarlo con nombre. */
async function describeMatch(id: string): Promise<PickedMatch> {
  try {
    const response = await fetch(`/api/overlay?tipo=partidos&ids=${id}`);
    const body = await response.json();
    const match = Array.isArray(body?.matches) ? body.matches[0] : null;
    if (!match) return { id, home: null, away: null, when: null, context: null };
    return {
      id,
      home: teamFromClub(match.homeClub),
      away: teamFromClub(match.awayClub),
      when: matchWhen(typeof match.date_time === 'string' ? match.date_time : null),
      context: [match.tournament?.name, match.context_label].filter(Boolean).join(' · ') || null,
    };
  } catch {
    return { id, home: null, away: null, when: null, context: null };
  }
}

const hexParam = (color: string) => color.replace('#', '');

/** El plan del usuario: qué se puede personalizar. Al aire se vuelve a aplicar. */
const PlanContext = createContext<OverlayPlan>('basico');
/** false = entró solo por overlays compartidos (sin el rol): gestiona esos, no crea nuevos. */
const CreateContext = createContext(true);

export default function OverlayBuilder({ plan, canCreate = true }: { plan: OverlayPlan; canCreate?: boolean }) {
  return (
    <PlanContext.Provider value={plan}>
      <CreateContext.Provider value={canCreate}>
        <Studio />
      </CreateContext.Provider>
    </PlanContext.Provider>
  );
}

type StudioTab = 'crear' | 'mios';

/** Qué gráfico es un overlay guardado. Los manuales lo preguntan al overlay. */
async function kindOfSaved(link: SavedLink): Promise<Kind | null> {
  const target = savedTarget(link.path);
  if (!target) return null;
  if (target.kind) return target.kind;
  if (!target.routeId) return null;
  try {
    const response = await fetch(`/api/overlay/control/${target.routeId}`, { cache: 'no-store' });
    const body = await response.json().catch(() => null);
    return typeof body?.kind === 'string' ? manualKind(body.kind, target.params.get('vista')) : null;
  } catch {
    return null;
  }
}

function Studio() {
  const canCreate = useContext(CreateContext);
  const plan = useContext(PlanContext);
  const [kind, setKind] = useState<Kind | null>(null);
  const [tab, setTab] = useState<StudioTab>('crear');
  const [origin, setOrigin] = useState('https://www.g22scores.com');
  const store = useSavedLinks();
  // Un overlay de Mis overlays abierto en el editor (va en `?editar=<id>`).
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editing, setEditing] = useState<SavedLink | null>(null);
  const [editProblem, setEditProblem] = useState<string | null>(null);
  // Cada vez que se ABRE el editor (no cuando se guarda adentro) arranca de cero.
  const [session, setSession] = useState('nuevo');
  // De dónde se abrió el editor: «←» vuelve ahí (al entrar se crea y queda en Mis overlays igual).
  const [fromMine, setFromMine] = useState(false);

  // El gráfico elegido, la pestaña y el overlay en edición viven en la URL: Atrás vuelve a donde estaba.
  useEffect(() => {
    setOrigin(window.location.origin);
    const read = () => {
      const search = new URLSearchParams(window.location.search);
      const editId = search.get('editar');
      setEditingId(editId);
      setSession(editId ?? 'nuevo');
      // Entrar directo a `?editar=` (recarga, link guardado) es venir de Mis overlays.
      if (editId) { setFromMine(true); return; }
      setEditing(null);
      const value = search.get('grafico') as Kind | null;
      setKind(canCreate && value && KIND_DEFS.has(value) ? value : null);
      setTab(!canCreate || search.get('vista') === 'mios' ? 'mios' : 'crear');
    };
    read();
    window.addEventListener('popstate', read);
    return () => window.removeEventListener('popstate', read);
  }, [canCreate]);

  // Con la lista leída, el overlay en edición se abre con su gráfico.
  const links = store.links;
  useEffect(() => {
    if (!editingId || !links) return undefined;
    const link = links.find((item) => item.id === editingId);
    if (!link) {
      setEditProblem('Ese overlay ya no está en Mis overlays.');
      setEditingId(null);
      setTab('mios');
      setKind(null);
      setEditing(null);
      return undefined;
    }
    if (editing?.id === link.id) return undefined;
    let cancelled = false;
    setEditProblem(null);
    void kindOfSaved(link).then((found) => {
      if (cancelled) return;
      if (!found) {
        setEditProblem('No pudimos abrir ese overlay para editarlo.');
        setEditingId(null);
        setTab('mios');
        setKind(null);
        return;
      }
      setEditing(link);
      setKind(found);
    });
    return () => { cancelled = true; };
  }, [editingId, links, editing?.id]);

  // Se entra siempre a Crear: es lo que se viene a hacer. Mis overlays es la otra pestaña grande.

  const open = useCallback((next: Kind) => {
    setFromMine(false);
    window.history.pushState(null, '', `/overlay?grafico=${next}`);
    setEditingId(null);
    setEditing(null);
    setSession('nuevo');
    setKind(next);
    window.scrollTo({ top: 0 });
  }, []);

  const openSaved = useCallback((link: SavedLink) => {
    setFromMine(true);
    window.history.pushState(null, '', `/overlay?editar=${link.id}`);
    setEditing(null);
    setKind(null);
    setEditProblem(null);
    setSession(link.id);
    setEditingId(link.id);
    window.scrollTo({ top: 0 });
  }, []);

  /** Desde el editor: si se abrió desde Mis overlays (o ya se guardó), vuelve a la lista. */
  const back = useCallback(() => {
    const toMine = Boolean(editingId) && fromMine;
    window.history.pushState(null, '', toMine ? '/overlay?vista=mios' : '/overlay');
    setEditingId(null);
    setEditing(null);
    setKind(null);
    setTab(toMine ? 'mios' : 'crear');
  }, [editingId, fromMine]);

  /** Cambiar de estilo de marcador no agrega una entrada al historial. */
  const switchStyle = useCallback((next: Kind) => {
    window.history.replaceState(null, '', editingId ? `/overlay?editar=${editingId}` : `/overlay?grafico=${next}`);
    setKind(next);
  }, [editingId]);

  /** Las dos pestañas: crear (la galería) y los propios. Desde el editor, también vuelven. */
  const goTab = useCallback((wanted: StudioTab) => {
    const next: StudioTab = canCreate ? wanted : 'mios';
    window.history.pushState(null, '', next === 'mios' ? '/overlay?vista=mios' : '/overlay');
    setEditingId(null);
    setEditing(null);
    setEditProblem(null);
    setKind(null);
    setTab(next);
    window.scrollTo({ top: 0 });
  }, [canCreate]);

  const current: StudioTab = editingId ? 'mios' : kind ? 'crear' : tab;
  const count = links?.length ?? 0;

  return (
    <main className={styles.studio}>
      <nav className={styles.siteNav} aria-label="Overlays">
        <a href="/" className={styles.homeLink}>
          <span aria-hidden="true">←</span>
          <img src="/header-logo.png" alt="" className={styles.homeLogo} />
          <span>Volver a G22 Scores</span>
        </a>
      </nav>

      {/* Las dos secciones, grandes y a la vista. Con el editor abierto no: se vuelve con «←» y no se pierde lo configurado. */}
      {!kind && !editingId ? (
        <div className={styles.bigTabs} role="tablist" aria-label="Secciones de overlays">
          {canCreate ? (
            <button type="button" role="tab" aria-selected={current === 'crear'} className={styles.bigTab} onClick={() => goTab('crear')}>
              <span className={styles.bigTabIcon} aria-hidden="true">+</span>
              <span className={styles.bigTabText}>
                <b>Crear overlay</b>
                <span>Elegí un gráfico y personalizalo</span>
              </span>
            </button>
          ) : null}
          <button type="button" role="tab" aria-selected={current === 'mios'} className={styles.bigTab} onClick={() => goTab('mios')}>
            <span className={styles.bigTabIcon} aria-hidden="true">{count || '0'}</span>
            <span className={styles.bigTabText}>
              <b>Mis overlays</b>
              <span>{count ? 'Editá, renová, compartí y manejá los paneles' : 'Todavía no guardaste ninguno'}</span>
            </span>
          </button>
        </div>
      ) : null}

      {kind ? (
        // Un overlay compartido se edita con el plan de su DUEÑO: es el que manda al aire.
        <PlanContext.Provider value={editing?.access === 'member' && editing.ownerPlan ? editing.ownerPlan : plan}>
        <Editor
          key={`${session}:${isScoreboardStyle(kind) ? 'scoreboard' : kind}`}
          fromMine={fromMine}
          kind={kind}
          origin={origin}
          onBack={back}
          onStyle={switchStyle}
          store={store}
          saved={editing}
          onCreate={() => goTab('crear')}
          onSaved={(link) => {
            if (editing) return;
            // Recién guardado: desde ahora se edita ese mismo enlace (y Atrás vuelve a Mis overlays).
            window.history.replaceState(null, '', `/overlay?editar=${link.id}`);
            setEditing(link);
            setEditingId(link.id);
          }}
        />
        </PlanContext.Provider>
      ) : editingId ? (
        <p className={styles.loadingSaved} role="status">Abriendo tu overlay…</p>
      ) : tab === 'mios' ? (
        <div role="tabpanel" aria-label="Mis overlays">
          {editProblem ? <p className={styles.error} role="alert">{editProblem}</p> : null}
          <MyOverlays origin={origin} store={store} onCreate={canCreate ? () => goTab('crear') : undefined} onEdit={openSaved} />
        </div>
      ) : (
        <div role="tabpanel" aria-label="Crear overlays">
          <Gallery onOpen={open} />
        </div>
      )}
    </main>
  );
}

/* ─────────────── Galería ─────────────── */

/**
 * Los estilos de marcador son variantes del mismo gráfico: en la galería van
 * en una sola tarjeta y se eligen adentro, en el editor.
 */
function galleryKinds(kinds: KindDef[]): KindDef[] {
  return kinds.flatMap((item) => {
    if (item.id === 'marcador') {
      return [{ ...item, label: 'Marcador', hint: `${SCOREBOARD_STYLES.length} estilos: esquina, zócalo, bloques, sesgado y más. El estilo lo elegís adentro.` }];
    }
    if (item.id === 'formacion') return [];
    return isScoreboardStyle(item.id) && item.id !== 'partido' ? [] : [item];
  });
}

function Gallery({ onOpen }: { onOpen: (kind: Kind) => void }) {
  // Las tarjetas muestran una imagen fija; la muestra en vivo se monta sólo en
  // la que está bajo el mouse, de a una. Veinte iframes a la vez trababan el navegador.
  const [live, setLive] = useState<Kind | null>(null);
  const hoverTimer = useRef<number | null>(null);
  const startLive = (id: Kind, pointerType: string) => {
    if (pointerType !== 'mouse') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    hoverTimer.current = window.setTimeout(() => setLive(id), 350);
  };
  const stopLive = () => {
    if (hoverTimer.current) window.clearTimeout(hoverTimer.current);
    setLive(null);
  };
  const plan = useContext(PlanContext);
  // Una categoría por vez: veintiocho tarjetas en fila cansaban la vista.
  const [groupId, setGroupId] = useState(KIND_GROUPS[0].id);
  const group = KIND_GROUPS.find((item) => item.id === groupId) ?? KIND_GROUPS[0];

  return (
    <>
      <header className={styles.hero}>

        <div>
          <h1 className={styles.title}>Overlays para transmisión</h1>
          <p className={styles.lead}>Gráficos en vivo para OBS, vMix o Streamlabs que se actualizan solos con lo que pasa en G22.</p>
          <p className={styles.planLine}>
            <span className={styles.planBadge} data-plan={plan}>Plan {PLAN_LABELS[plan]}</span>
            {plan === 'basico'
              ? 'Estética de G22 y los marcadores de la casa. Con el plan Colores, todos los estilos y los colores de cada club; con Premium, el logo del torneo y los sponsors.'
              : plan === 'colores'
                ? 'Todos los estilos, colores y tipografías. Con Premium, el logo del torneo, los sponsors y sin la marca de G22.'
                : 'Todo: estilos, colores, tipografías, logo del torneo, sponsors y la marca de G22 opcional.'}
          </p>
        </div>
      </header>

      <ol className={styles.steps} aria-label="Cómo se usa">
        <li><b>1</b><span><strong>Elegí un gráfico.</strong> Pasá el mouse por una tarjeta para verla en movimiento.</span></li>
        <li><b>2</b><span><strong>Personalizalo.</strong> El partido o torneo, qué se ve, colores y tipografías.</span></li>
        <li><b>3</b><span><strong>Guardalo y copiá la URL</strong> para pegarla en OBS o vMix. Vale 15 días y se renueva desde la pestaña Mis overlays.</span></li>
      </ol>


      <div className={styles.categoryBar} role="tablist" aria-label="Tipo de gráfico">
        {KIND_GROUPS.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            aria-selected={item.id === group.id}
            className={styles.segmentItem}
            onClick={() => setGroupId(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {[group].map((group) => (
        <section key={group.id} className={styles.shelf} role="tabpanel" aria-labelledby={`grupo-${group.id}`}>
          <div className={styles.shelfHead}>
            <h2 id={`grupo-${group.id}`}>{group.label}</h2>
            <p>{group.description}</p>
          </div>
          <div className={styles.cards}>
            {galleryKinds(group.kinds).map((item) => {
              const needs = requiredPlan(item.id);
              const locked = !planAtLeast(plan, needs);
              return (
              <button
                key={item.id}
                type="button"
                className={styles.card}
                data-locked={locked ? '' : undefined}
                disabled={locked}
                aria-label={locked ? `${item.label}: disponible con el plan ${PLAN_LABELS[needs]}` : undefined}
                onClick={() => onOpen(item.id)}
                onPointerEnter={(event) => startLive(item.id, event.pointerType)}
                onPointerLeave={stopLive}
              >
                {locked ? <span className={styles.cardLock}>Plan {PLAN_LABELS[needs]}</span> : null}
                <span className={styles.cardMedia}>
                  <img src={`/overlay-thumbs/${item.id}.webp`} alt="" width={960} height={540} loading="lazy" decoding="async" className={styles.cardImg} />
                  {live === item.id ? (
                    <Canvas src={`${item.thumb}${item.thumb.includes('?') ? '&' : '?'}prueba=1`} title={`Muestra en vivo: ${item.label}`} className={styles.cardLive} />
                  ) : null}
                </span>
                <span className={styles.cardBody}>
                  <b>{item.label}</b>
                  <span>{item.hint}</span>
                </span>
                <span className={styles.cardCta} aria-hidden="true">{locked ? `Con el plan ${PLAN_LABELS[needs]}` : 'Personalizar →'}</span>
              </button>
              );
            })}
          </div>
        </section>
      ))}

      <HowTo />
    </>
  );
}

function HowTo() {
  return (
    <details className={styles.howto}>
      <summary>Cómo pegarlo en OBS o vMix</summary>
      <div className={styles.howtoGrid}>
        <div>
          <h3>OBS / Streamlabs</h3>
          <ol>
            <li>Fuentes → <b>+</b> → <b>Navegador</b>.</li>
            <li>Pegá la URL. Ancho <b>1920</b>, alto <b>1080</b>.</li>
            <li>No toques el CSS personalizado: ya deja el fondo transparente.</li>
            <li>Dejá <b>sin tildar</b> “Apagar la fuente cuando no está visible”.</li>
            <li>Usá OBS 31 o más nuevo.</li>
          </ol>
        </div>
        <div>
          <h3>vMix</h3>
          <ol>
            <li><b>Add Input</b> → <b>Web Browser</b>.</li>
            <li>Pegá la URL, <b>1920×1080</b>. La transparencia sale sola.</li>
            <li>Mandalo a un <b>Overlay</b> (1 a 4) y prendelo desde ahí.</li>
            <li>Si algo se traba: clic derecho → <b>Refresh</b>.</li>
            <li>Tené vMix actualizado.</li>
          </ol>
        </div>
        <div>
          <h3>Al aire</h3>
          <ol>
            <li>La PC necesita internet: se actualiza sola cada pocos segundos.</li>
            <li>Si se corta, queda lo último y reintenta. Nunca sale un cartel de error.</li>
            <li>Probalo antes con <b>modo prueba</b>, en la misma PC.</li>
            <li>El enlace vale <b>15 días</b>. Si vence, en vez del gráfico sale un aviso: renovalo en <b>Mis overlays</b> y la URL sigue igual.</li>
          </ol>
        </div>
      </div>
    </details>
  );
}

/* ─────────────── Editor ─────────────── */

function Editor({ kind, origin, onBack, onStyle, onCreate, store, saved, onSaved, fromMine = false }: {
  /** Se abrió desde Mis overlays (y no recién creado desde la galería). */
  fromMine?: boolean;
  /** Empezar otro overlay desde cero: vuelve a la galería. */
  onCreate: () => void;
  kind: Kind;
  origin: string;
  onBack: () => void;
  onStyle: (kind: Kind) => void;
  store: SavedLinks;
  /** Abierto desde Mis overlays: arranca con sus ajustes y guarda encima. */
  saved: SavedLink | null;
  onSaved: (link: SavedLink) => void;
}) {
  const def = KIND_DEFS.get(kind)!;
  const canCreate = useContext(CreateContext);
  // Lo guardado, leído UNA vez al abrir: los useState de abajo arrancan de acá.
  const [target] = useState(() => (saved ? savedTarget(saved.path) : null));
  const r = reader(target?.params ?? null);
  const isEditing = Boolean(target);

  // Datos
  const [match, setMatch] = useState<PickedMatch | null>(null);
  const [matches, setMatches] = useState<PickedMatch[]>([]);
  const [tournament, setTournament] = useState<PickedTournament | null>(null);
  const [options, setOptions] = useState<Options | null>(null);
  const [optionsError, setOptionsError] = useState<string | null>(null);
  const [round, setRound] = useState(r.text('ronda'));
  const [phase, setPhase] = useState(r.text('fase'));
  const [group, setGroup] = useState(r.text('grupo'));
  const [stat, setStat] = useState(r.text('stat'));
  const [limit, setLimit] = useState(r.number('cantidad', 10));
  const [day, setDay] = useState(r.text('fecha'));
  const [dayTournaments, setDayTournaments] = useState<PickedTournament[]>([]);
  const [sport, setSport] = useState(r.text('deporte'));
  const [liveOnly, setLiveOnly] = useState(r.flag('vivo'));
  const [playerLink, setPlayerLink] = useState(kind === 'jugador' ? r.text('id') : '');
  const [newsLink, setNewsLink] = useState(kind === 'noticia' ? r.text('id') : '');
  const [bracketView, setBracketView] = useState<'llave' | 'columnas'>(kind === 'playoff' ? r.oneOf('vista', ['llave', 'columnas'] as const, 'llave') : 'llave');
  const [side, setSide] = useState<'ambos' | 'local' | 'visita'>(r.oneOf('lado', ['ambos', 'local', 'visita'] as const, 'ambos'));
  const [formView, setFormView] = useState<'auto' | 'cancha' | 'lista'>(
    kind === 'formacion' ? r.oneOf('vista', ['auto', 'cancha', 'lista'] as const, 'auto')
      : kind === 'manual-formacion' ? r.oneOf('dibujo', ['auto', 'cancha', 'lista'] as const, 'auto') : 'auto',
  );

  // Qué se ve
  const [clockMode, setClockMode] = useState<'normal' | 'minutos' | 'oculto'>(r.oneOf('reloj', ['normal', 'minutos', 'oculto'] as const, 'normal'));
  const [showCards, setShowCards] = useState(!r.off('tarjetas'));
  const [plates, setPlates] = useState(!r.off('placas'));
  const [subs, setSubs] = useState(r.flag('cambios'));
  // La conversión va prendida por defecto; guardada, está prendida solo si quedó en la ruta.
  const [conversion, setConversion] = useState(isEditing && kind !== 'partido' ? Boolean(r.get('conversion')) : true);
  const [celebration, setCelebration] = useState<'marcador' | 'cinta'>(r.oneOf('festejo', ['marcador', 'cinta'] as const, 'marcador'));
  const [showTries, setShowTries] = useState(r.flag('tries'));
  const [showPeriod, setShowPeriod] = useState(r.flag('periodo'));
  const [header, setHeader] = useState(!r.off('encabezado'));
  const [title, setTitle] = useState(r.text('titulo'));

  // Colores y nombres (vacío = el del club)
  const [homeColor, setHomeColor] = useState(r.color('local'));
  const [awayColor, setAwayColor] = useState(r.color('visita'));
  const [homeName, setHomeName] = useState(r.text('local_nombre'));
  const [awayName, setAwayName] = useState(r.text('visita_nombre'));
  // Cómo se escribe cada club: siglas, nombre completo o automático (y el nombre, editable).
  const [nameMode, setNameMode] = useState<NameMode>(r.oneOf('nombres', ['auto', 'siglas', 'completo'] as const, 'auto'));
  const [homeFull, setHomeFull] = useState(r.text('local_largo'));
  const [awayFull, setAwayFull] = useState(r.text('visita_largo'));

  const [family, setFamily] = useState<TvFamily>(readFamily(r.get('familia') ?? undefined));
  const [lang, setLang] = useState<TvLang>(readTvLang(r.get('idioma')));
  const [transition, setTransition] = useState<TvTransition>(readTransition(r.get('transicion')));
  const [bursts, setBursts] = useState<TvBursts>(readBursts(r.get('tantos')));
  const [notices, setNotices] = useState<TvNotices>(readNotices(r.get('avisos')));

  // Manual
  const [manualStyle, setManualStyle] = useState<Kind>(() => {
    const style = kind === 'manual-marcador' ? r.get('estilo') : null;
    if (!style) return 'marcador';
    if (style === 'tarjeta') return 'partido';
    return KIND_DEFS.has(style as Kind) && isScoreboardStyle(style as Kind) ? (style as Kind) : 'marcador';
  });
  // Un manual guardado ya existe; su clave no se guarda en ningún lado (el panel va con el link de cuando se creó).
  const [manual, setManual] = useState<ManualCreated | null>(() => (isManual(kind) && target?.routeId ? { id: target.routeId, key: '', kind: kind === 'manual-titular' ? 'titular' : kind === 'manual-sponsors' ? 'sponsors' : 'marcador' } : null));
  const [manualError, setManualError] = useState<string | null>(null);
  const [manualMode, setManualMode] = useState<'manejar' | 'diseno'>('manejar');
  const [link, setLink] = useState<SavedLink | null>(saved);
  const [creating, setCreating] = useState(false);

  // Ubicación y tipografía
  const defaultPosition = kind === 'manual-titular' || kind === 'presentacion' ? 'abajo' : kind === 'manual-sponsors' ? 'auto' : isTv(kind) ? 'arriba-izq' : 'centro';
  const [position, setPosition] = useState(r.text('pos', defaultPosition));
  const [scale, setScale] = useState(r.number('escala', 1));
  const [cycle, setCycle] = useState(Boolean(r.get('mostrar')));
  const [showFor, setShowFor] = useState(r.number('mostrar', 15));
  const [hideFor, setHideFor] = useState(r.number('ocultar', 45));
  const [rows, setRows] = useState(r.number('filas', DEFAULT_ROWS[kind] ?? 6));
  const [rotate, setRotate] = useState(r.number('rotar', 10));
  const [background, setBackground] = useState(r.text('fondo'));
  // Plan y marca: lo que el plan no permite, el generador no lo ofrece (y al aire se ignora).
  const plan = useContext(PlanContext);
  const rules = planRules(plan);
  const [brand, setBrand] = useState<BrandPosition>(r.oneOf('marca', ['arriba-der', 'abajo-der', 'no'] as const, 'arriba-der'));
  const [logo, setLogo] = useState(r.text('logo'));
  const roleDefaults = ROLE_DEFAULTS;
  const [fonts, setFonts] = useState<Record<FontRole, RoleFont>>(() => {
    const next = { ...roleDefaults };
    for (const role of ROLES) {
      const raw = r.get(role.param);
      if (raw) next[role.id] = parseRoleFont(raw, roleDefaults[role.id]);
    }
    return next;
  });
  const savedFont = r.text('fuente');
  const savedFontKind = savedFont.slice(0, Math.max(0, savedFont.indexOf(':')));
  const [customKind, setCustomKind] = useState<'google' | 'url' | 'local'>(savedFontKind === 'url' || savedFontKind === 'local' ? savedFontKind : 'google');
  const [customValue, setCustomValue] = useState(savedFont.includes(':') ? savedFont.slice(savedFont.indexOf(':') + 1) : '');
  const [customScale, setCustomScale] = useState(r.number('fuente_escala', 1));
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => { setDay((current) => current || todayKey()); }, []);

  // Lo que la ruta guarda como id se muestra con nombre: partido, partidos, torneo(s).
  useEffect(() => {
    if (!target) return undefined;
    let cancelled = false;
    const params = reader(target.params);
    const tournamentName = async (id: string): Promise<PickedTournament> => {
      try {
        const response = await fetch(`/api/overlay?tipo=opciones&torneo=${id}`);
        const body = await response.json();
        return { id, name: typeof body?.tournament?.name === 'string' ? body.tournament.name : 'Torneo', logo: null };
      } catch {
        return { id, name: 'Torneo', logo: null };
      }
    };
    void (async () => {
      if (isMatchKind(kind) && target.routeId) {
        const picked = await describeMatch(target.routeId);
        if (!cancelled) setMatch(picked);
      }
      if (kind === 'partidos') {
        const picked = await Promise.all(params.list('ids').map((id) => describeMatch(id)));
        if (!cancelled) setMatches(picked);
      }
      const torneo = params.get('torneo');
      if (torneo && UUID_RE.test(torneo)) {
        const picked = await tournamentName(torneo);
        if (!cancelled) setTournament(picked);
      }
      const torneos = params.list('torneos').filter((id) => UUID_RE.test(id));
      if (torneos.length) {
        const picked = await Promise.all(torneos.map(tournamentName));
        if (!cancelled) setDayTournaments(picked);
      }
    })();
    return () => { cancelled = true; };
    // Una sola vez, al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const tournamentId = tournament?.id ?? '';
  const validTournament = UUID_RE.test(tournamentId);
  const needsOptions = needsTournament(kind) && validTournament;

  useEffect(() => {
    if (!needsOptions) { setOptions(null); return undefined; }
    const controller = new AbortController();
    fetch(`/api/overlay?tipo=opciones&torneo=${tournamentId}`, { signal: controller.signal })
      .then(async (response) => {
        const body = await response.json();
        if (!response.ok) throw new Error(body?.error ?? 'No se pudo leer el torneo.');
        setOptions(body as Options);
        setOptionsError(null);
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        setOptions(null);
        setOptionsError(error instanceof Error ? error.message : 'No se pudo leer el torneo.');
      });
    return () => controller.abort();
  }, [needsOptions, tournamentId]);

  const pickMatch = async (id: string, found: OverlaySearchMatch | null) => {
    setMatch(found ? fromSearch(found) : { id, home: null, away: null, when: null, context: null });
    if (!found) setMatch(await describeMatch(id));
  };

  const addMatch = async (id: string, found: OverlaySearchMatch | null) => {
    if (matches.some((item) => item.id === id)) return;
    const picked = found ? fromSearch(found) : await describeMatch(id);
    setMatches((current) => (current.some((item) => item.id === id) ? current : [...current, picked]));
  };

  /** Qué falta para tener una URL utilizable. null = nada. */
  const missing = useMemo(() => {
    if (isMatchKind(kind) && !match) return 'Elegí el partido para tener la URL.';
    if (kind === 'partidos' && !matches.length) return 'Sumá al menos un partido para tener la URL.';
    if (needsTournament(kind) && !tournament) return 'Elegí el torneo para tener la URL.';
    if (kind === 'jugador' && !idFrom(playerLink)) return 'Pegá el link de la ficha del jugador para tener la URL.';
    if (kind === 'noticia' && !idFrom(newsLink)) return 'Pegá el link de la noticia para tener la URL.';
    if (isManual(kind) && !manual) return 'Creando el overlay…';
    return null;
  }, [kind, match, matches, tournament, playerLink, newsLink, manual]);

  const relative = useMemo(() => {
    const params = new URLSearchParams();
    let path = '';
    if (isScoreboardStyle(kind)) {
      path = `/overlay/partido/${match?.id ?? 'demo'}`;
      if (kind !== 'partido') params.set('estilo', kind);
      if (!plates) params.set('placas', '0');
      if (subs) params.set('cambios', '1');
      if (conversion && kind !== 'partido') params.set('conversion', '60');
    } else if (kind === 'tv') {
      path = `/overlay/partido/${match?.id ?? 'demo'}`;
      if (!plates) params.set('placas', '0');
      if (subs) params.set('cambios', '1');
      if (conversion) params.set('conversion', '60');
    } else if (kind === 'formacion') {
      path = `/overlay/formacion/${match?.id ?? 'demo'}`;
      if (side !== 'ambos') params.set('lado', side);
      if (formView !== 'auto') params.set('vista', formView);
    } else if (kind === 'partidos') {
      path = '/overlay/partidos';
      if (matches.length) params.set('ids', matches.map((item) => item.id).join(','));
    } else if (kind === 'fecha') {
      path = '/overlay/fecha';
      if (tournamentId) params.set('torneo', tournamentId);
      if (round && options) params.set('ronda', round);
    } else if (kind === 'dia' || kind === 'home') {
      path = `/overlay/${kind}`;
      if (day && day !== todayKey()) params.set('fecha', day);
      if (kind === 'home' && sport) params.set('deporte', sport);
      if (dayTournaments.length) params.set('torneos', dayTournaments.map((item) => item.id).join(','));
      if (kind === 'home' && liveOnly) params.set('vivo', '1');
    } else if (kind === 'tabla' || kind === 'grupo') {
      path = `/overlay/${kind}`;
      if (tournamentId) params.set('torneo', tournamentId);
      if (phase && options) params.set('fase', phase);
      if (group && options) params.set('grupo', group);
    } else if (kind === 'goleadores') {
      path = '/overlay/goleadores';
      if (tournamentId) params.set('torneo', tournamentId);
      if (stat) params.set('stat', stat);
      if (limit !== 10) params.set('cantidad', String(limit));
    } else if (kind === 'playoff') {
      path = '/overlay/playoff';
      if (tournamentId) params.set('torneo', tournamentId);
      if (phase && options) params.set('fase', phase);
      if (bracketView !== 'llave') params.set('vista', bracketView);
    } else if (kind === 'jugador') {
      path = '/overlay/jugador';
      if (idFrom(playerLink)) params.set('id', idFrom(playerLink));
      if (tournamentId) params.set('torneo', tournamentId);
    } else if (kind === 'noticia') {
      path = '/overlay/noticia';
      if (idFrom(newsLink)) params.set('id', idFrom(newsLink));
    } else {
      path = `/overlay/manual/${manual?.id ?? (kind === 'manual-sponsors' ? 'demo-sponsors' : 'demo')}`;
      if (kind === 'manual-marcador') {
        const style = manualStyle === 'partido' ? 'tarjeta' : manualStyle;
        if (style !== 'marcador') params.set('estilo', style);
      }
      if (kind === 'manual-formacion') {
        params.set('vista', 'formacion');
        if (side !== 'ambos') params.set('lado', side);
        if (formView !== 'auto') params.set('dibujo', formView);
      }
      if (kind === 'manual-estadisticas') params.set('vista', 'estadisticas');
    }
    if (isTv(kind)) {
      params.set('vista', 'tv');
      if (family !== 'poster') params.set('familia', family);
      if (lang !== 'es') params.set('idioma', lang);
      if (transition !== 'auto') params.set('transicion', transition);
      if (bursts !== 'grandes') params.set('tantos', bursts);
      if (notices !== 'zocalo') params.set('avisos', notices);
    }
    if (isScoreboardStyle(kind) || kind === 'tv') {
      if (homeColor) params.set('local', hexParam(homeColor));
      if (awayColor) params.set('visita', hexParam(awayColor));
      if (homeName.trim()) params.set('local_nombre', homeName.trim());
      if (awayName.trim()) params.set('visita_nombre', awayName.trim());
      if (homeFull.trim()) params.set('local_largo', homeFull.trim());
      if (awayFull.trim()) params.set('visita_largo', awayFull.trim());
    }
    if (hasScoreboard(kind)) {
      if (clockMode !== 'normal') params.set('reloj', clockMode);
      if (!showCards) params.set('tarjetas', '0');
      if (celebration === 'cinta' && kind !== 'partido' && !isTv(kind)) params.set('festejo', 'cinta');
      if (showTries && kind !== 'partido') params.set('tries', '1');
      if (showPeriod && kind !== 'partido' && !isTv(kind)) params.set('periodo', '1');
      if (nameMode !== 'auto') params.set('nombres', nameMode);
    }
    if (!header && (kind === 'partido' || kind === 'escudos' || kind === 'franja' || kind === 'bloques')) params.set('encabezado', '0');
    if (position !== defaultPosition && position !== 'auto') params.set('pos', position);
    if (scale !== 1) params.set('escala', String(scale));
    if (cycle && !isManual(kind)) {
      params.set('mostrar', String(showFor));
      params.set('ocultar', String(hideFor));
    }
    if (isList(kind)) {
      if (rows !== DEFAULT_ROWS[kind]) params.set('filas', String(rows));
      if (rotate !== 10) params.set('rotar', String(rotate));
    }
    // Los fondos vivos son solo de la transmisión completa.
    if (background && (isTv(kind) || !readBackdrop(background))) params.set('fondo', background);
    if (brand !== 'arriba-der') params.set('marca', brand);
    if (logo && rules.tournamentLogo && hasScoreboard(kind)) params.set('logo', logo);
    if (title.trim() && !isManual(kind)) params.set('titulo', title.trim());
    for (const role of ROLES) {
      const font = fonts[role.id];
      const fallback = roleDefaults[role.id];
      if (font.family !== fallback.family || font.weight !== fallback.weight) params.set(role.param, roleFontParam(font));
    }
    if (Object.values(fonts).some((font) => font.family === 'propia') && customValue.trim()) {
      params.set('fuente', `${customKind}:${customValue.trim()}`);
      if (customScale !== 1) params.set('fuente_escala', String(customScale));
    }
    const query = params.toString();
    return `${path}${query ? `?${query}` : ''}`;
  }, [kind, match, matches, tournamentId, round, phase, group, stat, limit, day, dayTournaments, sport, liveOnly,
    playerLink, newsLink, bracketView, side, formView, manual, manualStyle, family, lang, transition, bursts, notices, plates, subs, conversion, celebration, showTries, showPeriod, nameMode, homeFull, awayFull, homeColor, awayColor,
    homeName, awayName, clockMode, showCards, header, position, defaultPosition, scale, cycle, showFor, hideFor, rows, rotate,
    background, title, fonts, roleDefaults, customKind, customValue, customScale, options, brand, logo, rules.tournamentLogo]);

  const url = `${origin}${relative}`;

  // Sin datos completos, la vista previa muestra una muestra con los mismos ajustes.
  const previewUrl = useMemo(() => {
    const demo = (path: string) => `${path}${path.includes('?') ? '&' : '?'}prueba=1`;
    if (!missing) return relative;
    if (kind === 'manual-marcador') {
      const params = new URLSearchParams(relative.split('?')[1] ?? '');
      params.set('estilo', manualStyle === 'partido' ? 'tarjeta' : manualStyle);
      return demo(`/overlay/partido/demo?${params}`);
    }
    return demo(relative);
  }, [missing, relative, kind, manualStyle]);

  /** El nombre con que se guarda en Mis overlays si no se escribe otro. */
  const defaultTitle = useMemo(() => {
    const short = (team: TeamInfo | null | undefined) => team?.short || team?.name || '';
    if (isMatchKind(kind) && match?.home && match?.away) return `${def.label} · ${short(match.home)} vs ${short(match.away)}`;
    if (tournament?.name && (needsTournament(kind) || kind === 'jugador')) return `${def.label} · ${tournament.name}`;
    return def.label;
  }, [kind, def.label, match, tournament]);

  const panelUrl = manual ? `${origin}/overlay/control/${manual.id}#clave=${manual.key}` : '';

  const copy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(label);
      window.setTimeout(() => setCopied(null), 1800);
    } catch {
      // Sin permiso de portapapeles: la URL queda seleccionable en el campo.
    }
  };

  const createManual = async () => {
    setCreating(true);
    setManualError(null);
    try {
      const response = await fetch('/api/overlay/control', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // Los ajustes del generador (estilo, colores, tipografías…) van al enlace de OBS.
        body: JSON.stringify({
          kind: kind === 'manual-titular' ? 'titular' : kind === 'manual-sponsors' ? 'sponsors' : 'marcador',
          state: {},
          title: defaultTitle,
          query: relative.split('?')[1] ?? '',
        }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.id) throw new Error(body?.error ?? 'No se pudo crear.');
      const created = body as ManualCreated & { link?: SavedLink | null };
      setManual({ id: created.id, key: created.key, kind: created.kind });
      // El enlace ya quedó en Mis overlays: desde ahora el editor guarda ENCIMA de ese.
      if (created.link?.id) {
        autoTitle.current = created.link.title;
        store.adopt(created.link);
        setLink(created.link);
        onSaved(created.link);
      }
    } catch (error: unknown) {
      setManualError(error instanceof Error ? error.message : 'No se pudo crear.');
    } finally {
      setCreating(false);
    }
  };

  /**
   * Al ENTRAR a un gráfico ya queda creado: con su URL para OBS lista y guardado
   * en Mis overlays. Los manuales, además, con su panel. Una sola vez por
   * apertura (el ref sobrevive al doble efecto del modo estricto).
   */
  const started = useRef(false);
  const createdHere = useRef<string | null>(null);
  const touched = useRef(false);
  // El nombre automático ("Escudos grandes · OLI vs SIC") sigue a lo que se elige
  // hasta que la persona lo renombra a mano. Uno abierto de Mis overlays no se toca.
  const autoTitle = useRef<string | null>(null);
  useEffect(() => {
    if (started.current || saved || !canCreate) return;
    started.current = true;
    if (isManual(kind)) {
      if (!manual) void createManual();
      return;
    }
    void (async () => {
      setCreating(true);
      try {
        const created = await store.save(relative, defaultTitle);
        createdHere.current = created.id;
        autoTitle.current = created.title;
        setLink(created);
        onSaved(created);
      } catch (error: unknown) {
        setManualError(error instanceof Error ? error.message : 'No se pudo crear el overlay.');
        started.current = false;
      } finally {
        setCreating(false);
      }
    })();
    // Solo al abrir.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /** Cada cambio se guarda solo, sobre el MISMO enlace: la URL de OBS no cambia. */
  const [saveState, setSaveState] = useState<'idle' | 'pending' | 'saved' | 'error'>('idle');
  useEffect(() => {
    if (!link) return undefined;
    const target = normalizeLinkPath(relative);
    const pathChanged = Boolean(target) && target !== link.path;
    const followsTitle = autoTitle.current !== null && link.title === autoTitle.current && defaultTitle !== link.title;
    if (!pathChanged && !followsTitle) return undefined;
    setSaveState('pending');
    const timer = window.setTimeout(() => {
      const payload: Record<string, unknown> = {};
      if (pathChanged) payload.path = relative;
      if (followsTitle) payload.title = defaultTitle;
      store.patch(link.id, payload)
        .then((next) => {
          touched.current = true;
          if (followsTitle) autoTitle.current = next.title;
          setLink(next);
          setSaveState('saved');
        })
        .catch(() => setSaveState('error'));
    }, 700);
    return () => window.clearTimeout(timer);
  }, [relative, link, store, defaultTitle]);

  /**
   * Salir de uno recién creado que no se tocó: no queda basura en Mis overlays.
   * (Los manuales no: su panel ya pudo haberse usado.)
   */
  const leave = async (next: () => void) => {
    const id = createdHere.current;
    if (id && !touched.current && !isManual(kind)) await store.remove(id).catch(() => undefined);
    next();
  };

  const setRoleFont = (role: FontRole, patch: Partial<RoleFont>) => {
    setFonts((current) => {
      const nextFont = { ...current[role], ...patch };
      const family = fontFamilyDef(nextFont.family);
      if (family && !family.weights.includes(nextFont.weight)) {
        nextFont.weight = family.weights.reduce((best, w) => (Math.abs(w - nextFont.weight) < Math.abs(best - nextFont.weight) ? w : best), family.weights[0]);
      }
      return { ...current, [role]: nextFont };
    });
  };

  const usesCustom = Object.values(fonts).some((font) => font.family === 'propia');
  const filteredGroups = options?.groups.filter((item) => !phase || item.phaseId === phase) ?? [];
  const showsHeaderToggle = kind === 'partido' || kind === 'escudos' || kind === 'franja' || kind === 'bloques';
  const showsVisibility = hasScoreboard(kind) || (!isManual(kind) && kind !== 'formacion');
  // Los pasos se numeran en el orden en que aparecen.
  const numbers = new Map<string, number>();
  // Un manual ya creado se usa en dos modos: manejarlo (el panel) o cambiar cómo se ve.
  const managing = Boolean(manual) && manualMode === 'manejar';
  const designing = !manual || manualMode === 'diseno';
  const stepOrder = [
    (isScoreboardStyle(kind) || kind === 'tv' || (kind === 'manual-tv' && designing)) && 'estilo',
    isMatchKind(kind) && 'partido',
    kind === 'partidos' && 'partidos',
    (needsTournament(kind) || kind === 'jugador') && 'torneo',
    (kind === 'dia' || kind === 'home') && 'dia',
    kind === 'jugador' && 'jugador',
    kind === 'noticia' && 'noticia',
    kind === 'manual-marcador' && designing && 'diseno',
    kind === 'manual-formacion' && designing && 'formacion',
    showsVisibility && designing && 'visible',
    (isScoreboardStyle(kind) || kind === 'tv') && 'colores',
    designing && 'marca',
  ].filter((item): item is string => Boolean(item));
  stepOrder.forEach((id, index) => numbers.set(id, index + 1));
  const n = (id: string) => numbers.get(id) ?? 0;

  return (
    <>
      <div className={styles.topbar}>
        <button type="button" className={styles.backButton} onClick={() => void leave(onBack)}>
          <span aria-hidden="true">←</span> {fromMine ? 'Mis overlays' : 'Todos los gráficos'}
        </button>
        <div className={styles.topTitle}>
          <span>{link ? (saveState === 'pending' ? 'Guardando…' : saveState === 'error' ? 'No se pudo guardar el último cambio' : 'Guardado · ' + def.label) : creating ? 'Creando…' : def.group.label}</span>
          <h1>{link ? link.title : def.label}</h1>
        </div>
        <div className={styles.topActions}>
          {canCreate ? (
            <button type="button" className={styles.topCreate} onClick={() => void leave(onCreate)}>
              <span aria-hidden="true">+</span> Otro<span className={styles.topCreateWord}>&nbsp;overlay</span>
            </button>
          ) : null}
          <button
            type="button"
            className={styles.topCopy}
            onClick={() => { if (link) void copy(`${origin}${linkAirPath(link.path, link.token)}`, 'url'); }}
            disabled={!link}
            title={link ? undefined : 'Se está creando: la URL aparece en un segundo.'}
          >
            {copied === 'url' ? 'URL copiada' : link ? 'Copiar URL para OBS' : 'Creando…'}
          </button>
        </div>
      </div>

      <div className={styles.editor}>
        <div className={styles.controls}>
          {isScoreboardStyle(kind) ? (
            <Step n={n('estilo')} title="El estilo" hint="Tocá uno: la vista previa cambia al toque. Después elegís el partido.">
              <StylePicker value={kind} onPick={onStyle} label="Estilo del marcador" />
            </Step>
          ) : null}

          {kind === 'tv' || (kind === 'manual-tv' && designing) ? (
            <Step n={n('estilo')} title="El estilo" hint="Todas las gráficas cambian juntas: marcador, anuncios y pantallas.">
              <div className={styles.segmentWrap}>
                <span>Diseño</span>
                <div className={styles.families} role="radiogroup" aria-label="Diseño">
                  {TV_FAMILIES.map((id) => (
                    <button key={id} type="button" role="radio" aria-checked={family === id} onClick={() => setFamily(id)}>
                      <img src={`/overlay-thumbs/tv-${id}.webp`} alt="" width={480} height={135} loading="lazy" decoding="async" />
                      <span>{TV_FAMILY_LABELS[id].label}</span>
                    </button>
                  ))}
                </div>
              </div>
              <p className={styles.hint}>{TV_FAMILY_LABELS[family].hint}</p>
              <Segment label="Idioma de las gráficas" value={lang} options={TV_LANGS} onChange={setLang} />
              <Field label="Fondo">
                <select value={readBackdrop(background) ?? ''} onChange={(e) => setBackground(e.target.value)}>
                  <option value="">El video de tu cámara</option>
                  {TV_BACKDROPS.map(([id, label]) => <option key={id} value={id}>Fondo vivo: {label}</option>)}
                </select>
              </Field>
              <Field label="Avisos de tantos y tarjetas">
                <select value={notices} onChange={(e) => setNotices(readNotices(e.target.value))}>
                  {TV_NOTICES.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </Field>
              <Field label="Tantos a pantalla completa">
                <select value={bursts} onChange={(e) => setBursts(readBursts(e.target.value))}>
                  {TV_BURSTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </Field>
              <Field label="Transición entre pantallas">
                <select value={transition} onChange={(e) => setTransition(readTransition(e.target.value))}>
                  {TV_TRANSITIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </Field>
            </Step>
          ) : null}

          {isMatchKind(kind) ? (
            <Step n={n('partido')} title="El partido" hint="Buscalo por el nombre de un club, o pegá el link de la ficha del partido.">
              {match ? (
                <MatchSummary match={match} onClear={() => setMatch(null)} />
              ) : (
                <MatchPicker onPick={(id, found) => void pickMatch(id, found)} />
              )}
              {kind === 'formacion' ? (
                <div className={styles.pair}>
                  <Field label="Equipo">
                    <select value={side} onChange={(e) => setSide(e.target.value as typeof side)}>
                      <option value="ambos">Los dos</option>
                      <option value="local">Solo el local</option>
                      <option value="visita">Solo el visitante</option>
                    </select>
                  </Field>
                  <Field label="Cómo se dibuja">
                    <select value={formView} onChange={(e) => setFormView(e.target.value as typeof formView)} disabled={side === 'ambos'}>
                      <option value="auto">Automático (rugby: en la cancha)</option>
                      <option value="cancha">En la cancha</option>
                      <option value="lista">En lista</option>
                    </select>
                  </Field>
                </div>
              ) : null}
            </Step>
          ) : null}

          {kind === 'partidos' ? (
            <Step n={n('partidos')} title="Los partidos" hint="Sumalos en el orden en que querés que aparezcan.">
              {matches.length ? (
                <ol className={styles.pickedList}>
                  {matches.map((item, index) => (
                    <li key={item.id}>
                      <MatchSummary match={item} compact />
                      <div className={styles.pickedActions}>
                        <button
                          type="button"
                          aria-label="Subir"
                          disabled={index === 0}
                          onClick={() => setMatches((list) => {
                            const reordered = [...list];
                            [reordered[index - 1], reordered[index]] = [reordered[index], reordered[index - 1]];
                            return reordered;
                          })}
                        >↑</button>
                        <button type="button" aria-label="Quitar" onClick={() => setMatches((list) => list.filter((other) => other.id !== item.id))}>×</button>
                      </div>
                    </li>
                  ))}
                </ol>
              ) : null}
              <MatchPicker onPick={(id, found) => void addMatch(id, found)} actionLabel="Sumar" placeholder="Buscá un club para sumar su partido, o pegá un link" />
            </Step>
          ) : null}

          {(needsTournament(kind) || kind === 'jugador') ? (
            <Step
              n={n('torneo')}
              title={kind === 'jugador' ? 'Torneo (opcional)' : 'El torneo'}
              hint={kind === 'jugador' ? 'Si elegís uno, la ficha muestra solo sus números en ese torneo.' : 'Buscalo por nombre o pegá el link del torneo.'}
            >
              {tournament ? (
                <div className={styles.picked}>
                  <div className={styles.pickedTeams}>
                    <span><Crest src={tournament.logo} name={tournament.name} size={30} />{tournament.name}</span>
                  </div>
                  <button type="button" className={styles.linkButton} onClick={() => { setTournament(null); setRound(''); setPhase(''); setGroup(''); }}>Cambiar</button>
                </div>
              ) : (
                <TournamentPicker onPick={(item) => setTournament(item)} />
              )}
              {optionsError && needsOptions ? <p className={styles.error}>{optionsError}</p> : null}
              {kind === 'fecha' && tournament ? (
                <Field label="Fecha">
                  <select value={round} onChange={(e) => setRound(e.target.value)} disabled={!options}>
                    <option value="">La más cercana a hoy (cambia sola)</option>
                    {options?.rounds.map((item) => <option key={item.id} value={item.id}>{item.phase ? `${item.phase} · ` : ''}{item.name}</option>)}
                  </select>
                </Field>
              ) : null}
              {(kind === 'tabla' || kind === 'grupo') && tournament ? (
                <div className={styles.pair}>
                  <Field label="Fase">
                    <select value={phase} onChange={(e) => { setPhase(e.target.value); setGroup(''); }} disabled={!options}>
                      <option value="">La actual</option>
                      {options?.phases.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </Field>
                  <Field label="Zona">
                    <select value={group} onChange={(e) => setGroup(e.target.value)} disabled={!options || !filteredGroups.length}>
                      <option value="">{kind === 'grupo' ? 'La primera' : 'Todas'}</option>
                      {filteredGroups.map((item) => <option key={item.id} value={item.id}>{item.phase && !phase ? `${item.phase} · ` : ''}{item.name}</option>)}
                    </select>
                  </Field>
                </div>
              ) : null}
              {kind === 'goleadores' ? (
                <div className={styles.pair}>
                  <Field label="Qué contar">
                    <select value={stat} onChange={(e) => setStat(e.target.value)}>
                      {LEADER_STATS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                    </select>
                  </Field>
                  <Field label="Cuántos">
                    <input type="number" min={3} max={20} value={limit} onChange={(e) => setLimit(Number(e.target.value) || 10)} />
                  </Field>
                </div>
              ) : null}
              {kind === 'playoff' && tournament ? (
                <>
                  <Field label="Cuadro">
                    <select value={phase} onChange={(e) => setPhase(e.target.value)} disabled={!options}>
                      <option value="">El último armado</option>
                      {options?.playoffPhases.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                    </select>
                  </Field>
                  <Segment
                    label="Cómo se dibuja"
                    value={bracketView}
                    options={[['llave', 'Como llave'], ['columnas', 'En columnas']]}
                    onChange={setBracketView}
                  />
                </>
              ) : null}
            </Step>
          ) : null}

          {(kind === 'dia' || kind === 'home') ? (
            <Step n={n('dia')} title="Qué día" hint="Por defecto, hoy. Se puede limitar a algunos torneos.">
              <div className={styles.pair}>
                <Field label="Día"><input type="date" value={day} onChange={(e) => setDay(e.target.value)} /></Field>
                {kind === 'home' ? (
                  <Field label="Deporte">
                    <select value={sport} onChange={(e) => setSport(e.target.value)}>
                      {SPORTS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                    </select>
                  </Field>
                ) : null}
              </div>
              {dayTournaments.length ? (
                <ul className={styles.tagList}>
                  {dayTournaments.map((item) => (
                    <li key={item.id}>
                      {item.name}
                      <button type="button" aria-label={`Quitar ${item.name}`} onClick={() => setDayTournaments((list) => list.filter((other) => other.id !== item.id))}>×</button>
                    </li>
                  ))}
                </ul>
              ) : <p className={styles.hint}>Todos los torneos. Para limitar, sumá alguno:</p>}
              <TournamentPicker onPick={(item) => setDayTournaments((list) => (list.some((other) => other.id === item.id) ? list : [...list, item]))} />
              {kind === 'home' ? <Check label="Solo los que se están jugando" checked={liveOnly} onChange={setLiveOnly} /> : null}
            </Step>
          ) : null}

          {kind === 'jugador' ? (
            <Step n={n('jugador')} title="El jugador" hint="Pegá el link de su ficha en G22.">
              <input className={styles.search} value={playerLink} onChange={(e) => setPlayerLink(e.target.value)} placeholder="https://www.g22scores.com/players/…" aria-label="Link de la ficha del jugador" />
            </Step>
          ) : null}

          {kind === 'noticia' ? (
            <Step n={n('noticia')} title="La noticia" hint="Pegá el link de la nota publicada en G22.">
              <input className={styles.search} value={newsLink} onChange={(e) => setNewsLink(e.target.value)} placeholder="https://www.g22scores.com/noticias/…" aria-label="Link de la noticia" />
            </Step>
          ) : null}

          {manual ? (
            <div className={styles.modeTabs} role="tablist" aria-label="Qué hacer con este overlay">
              <button type="button" role="tab" aria-selected={manualMode === 'manejar'} onClick={() => setManualMode('manejar')}>
                <b>Manejar</b>
                <span>{kind === 'manual-tv' ? 'El partido y qué sale al aire' : kind === 'manual-marcador' ? 'Equipos, puntos, reloj y partidos' : kind === 'manual-sponsors' ? 'Subir y ordenar los logos' : 'Los títulos y cuál sale al aire'}</span>
              </button>
              <button type="button" role="tab" aria-selected={manualMode === 'diseno'} onClick={() => setManualMode('diseno')}>
                <b>Diseño</b>
                <span>{kind === 'manual-marcador' || kind === 'manual-tv' ? 'Estilo, qué se ve, marca y ubicación' : 'Marca, tipografías y ubicación'}</span>
              </button>
            </div>
          ) : null}

          {kind === 'manual-marcador' ? (
            <>
              {designing ? (
              <Step n={n('diseno')} title="El estilo" hint="Tocá uno: se guarda solo y OBS lo toma en menos de un minuto, con la misma URL.">
                <StylePicker value={manualStyle} onPick={setManualStyle} label="Estilo del marcador" />
              </Step>
              ) : null}
            </>
          ) : null}

          {kind === 'manual-formacion' && designing ? (
            <Step n={n('formacion')} title="Qué se ve" hint="Los planteles se escriben en Manejar, o se traen de un partido de G22.">
              <div className={styles.pair}>
                <Field label="Equipo">
                  <select value={side} onChange={(e) => setSide(e.target.value as typeof side)}>
                    <option value="ambos">Los dos</option>
                    <option value="local">Solo el local</option>
                    <option value="visita">Solo el visitante</option>
                  </select>
                </Field>
                <Field label="Cómo se dibuja">
                  <select value={formView} onChange={(e) => setFormView(e.target.value as typeof formView)} disabled={side === 'ambos'}>
                    <option value="auto">Automático (rugby: en la cancha)</option>
                    <option value="cancha">En la cancha</option>
                    <option value="lista">En lista</option>
                  </select>
                </Field>
              </div>
            </Step>
          ) : null}

          {isManual(kind) && (!manual || managing) ? (
            <div className={styles.createBox}>
              {manual ? (
                <div id="panel-manual" className={styles.embeddedPanel}>
                  <div className={styles.embeddedHead}>
                    <div>
                      <b>Panel de control</b>
                      <p className={styles.hint}>
                        {kind === 'manual-sponsors'
                          ? 'Subí los PNG en cada nivel. La vista previa de al lado se actualiza sola.'
                          : kind === 'manual-tv'
                            ? 'Cargá el partido y mandá cada gráfica con un toque. En la vista previa se ve lo mismo que en OBS.'
                          : kind === 'manual-titular'
                            ? 'Los textos y cuál sale al aire. La vista previa de al lado se actualiza sola.'
                            : 'Equipos, puntos, reloj, formaciones y estadísticas: todo el partido acá. Lo que cambies sale en el marcador, la formación y las estadísticas.'}
                      </p>
                    </div>
                    <div className={styles.createActions}>
                      <a className={styles.secondary} href={manual.key ? panelUrl : `/overlay/control/${manual.id}`} target="_blank" rel="noreferrer">Abrir en otra pestaña</a>
                      {manual.key ? (
                        <button type="button" className={styles.secondary} onClick={() => void copy(panelUrl, 'panel')}>{copied === 'panel' ? 'Link copiado' : 'Link para el celular'}</button>
                      ) : null}
                    </div>
                  </div>
                  <ControlPanel id={manual.id} embedded initialKey={manual.key} tv={kind === 'manual-tv'} />
                </div>
              ) : (
                <div role="status">
                  {manualError ? (
                    <>
                      <p className={styles.error}>{manualError}</p>
                      <button type="button" className={styles.primary} onClick={() => void createManual()} disabled={creating}>Reintentar</button>
                    </>
                  ) : <p className={styles.hint}>Creando el overlay y su panel…</p>}
                </div>
              )}
            </div>
          ) : null}

          {showsVisibility && designing ? (
            <Step n={n('visible')} title="Qué se ve">
              {hasScoreboard(kind) ? (
                <>
                  <Segment
                    label="Reloj"
                    value={clockMode}
                    options={[['normal', '34:12'], ['minutos', '34′'], ['oculto', 'Sin reloj']]}
                    onChange={setClockMode}
                  />
                  <Check label="Amarillas, rojas y sin-bin" checked={showCards} onChange={setShowCards} />
                  {kind !== 'partido' ? <Check label="Contador de tries de cada equipo" checked={showTries} onChange={setShowTries} /> : null}
                  {kind !== 'partido' && !isTv(kind) ? <Check label="Período junto al reloj (1T, 2T)" checked={showPeriod} onChange={setShowPeriod} disabled={clockMode === 'oculto'} /> : null}
                  {kind === 'manual-marcador' || isTv(kind) ? (
                    <Segment
                      label="Cómo se escriben los clubes"
                      value={nameMode}
                      options={[['auto', 'Automático'], ['siglas', 'Siglas'], ['completo', 'Nombre completo']]}
                      onChange={setNameMode}
                    />
                  ) : null}
                  {kind !== 'partido' && !isTv(kind) ? (
                    <Segment
                      label="Festejo del tanto"
                      value={celebration}
                      options={[['marcador', 'Sobre el marcador'], ['cinta', 'Cinta a lo ancho']]}
                      onChange={setCelebration}
                    />
                  ) : null}
                </>
              ) : null}
              {isScoreboardStyle(kind) || kind === 'tv' ? (
                <>
                  <Check label="Placa de quien anota (try, penal, tarjeta)" checked={plates} onChange={setPlates} />
                  <Check label="Placa de los cambios" checked={subs} onChange={setSubs} disabled={!plates} />
                  {kind !== 'partido' ? (
                    <Check label="Shot clock después de cada try (1:00)" checked={conversion} onChange={setConversion} />
                  ) : null}
                </>
              ) : null}
              {kind === 'manual-marcador' ? (
                <p className={styles.hint}>La cuenta de la conversión y las cuentas propias (TMO, tiempo médico) se manejan desde el panel.</p>
              ) : null}
              {showsHeaderToggle ? <Check label="Torneo, fase y zona arriba del marcador" checked={header} onChange={setHeader} /> : null}
              {!isManual(kind) && kind !== 'marcador' && kind !== 'barra' && kind !== 'compacto' && kind !== 'tira' ? (
                <Field label="Título (opcional)">
                  <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Por defecto, el nombre del torneo" maxLength={80} />
                </Field>
              ) : null}
              {isList(kind) ? (
                <div className={styles.pair}>
                  <Field label="Filas por página"><input type="number" min={1} max={12} value={rows} onChange={(e) => setRows(Number(e.target.value) || 6)} /></Field>
                  <Field label="Segundos por página"><input type="number" min={3} max={120} value={rotate} onChange={(e) => setRotate(Number(e.target.value) || 10)} /></Field>
                </div>
              ) : null}
            </Step>
          ) : null}

          {isScoreboardStyle(kind) || kind === 'tv' ? (
            <Step n={n('colores')} title={rules.colors ? 'Colores y nombres' : 'Nombres'} hint="Vacío = el color del club en G22, su nombre y la sigla que sale de él.">
              <Segment
                label="Cómo se escriben los clubes"
                value={nameMode}
                options={[['auto', 'Automático'], ['siglas', 'Siglas (MAR)'], ['completo', 'Nombre completo']]}
                onChange={setNameMode}
              />
              <p className={styles.hint}>
                {nameMode === 'auto'
                  ? 'Siglas en los marcadores chicos y el nombre completo en los anchos (zócalo, cápsula, línea, presentación).'
                  : nameMode === 'siglas'
                    ? 'La sigla en todos los marcadores.'
                    : 'El nombre completo en todos. En los marcadores chicos, un nombre largo se corta con puntos suspensivos.'}
              </p>
              <div className={styles.teams}>
                <ColorName label="Local" colors={rules.colors} color={homeColor} fallback={match?.home?.color ?? '#00a365'} onColor={setHomeColor} name={homeName} placeholder={teamAcronym(homeFull || match?.home?.name, match?.home?.short) || 'LOC'} onName={setHomeName} fullName={homeFull} fullPlaceholder={match?.home?.name ?? 'Nombre del club'} onFullName={setHomeFull} />
                <ColorName label="Visitante" colors={rules.colors} color={awayColor} fallback={match?.away?.color ?? '#2563eb'} onColor={setAwayColor} name={awayName} placeholder={teamAcronym(awayFull || match?.away?.name, match?.away?.short) || 'VIS'} onName={setAwayName} fullName={awayFull} fullPlaceholder={match?.away?.name ?? 'Nombre del club'} onFullName={setAwayFull} />
              </div>
              {!rules.colors ? (
                <PlanLock needs="colores">Con tu plan los marcadores salen con los colores de G22. Con el plan Colores elegís el color de cada club.</PlanLock>
              ) : null}
            </Step>
          ) : null}

          {designing ? <>
          <Step n={n('marca')} title="Marca y logo" hint="G22 Scores apoya la transmisión: su marca sale arriba o abajo a la derecha.">
            <Segment
              label="Marca de G22"
              value={brand}
              options={[['arriba-der', 'Arriba a la derecha'], ['abajo-der', 'Abajo a la derecha'], ...(rules.hideBrand ? [['no', 'Sin marca'] as [BrandPosition, string]] : [])]}
              onChange={setBrand}
            />
            {!rules.hideBrand ? <p className={styles.hint}>Sacar la marca de G22 es del plan Premium.</p> : null}
            {hasScoreboard(kind) ? (
              rules.tournamentLogo ? (
                <TournamentLogoField logo={logo} onLogo={setLogo} tournamentLogo={tournament?.logo ?? null} />
              ) : (
                <PlanLock needs="premium">El logo del torneo en el marcador es del plan Premium. Con tu plan va el logo de G22.</PlanLock>
              )
            ) : null}
          </Step>

          <details className={styles.advanced}>
            <summary>Tipografías{rules.fonts ? '' : ' · plan Colores'}</summary>
            <div className={styles.advancedBody}>
              {!rules.fonts ? (
                <PlanLock needs="colores">Con tu plan los gráficos usan las tipografías de G22. Con el plan Colores elegís las tuyas.</PlanLock>
              ) : null}
              {rules.fonts ? <>
              {rules.fontUpload ? (
                <FontUploadField
                  current={customKind === 'url' ? customValue : ''}
                  onUploaded={(url) => {
                    setCustomKind('url');
                    setCustomValue(url);
                    // Recién subida, que se vea: si ningún texto la usa, va en los títulos.
                    if (!usesCustom) setRoleFont('head', { family: 'propia' });
                  }}
                />
              ) : (
                <PlanLock needs="premium">Subir tu propia fuente (.woff2, .ttf, .otf) es del plan Premium. Con tu plan podés usar una de Google Fonts o el link a un archivo.</PlanLock>
              )}
              {ROLES.map((role) => {
                const font = fonts[role.id];
                const family = fontFamilyDef(font.family);
                return (
                  <div key={role.id} className={styles.fontRow}>
                    <span>{role.label}</span>
                    <select value={font.family} onChange={(e) => setRoleFont(role.id, { family: e.target.value })} aria-label={`Familia: ${role.label}`}>
                      {FONT_FAMILIES.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
                    </select>
                    <select value={font.weight} onChange={(e) => setRoleFont(role.id, { weight: Number(e.target.value) })} aria-label={`Peso: ${role.label}`}>
                      {(family?.weights ?? [400]).map((weight) => <option key={weight} value={weight}>{weightLabel(weight)}</option>)}
                    </select>
                  </div>
                );
              })}
              {usesCustom ? (
                <>
                  <Segment
                    label="De dónde sale la fuente propia"
                    value={customKind}
                    options={[['google', 'Google Fonts'], ['url', 'Link a un archivo'], ['local', 'Instalada en la PC']]}
                    onChange={setCustomKind}
                  />
                  <input
                    className={styles.search}
                    value={customValue}
                    onChange={(e) => setCustomValue(e.target.value)}
                    placeholder={customKind === 'google' ? 'Oswald' : customKind === 'url' ? 'https://…/mi-fuente.woff2' : 'Nombre exacto, como aparece en tu PC'}
                    aria-label="Fuente propia"
                  />
                  <Field label={`Ajuste de tamaño: ${Math.round(customScale * 100)}%`}>
                    <input type="range" min={0.5} max={1.5} step={0.05} value={customScale} onChange={(e) => setCustomScale(Number(e.target.value))} />
                  </Field>
                </>
              ) : <p className={styles.hint}>Elegí «Fuente propia» en cualquiera para usar una de Google Fonts, un archivo o una instalada en la PC.</p>}
              <button type="button" className={styles.linkButton} onClick={() => setFonts({ ...roleDefaults })}>{isTv(kind) ? 'Volver a las del paquete' : 'Volver a las de G22'}</button>
              </> : null}
            </div>
          </details>

          <details className={styles.advanced}>
            <summary>Ubicación, tamaño y fondo</summary>
            <div className={styles.advancedBody}>
              <Field label="Posición en pantalla">
                <select value={position} onChange={(e) => setPosition(e.target.value)}>
                  {kind === 'manual-sponsors' ? <option value="auto">Automática (según la forma)</option> : null}
                  {POSITIONS.map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                </select>
              </Field>
              <Field label={`Tamaño: ${Math.round(scale * 100)}%`}>
                <input type="range" min={0.5} max={2} step={0.05} value={scale} onChange={(e) => setScale(Number(e.target.value))} />
              </Field>
              {!isManual(kind) ? (
                <>
                  <Check label="Que aparezca y desaparezca sola" checked={cycle} onChange={setCycle} />
                  {cycle ? (
                    <div className={styles.pair}>
                      <Field label="Segundos en pantalla"><input type="number" min={3} max={3600} value={showFor} onChange={(e) => setShowFor(Number(e.target.value) || 15)} /></Field>
                      <Field label="Segundos oculta"><input type="number" min={1} max={3600} value={hideFor} onChange={(e) => setHideFor(Number(e.target.value) || 45)} /></Field>
                    </div>
                  ) : null}
                </>
              ) : null}
              <Field label="Fondo">
                <select value={background} onChange={(e) => setBackground(e.target.value)}>
                  <option value="">Transparente (OBS, vMix)</option>
                  {isTv(kind) ? TV_BACKDROPS.map(([id, label]) => <option key={id} value={id}>Fondo vivo: {label}</option>) : null}
                  <option value="verde">Verde chroma</option>
                  <option value="azul">Azul chroma</option>
                  <option value="negro">Negro (luma key)</option>
                </select>
              </Field>
            </div>
          </details>
          </> : null}
        </div>

        <aside className={styles.output} aria-label="Vista previa y URL">
          <Canvas src={previewUrl} title="Vista previa del overlay" className={styles.bigCanvas} />
          <p className={styles.previewNote}>{missing ? `Muestra con datos de prueba. ${missing}` : 'Así sale al aire, con los datos reales.'}</p>
          <div id="guardar">
            <LiveLink link={link} origin={origin} store={store} onChange={setLink} saveState={saveState} creating={creating} problem={isManual(kind) ? null : manualError} missing={missing} />
          </div>
          {link ? (
            <div className={styles.outActions}>
              <a href={url} target="_blank" rel="noreferrer">Abrir en otra pestaña</a>
              {!isManual(kind) ? <a href={`${url}${url.includes('?') ? '&' : '?'}prueba=1`} target="_blank" rel="noreferrer">Abrir en modo prueba</a> : null}
            </div>
          ) : null}
          <HowTo />
        </aside>
      </div>
    </>
  );
}

/* ─────────────── piezas ─────────────── */

/** Los estilos de marcador con su carátula: se elige viéndolos, no por el nombre. */
function StylePicker({ value, onPick, label }: { value: Kind; onPick: (kind: Kind) => void; label: string }) {
  const plan = useContext(PlanContext);
  return (
    <div className={styles.styleGrid} role="radiogroup" aria-label={label}>
      {SCOREBOARD_STYLES.map((item) => {
        const needs = requiredPlan(item.id);
        const locked = !planAtLeast(plan, needs);
        return (
          <button
            key={item.id}
            type="button"
            role="radio"
            aria-checked={value === item.id}
            className={styles.styleTile}
            disabled={locked}
            title={locked ? `Con el plan ${PLAN_LABELS[needs]}` : KIND_DEFS.get(item.id)?.hint}
            onClick={() => onPick(item.id)}
          >
            <img src={`/overlay-thumbs/${item.id}.webp`} alt="" width={240} height={135} loading="lazy" decoding="async" />
            <span>{item.label}</span>
            {locked ? <small>Plan {PLAN_LABELS[needs]}</small> : null}
          </button>
        );
      })}
    </div>
  );
}

function Step({ n, title, hint, children }: { n: number; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className={styles.step}>
      <header>
        <b aria-hidden="true">{n}</b>
        <div>
          <h2>{title}</h2>
          {hint ? <p>{hint}</p> : null}
        </div>
      </header>
      <div className={styles.stepBody}>{children}</div>
    </section>
  );
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className={styles.field}>
      <span>{label}</span>
      {children}
    </label>
  );
}

function Check({ label, checked, onChange, disabled = false }: { label: string; checked: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <label className={styles.check} data-disabled={disabled ? '' : undefined}>
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} disabled={disabled} />
      <span>{label}</span>
    </label>
  );
}

function Segment<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: ReadonlyArray<readonly [NoInfer<T>, string]>; onChange: (value: NoInfer<T>) => void }) {
  return (
    <div className={styles.segmentWrap}>
      <span>{label}</span>
      <div className={styles.segment} role="radiogroup" aria-label={label}>
        {options.map(([id, text]) => (
          <button key={id} type="button" role="radio" aria-checked={value === id} onClick={() => onChange(id)}>{text}</button>
        ))}
      </div>
    </div>
  );
}

function MatchSummary({ match, onClear, compact = false }: { match: PickedMatch; onClear?: () => void; compact?: boolean }) {
  return (
    <div className={styles.picked} data-compact={compact ? '' : undefined}>
      <div className={styles.pickedTeams}>
        <span><Crest src={match.home?.logo ?? null} name={match.home?.name ?? '?'} size={compact ? 22 : 30} />{match.home?.name ?? 'Partido elegido'}</span>
        {match.away ? <span className={styles.resultVs}>vs</span> : null}
        {match.away ? <span><Crest src={match.away.logo} name={match.away.name} size={compact ? 22 : 30} />{match.away.name}</span> : null}
      </div>
      {!compact && (match.when || match.context) ? <p className={styles.pickedMeta}>{[match.when, match.context].filter(Boolean).join(' · ')}</p> : null}
      {onClear ? <button type="button" className={styles.linkButton} onClick={onClear}>Cambiar</button> : null}
    </div>
  );
}

function ColorName({ label, color, fallback, onColor, name, placeholder, onName, fullName, fullPlaceholder, onFullName, colors = true }: {
  label: string; color: string; fallback: string; onColor: (value: string) => void; name: string; placeholder: string; onName: (value: string) => void;
  fullName: string; fullPlaceholder: string; onFullName: (value: string) => void;
  /** Sin el plan de colores, solo los nombres. */
  colors?: boolean;
}) {
  const safeFallback = /^#[0-9a-f]{6}$/i.test(fallback) ? fallback : '#00a365';
  return (
    <div className={styles.team}>
      <span className={styles.teamLabel}>{label}</span>
      {colors ? (
        <div className={styles.colorRow}>
          <input type="color" value={color || safeFallback} onChange={(e) => onColor(e.target.value)} aria-label={`Color ${label.toLowerCase()}`} />
          {color ? <button type="button" className={styles.linkButton} onClick={() => onColor('')}>Usar el del club</button> : <span className={styles.hint}>El del club</span>}
        </div>
      ) : null}
      <Field label="Nombre completo">
        <input value={fullName} maxLength={40} placeholder={fullPlaceholder} onChange={(e) => onFullName(e.target.value)} />
      </Field>
      <Field label="Sigla (3 letras)">
        <input value={name} maxLength={4} placeholder={placeholder} onChange={(e) => onName(e.target.value.toUpperCase())} />
      </Field>
    </div>
  );
}

function weightLabel(weight: number) {
  const names: Record<number, string> = {
    100: 'Thin', 200: 'ExtraLight', 300: 'Light', 400: 'Regular', 500: 'Medium',
    600: 'SemiBold', 700: 'Bold', 800: 'ExtraBold', 900: 'Heavy',
  };
  return `${weight} · ${names[weight] ?? ''}`;
}

/** Lo que el plan no incluye: qué falta y con qué plan se destraba. */
function PlanLock({ needs, children }: { needs: OverlayPlan; children: ReactNode }) {
  return (
    <p className={styles.planLock}>
      <span className={styles.planBadge} data-plan={needs}>Plan {PLAN_LABELS[needs]}</span>
      {children}
    </p>
  );
}

/**
 * El logo del torneo (premium): se sube un PNG o se pega el link. Sin logo
 * propio, al aire va el del torneo en G22 si lo tiene; si no, el de G22.
 */
/**
 * Subir la fuente propia (Premium). Queda en el overlay como `fuente=url:…` y
 * se usa en los textos que tengan «Fuente propia».
 */
function FontUploadField({ current, onUploaded }: { current: string; onUploaded: (url: string) => void }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const uploaded = current.includes('/overlay-fonts/');

  const upload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file, file.name);
      const response = await fetch('/api/overlay/fuente', { method: 'POST', body: form });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.url) throw new Error(body?.error ?? 'No se pudo subir la fuente.');
      setName(typeof body.name === 'string' ? body.name : file.name);
      onUploaded(String(body.url));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo subir la fuente.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className={styles.logoField}>
      <span className={styles.logoLabel}>Tu fuente</span>
      <div className={styles.logoActions}>
        <label className={styles.secondary}>
          {uploading ? 'Subiendo…' : uploaded ? 'Cambiar la fuente' : 'Subir tu fuente'}
          <input
            type="file"
            accept=".woff2,.woff,.ttf,.otf,font/woff2,font/woff,font/ttf,font/otf"
            hidden
            disabled={uploading}
            onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }}
          />
        </label>
        {uploaded ? <span className={styles.hint}>{name ? `«${name}» subida.` : 'Usando tu fuente subida.'}</span> : null}
      </div>
      <p className={styles.hint}>
        .woff2, .woff, .ttf u .otf, hasta 4 MB. Elegí «Fuente propia» en cada texto donde la quieras; al subirla por primera vez va en los títulos.
      </p>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
    </div>
  );
}

function TournamentLogoField({ logo, onLogo, tournamentLogo }: { logo: string; onLogo: (url: string) => void; tournamentLogo: string | null }) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const upload = async (file: File) => {
    setUploading(true);
    setError(null);
    try {
      const form = new FormData();
      form.append('file', file, file.name);
      const response = await fetch('/api/overlay/logo-torneo', { method: 'POST', body: form });
      const body = await response.json().catch(() => null);
      if (!response.ok || !body?.url) throw new Error(body?.error ?? 'No se pudo subir el logo.');
      onLogo(String(body.url));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'No se pudo subir el logo.');
    } finally {
      setUploading(false);
    }
  };

  const shown = logo || tournamentLogo;
  return (
    <div className={styles.logoField}>
      <span className={styles.logoLabel}>Logo del torneo en el marcador</span>
      <div className={styles.logoRow}>
        <span className={styles.logoPreview}>
          {shown ? <img src={shown} alt="Logo del torneo elegido" /> : <img src="/header-logo.png" alt="Logo de G22 (sin logo de torneo)" />}
        </span>
        <div className={styles.logoActions}>
          <label className={styles.secondary}>
            {uploading ? 'Subiendo…' : logo ? 'Cambiar el PNG' : 'Subir un PNG'}
            <input
              type="file"
              accept="image/png,image/webp,image/jpeg"
              hidden
              disabled={uploading}
              onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ''; }}
            />
          </label>
          {logo ? <button type="button" className={styles.linkButton} onClick={() => onLogo('')}>Sacar el logo</button> : null}
        </div>
      </div>
      <p className={styles.hint}>
        {logo
          ? 'Sale en los marcadores que llevan logo (cuadro, paneles, pestaña, presentación) y chico junto al reloj en los demás.'
          : tournamentLogo
            ? 'Sin subir nada se usa el logo del torneo en G22.'
            : 'Sin logo de torneo va el de G22. PNG con fondo transparente, hasta 4 MB.'}
      </p>
      {error ? <p className={styles.error} role="alert">{error}</p> : null}
    </div>
  );
}
