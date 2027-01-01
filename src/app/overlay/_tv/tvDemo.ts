import { applyScoreAction, defaultManualState, type ManualScoreState } from '@/lib/overlay/manualOverlay';
import type { OverlayFeed } from '@/lib/overlay/overlayFeedTypes';
import type { TvScene, TvSceneId } from '@/lib/overlay/tvShow';

/**
 * La muestra de la transmisión completa (`?prueba=1`): clubes, jugadores y
 * números inventados. `escena=` deja una fija; sin eso, corre un compilado.
 */

function crest(base: string, accent: string, letter: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 230"><path d="M100 4 192 34v88c0 52-40 86-92 104C48 208 8 174 8 122V34z" fill="${accent}"/><path d="M100 18 180 44v78c0 44-34 73-80 90-46-17-80-46-80-90V44z" fill="${base}"/><path d="M20 92h160v34H20z" fill="${accent}"/><text x="100" y="176" text-anchor="middle" font-family="Arial Black,Arial" font-weight="900" font-size="58" fill="${accent}">${letter}</text><circle cx="100" cy="58" r="19" fill="${accent}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

/** El lugar de la foto en la muestra: una figura dibujada, sin cara, con la camiseta del club. */
export function bust(base: string, accent: string, look: number): string {
  const skin = ['#d9a47c', '#8a5a3c', '#e6b998', '#b57a52', '#c98f66'][look % 5];
  const hair = ['#2a1b12', '#14100e', '#6b4423', '#1e1512', '#3a2617'][look % 5];
  const top = ['M116 104c-6-58 24-84 64-84s72 24 64 84c-8-26-16-36-28-40-26 8-52 8-76-2-14 8-20 20-24 42z', 'M118 98c-4-50 24-74 62-74s66 24 62 74c-10-24-30-34-62-34s-52 10-62 34z', 'M112 128c-14-76 22-112 70-112 46 0 78 32 68 108-6-26-14-44-34-56-30 14-60 12-80 2-16 14-20 34-24 58z'][look % 3];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 360 400"><defs><linearGradient id="s" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></linearGradient><clipPath id="b"><path d="M134 222c-70 16-112 42-122 178h336c-10-136-52-162-122-178-26 26-66 26-92 0z"/></clipPath></defs><path d="M146 176h68v56c-20 24-48 24-68 0z" fill="${skin}"/><path d="M146 196c20 22 48 22 68 0v22c-20 20-48 20-68 0z" fill="#000" opacity=".2"/><ellipse cx="116" cy="124" rx="11" ry="19" fill="${skin}"/><ellipse cx="244" cy="124" rx="11" ry="19" fill="${skin}"/><path d="M118 92c0-44 26-64 62-64s62 20 62 64c0 62-28 108-62 108s-62-46-62-108z" fill="${skin}"/><path d="${top}" fill="${hair}"/><g clip-path="url(#b)"><path d="M0 200h360v200H0z" fill="${base}"/><path d="M0 300h360v34H0zM0 356h360v12H0z" fill="${accent}"/></g><path d="M134 222c26 30 66 30 92 0l14 6c-32 44-88 44-120 0z" fill="${accent}"/><path d="M118 92c0-44 26-64 62-64s62 20 62 64c0 62-28 108-62 108s-62-46-62-108zM134 222c-70 16-112 42-122 178h336c-10-136-52-162-122-178-26 26-66 26-92 0z" fill="url(#s)"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

const CLUBS = [
  { name: 'Aurora Rugby', short: 'AUR', color: '#c8102e', logo: crest('#c8102e', '#ffffff', 'AR') },
  { name: 'Deportivo Cumbre', short: 'CUM', color: '#12356b', logo: crest('#12356b', '#ffd23f', 'DC') },
  { name: 'Atlético Delta', short: 'DEL', color: '#f4c20d', logo: crest('#f4c20d', '#111111', 'AD') },
  { name: 'Club del Faro', short: 'FAR', color: '#0b7a4b', logo: crest('#0b7a4b', '#ffffff', 'CF') },
  { name: 'Universitario Pampa', short: 'PAM', color: '#5b2a86', logo: crest('#5b2a86', '#ffffff', 'UP') },
  { name: 'Social La Ruta', short: 'RUT', color: '#e8662a', logo: crest('#e8662a', '#1b1b1b', 'LR') },
] as const;

const HOME_ROSTER = ['1 Juan Gómez', '2 Pedro Pérez', '3 Luis Díaz', '4 Tomás Romero', '5 Franco Ruiz', '6 Martín Sosa', '7 Nicolás Acosta (C)', '8 Bruno Benítez', '9 Gastón Medina', '10 Simón Herrera',
  '11 Joaquín Suárez', '12 Agustín Aguirre', '13 Ramiro Giménez', '14 Emilio Molina', '15 Ignacio Castro', '16 Diego Rojas', '17 Ciro Ortiz', '18 Hugo Silva', '19 Pablo Vera', '20 Iván Luna', '21 Matías Paz', '22 Leo Ríos', '23 Teo Vega'];
const AWAY_ROSTER = ['1 Marcos Ibáñez', '2 Santino Correa', '3 Darío Quiroga', '4 Lautaro Farías', '5 Gabriel Ponce', '6 Kevin Arias', '7 Julián Peralta', '8 Facundo Leiva (C)', '9 Tobías Roldán', '10 Valentín Cabrera',
  '11 Alan Godoy', '12 Mateo Figueroa', '13 Lucas Navarro', '14 Bautista Ojeda', '15 Felipe Montes', '16 Rodrigo Soto', '17 Elías Maldonado', '18 Axel Cáceres', '19 Germán Villalba', '20 Oscar Bravo', '21 Nahuel Toledo', '22 Dante Ferreyra', '23 Milo Barrios'];

export function demoTvState(nowMs: number): ManualScoreState {
  const base = defaultManualState('marcador');
  const at = (minute: number) => minute * 60;
  return {
    ...base,
    title: 'Torneo de prueba · Fecha 7',
    status: 'vivo',
    period: '2T',
    home: { ...base.home, ...CLUBS[0], score: 24, players: HOME_ROSTER },
    away: { ...base.away, ...CLUBS[1], score: 17, players: AWAY_ROSTER },
    clock: { running: true, base: at(63) + 12, startedAt: new Date(nowMs).toISOString(), countdown: false, limit: at(80) },
    events: [
      { id: 'd1', type: 'try', team: 'home', player: '14 Emilio Molina', at: at(7), points: 5 },
      { id: 'd2', type: 'conversion', team: 'home', player: '10 Simón Herrera', at: at(8), points: 2 },
      { id: 'd3', type: 'try', team: 'away', player: '8 Facundo Leiva', at: at(16), points: 5 },
      { id: 'd4', type: 'conversion', team: 'away', player: '10 Valentín Cabrera', at: at(17), points: 2 },
      { id: 'd5', type: 'penalty_goal', team: 'home', player: '10 Simón Herrera', at: at(28), points: 3 },
      { id: 'd6', type: 'try', team: 'home', player: '7 Nicolás Acosta', at: at(38), points: 5 },
      { id: 'd7', type: 'conversion', team: 'home', player: '10 Simón Herrera', at: at(39), points: 2 },
      { id: 'd8', type: 'try', team: 'away', player: '11 Alan Godoy', at: at(47), points: 5 },
      { id: 'd9', type: 'conversion', team: 'away', player: '10 Valentín Cabrera', at: at(48), points: 2 },
      { id: 'd10', type: 'penalty_goal', team: 'away', player: '10 Valentín Cabrera', at: at(55), points: 3 },
      { id: 'd11', type: 'yellow_card', team: 'away', player: '6 Kevin Arias', at: at(60), points: 0 },
    ],
    stats: [
      { id: 's1', label: 'Posesión', home: '56%', away: '44%' },
      { id: 's2', label: 'Tackles', home: '84', away: '97' },
    ],
  };
}

const row = (club: number, position: number, played: number, won: number, diff: number, points: number) => ({
  position, teamId: null, name: CLUBS[club].name, logo: CLUBS[club].logo, played, won, drawn: 0, lost: played - won,
  pointsFor: 0, pointsAgainst: 0, diff, bonus: 0, points, form: null, group: null,
});

export function demoTable(): OverlayFeed {
  return {
    kind: 'tabla', title: 'Torneo de prueba', subtitle: 'Zona A', logo: null,
    table: { sport: 'rugby', rows: [row(2, 1, 6, 5, 88, 26), row(0, 2, 6, 5, 61, 24), row(4, 3, 6, 4, 23, 19), row(1, 4, 6, 3, 9, 16), row(3, 5, 6, 1, -70, 6), row(5, 6, 6, 0, -111, 2)] },
  };
}

export function demoLeaders(): OverlayFeed {
  const line = (rank: number, name: string, club: number, value: number) => ({ rank, name, club: CLUBS[club].name, clubLogo: CLUBS[club].logo, value, matches: 6 });
  return {
    kind: 'goleadores', title: 'Torneo de prueba', subtitle: null, logo: null,
    leaders: { stat: 'puntos', label: 'Goleadores', unit: 'pts', official: false, rows: [line(1, 'Simón Herrera', 0, 78), line(2, 'Valentín Cabrera', 1, 71), line(3, 'Rafael Costa', 2, 64), line(4, 'Pedro Salas', 4, 49), line(5, 'Joel Mena', 3, 37)] },
  };
}

export function demoRound(bonus = 0): OverlayFeed {
  const match = (id: string, home: number, away: number, status: string, score: [number, number]) => ({
    id, status, date_time: null, sport_id: 'rugby', score: { home: score[0], away: score[1] }, clock: null,
    homeClub: { name: CLUBS[home].name, short_name: CLUBS[home].short, primary_color: CLUBS[home].color, logo: CLUBS[home].logo },
    awayClub: { name: CLUBS[away].name, short_name: CLUBS[away].short, primary_color: CLUBS[away].color, logo: CLUBS[away].logo },
  });
  return { kind: 'fecha', title: 'Torneo de prueba', subtitle: 'Fecha 7', logo: null, matches: [match('r1', 2, 3, 'live', [19 + bonus, 12]), match('r2', 4, 5, 'final', [31, 8])] };
}

const DEMO_TEXT: Partial<Record<TvSceneId, Partial<TvScene>>> = {
  jugador: { team: 'home', title: '10 Simón Herrera', subtitle: '78 puntos en el torneo', kicker: 'Figura del partido' },
  cambio: { team: 'home', title: '16 Diego Rojas', subtitle: '2 Pedro Pérez' },
  rotulo: { title: 'Lucía Fernández', subtitle: 'Relato', kicker: 'En vivo' },
  tmo: { team: 'home', tone: 'espera' },
  cuenta: { seconds: 300 },
  placa: { title: 'Ahora se viene' },
  festejo: { team: 'home', title: 'TRY' },
  etiqueta: { title: 'Ventaja', team: 'home' },
  comparar: {
    players: [{ team: 'home', name: '10 Simón Herrera', photo: bust('#c8102e', '#ffffff', 0), detail: 'Apertura' }, { team: 'away', name: '10 Valentín Cabrera', photo: bust('#12356b', '#ffd23f', 1), detail: 'Apertura' }],
    rows: [{ label: 'Puntos', home: '78', away: '71' }, { label: 'Tries', home: '4', away: '6' }, { label: 'Tackles', home: '52', away: '38' }, { label: 'Metros', home: '410', away: '465' }, { label: 'Quiebres', home: '9', away: '7' }],
  },
  titulares: {
    team: 'home',
    players: [['14 Emilio Molina', '6 tries'], ['10 Simón Herrera', '78 puntos'], ['7 Nicolás Acosta', '61 tackles'], ['15 Ignacio Castro', '5 tries'], ['8 Bruno Benítez', '54 tackles']].map(([name, detail], look) => ({ team: 'home', name, photo: bust('#c8102e', '#ffffff', [4, 0, 3, 2, 1][look]), detail })),
  },
  ficha: {
    team: 'home', title: '10 Simón Herrera', subtitle: 'Apertura · Aurora Rugby', photo: bust('#c8102e', '#ffffff', 0),
    facts: ([['24', 'Edad'], ['100', 'Partidos'], ['78', 'Puntos'], ['4', 'Tries']] as const).map(([value, title]) => ({ icon: 'estrella', logo: null, value, title, detail: '' })),
  },
  aviso: {
    team: 'home', kicker: 'Partido 100', title: '10 Simón Herrera',
    facts: [
      { icon: 'camiseta', logo: null, value: '100', title: 'Partidos', detail: 'Con la camiseta del club' },
      { icon: 'trofeo', logo: null, value: '78', title: 'Puntos', detail: 'En el torneo' },
      { icon: 'estrella', logo: null, value: '', title: 'Debutó en 2021', detail: 'Ante Club del Faro' },
    ],
  },
};

export function demoScene(id: TvSceneId, nowMs: number, extra: Partial<TvScene> = {}): TvScene {
  return { id, at: new Date(nowMs).toISOString(), seconds: 0, team: null, kicker: '', title: '', subtitle: '', tone: 'espera', ...DEMO_TEXT[id], ...extra };
}

/** El compilado: qué pasa en cada momento de la muestra (segundos). */
const REEL: Array<[number, (state: ManualScoreState, now: number) => ManualScoreState]> = [
  [2, (state, now) => applyScoreAction(state, { event: { team: 'home', type: 'try', player: '14 Emilio Molina' } }, now)],
  [10, (state, now) => ({ ...state, shot: null, tv: { ...state.tv, scene: demoScene('tmo', now) } })],
  [14, (state, now) => ({ ...state, tv: { ...state.tv, scene: demoScene('tmo', now, { tone: 'si' }) } })],
  [18, (state, now) => ({ ...state, tv: { ...state.tv, scene: demoScene('estadisticas', now) } })],
  [25, (state, now) => ({ ...state, tv: { ...state.tv, scene: demoScene('tabla', now) } })],
  [32, (state, now) => ({ ...state, tv: { ...state.tv, scene: demoScene('jugador', now) } })],
  [38, (state, now) => ({ ...state, tv: { ...state.tv, scene: demoScene('local', now) } })],
  [46, (state, now) => ({ ...state, tv: { ...state.tv, scene: demoScene('cortina', now, { seconds: 2 }) } })],
  [48.5, (state, now) => ({ ...state, tv: { ...state.tv, scene: demoScene('presentacion', now) } })],
  [56, (state) => ({ ...state, tv: { ...state.tv, scene: null } })],
  [58, (state, now) => ({ ...state, tv: { ...state.tv, scene: demoScene('aviso', now) } })],
  [70, (state) => ({ ...state, tv: { ...state.tv, scene: null } })],
];
export const REEL_SECONDS = 72;

/** Programa el compilado; devuelve cómo cortarlo. */
export function playReel(apply: (update: (state: ManualScoreState) => ManualScoreState) => void, reset: () => void): () => void {
  let timers: number[] = [];
  const run = () => {
    reset();
    timers = REEL.map(([at, step]) => window.setTimeout(() => apply((state) => step(state, Date.now())), at * 1000));
    timers.push(window.setTimeout(run, REEL_SECONDS * 1000));
  };
  run();
  return () => { for (const timer of timers) window.clearTimeout(timer); };
}
