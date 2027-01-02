/*
 * La temporada completa, para los dos modos. En Mi Club fundás un club y subís por una pirámide armada; en el Modo
 * carrera tomás uno real y jugás en su liga de verdad (`real`). Jugás la liga de tu división y la copa,
 * y con los créditos y los puntos de entrenamiento lo hacés crecer. Todo sale de la semilla guardada en `rng`.
 */
import { modalidadDe } from '../data/modalidad.ts';
import { ASKED, capacity, GRADE, LAWN, people, PERMIT, sizeHolding, SIZES, turnout, type Ground } from '../data/ground.ts';
import { createRng, hashSeed, rngFromState, type Rng } from '../../career/engine/random.ts';
import { esCorta, MODALIDADES, rearrange, enOrden, realNames, spare, BENCH, bestTeam, clamp, CLUBS, clubTactics, defaultTactics, exact, feetOf, findClub, footOf, levelAs, locally, makePlayer, makeSquad, origin, originalClub, juegaDe, skillLabel, conPuesto, porAprender, susPuestos, POS_LABEL, type Pos, ovr, ovrAt, ovrIn, POSITIONS, rawFor, levelCargado, moved, rawLevel, rawTeam, slotsOf, STARTERS, teamAs, teamLevel, type Club, type Gender, type MatchTeam, type Player, type SkillKey, type Sport, type Tactics, nameOf, claveOf, worldly, starPlayer } from '../data/model.ts';
import type { Difficulty, Planilla } from '../match/core.ts';
import { sumar } from './cuenta.ts';
import { conferencia, PROMESA, type Momento } from './prensa.ts';
import { cuentaDe, estudiada, estudioDe, recordar, REVANCHA, type Cuenta, type Estudio, type Memoria } from './pica.ts';
import { figuraDe, LLAMADOS, rompio, type Jugo } from './jornada.ts';
import { BET_EVERY, BETS, divisionsOf, openKids, openLevels, push, RISE_AGE, WIDE, toPlayer, turnKids, youthTour, divisionOf, ovrGrow, type Molde, type Kid, type Nursery, type Youth, SUBEN, RITMO, RITMO_AGE } from './inferiores.ts';
import { completar } from './planteles.ts';
import { convocados, DURA, juvenil, paisDe, VENTANAS } from './sub20.ts';
import type { Conf } from '../data/eras.ts';
import { evened, fechas, siguen, zoneRounds } from './formato.ts';
import { SHIELD, SHIELD_FIRST, SHIELD_LEAGUE, shieldRun, type Shield } from './escudo.ts';
import type { Nat } from './nacional.ts';
import type { Mio } from './campeonatos.ts';
import type { Sev } from './sevens.ts';
import type { Ico } from './iconos.ts';
import type { Riv } from './rival.ts';
import { stepFigura, type Fig } from './figura.ts';
import { avisoPases, pasesBlock, ventana as pases } from './ventanas.ts';
import { newEyes, stepEyes, type Ojeado } from './ojeo.ts';
import { abrir, cualVida, cuantosSuben, despues, estiron, gratis, listo, salidas, seIria, seVa, SUBIR, vacio, type Am, type Cierre } from './acercan.ts';
import type { Ano } from './copas.ts';
import type { Palmares } from './palmares.ts';
import type { Vidas } from './vida.ts';
import { CLASICO_PLUS, clasicoDe, elegido } from '../data/clasicos.ts';
import { especial } from '../data/especiales.ts';
import { awayFrom, homeOf as originOf, isFranchise, proCards, prosOf, withPros } from '../data/origen.ts';
import { legendPlayer, legendsLeft } from '../data/legends.ts';
import { lograda, LOGROS, logroOf, logrosDe } from '../data/logros.ts';
import { TOTS } from '../data/tots.ts';
import { semanal, TOTW, type Totw } from '../data/totw.ts';
import { mejoresLeft, mejorPlayer } from '../data/mejores.ts';
import { AL_MUNDIAL, encajar, escala, LIGA_MUNDIAL, REPECHAJE, reparto } from './mundial.ts';
import { contBase, CONTI_DAYS, contiAt, contiGames, contiTables, FOREIGN, foreignOf, GROUP_DAYS, inConti, openConti, PARTNER, SIDE, stepConti, type Conti } from './continental.ts';
import { alive, cashOf, costOf, DILEMMAS, drawDilemma, ripeNow, type Ask, type Effect, type Thread, type When } from './decisions.ts';
import { isIdol, loyalty, remember, rename, trophiesOf, worth, type Bio, type Ex, type Legend, type Party, type Trophy } from './legacy.ts';
import { budgetOf, crowd, enTabla, goalDone, goalsFor, goalText, MAX_STAFF, NEW_RUN, NO_STAFF, SCOUTED, sponsorsFor, wageText, STAFF, staffCost, verdict, type Goal, type Role, type Run, type Sponsor } from './office.ts';
import { fresh, ALBUM_STEP, bandOf, cards, cardSale, NEW_UT, packCost, packsFor, SEASON, without, type Pack, type Shop, type Ut } from './packs.ts';
import { cartaSale, price, salePrice } from './carta.ts';
import { AMATEUR, CONTRATOS_SRA, FECHAS, mediaDe, PAGA_SELECCION, redondo, SELECCION, SPONSORS, TOPE_ARG } from '../data/sueldos.ts';
import { acepta, calorDe, cobraMultas, cuentaMinutos, pactado, pasaTope, tienta, type Terminos } from './firma.ts';
import { baseDe, CAE as PISO_LIGA, cambio, cantera, destino, enRanking, formacion, ligaDe, MEJORA, origen, otroAnio, plataDe, precioDe, puntos, raizDe, ranking, techoDe, type Puesto, type Rk } from './ligas.ts';
import { crecenArmadas, puestosDeHoy, rankingLigas } from './ranking.ts';
import { balance, despide, nuevoManager, objetivos, revisar, revisiones, vaMal, type Exigencia, type Manager } from './jefatura.ts';
import type { Tr } from './traspasos.ts';
export { price, salePrice };
import { convertNoa, following, FORMAT, isNoa, noaZones, opening, regional, reIds, reTable } from './noa.ts';
import { SCORES, shareOut, tallyOf, tallySide } from './scorers.ts';
import { ENTRA, puntosDe, type Relevo } from './simuladas.ts';
import { NOMBRE, premiosDe, propios, IDEAL, type Premios } from './premios.ts';
import { congelar, enAlbum, pegar, type Recuerdo, type Titulo } from './album.ts';
import { anotarPuntaje } from './clima.ts';
import { cinco, conAnios, responder, type Trato } from './trato.ts';
import { atrae, crecenSueldos, patroEn, sueldoEn, topeAnual } from './salarios.ts';
import { anotar as anotarRecords, pasaron, topes, type Records, type Suyo } from './records.ts';
import { areaOf, caben, COPAS, entran, isOwn as esMia, LEAST, leagueById, ONE_ROUND, torneoDe, type ClaveCopa, type Fmt, type OwnDivision, type SharedCup } from '../data/leagues.ts';
import { inventClub } from '../data/invent.ts';
import { plansFor, type Plan } from './caminos.ts';
import { allowed, cupAfter, FINAL, type Path } from './clubcups.ts';
import { conFijos, conPropia, copaLand, guardable, LAND_NAME, landOf, lift, openCupos, paisDe as paisDeLiga, rollYear, SIDE_NAME, type Cupos, type Propia } from './cupos.ts';
import { clubsOf, isApart, regionInfo, regionOf, regionsFor, shapeOf, type Region } from '../data/regions.ts';
import { ligaConContrato } from '../data/profesional.ts';
import { isAmateur, LOCAL_STEP, LOCAL_TOP, shownLocal, toLocal, toWorld } from '../data/scale.ts';
import { cierraJokers, vuelven as vuelvenPrestados } from './prestamos.ts';
import { jugado, KEEP_FOTOS, sacar, type Foto } from './fotos.ts';
import { cupRec, KEEP_YEARS, scoreOf, stepOf as cupStep, type CupRec, type LeagueRec, type Step, type Who, type YearRec } from './memory.ts';
import { clearSheets, flip, pairUp, swapIds, swapNames } from './relocate.ts';
import { EURO_LAND, EURO_NAME, EURO_SIDES, euroDrop, openEuro, rollEuro, type Euro } from './eurocopas.ts';
import { type Ajeno, type Tier, bajanDe, below, byRun, climbs, commonCups, confOf, crossSeeds, drawCup, drawEuro, drops, extraAfter, extraFor, farIn, fitConf, fmtOf, inLocal, laps, mixes, openReal, ownCut, playoffs, reshuffle, rise, type Common, type Edit, type Extra, type Mix, type Mixed, type Real, type Roster, accesos, alDia as formatoAlDia, comoSube, conDos, cruces, mitad, porSubir, propiosDe, turnoEn } from './real.ts';
import { acomodar, edicion, hondura, medidas, type Piso } from './rearme.ts';
import { jugarVeco, vaAlVeco, VECO, zonasVeco } from './veco.ts';
import { spotFor, type Places, type Zone } from './zones.ts';
import { llevan, objetivosOf, stepOf, WEEK_PRIZES, weeklyOf, type Streak } from './weekly.ts';
import { nivelSeleccion, calledAway, PLANTEL, puedeIr, WINDOW, windowsOf } from './windows.ts';
import { REGLA_ORDEN, reglaDe, UNIONES, type Regla } from '../data/reglas.ts';
import { alSiete, otroAnioSiete, pideSiete, ponerSietes, SIETE, sieteBlock } from './siete.ts';
import { sieteEn, sieteFecha } from './campeonatos.ts';
import { cunaDe, franchiseOf, SRA, sraRounds, SUB_GAP } from './super-rugby.ts';
import { enSumada } from './uniones-sra.ts';
import { boost, DRAFT_LEAGUES, draftOver, onClock, openDraft, runDraft, take, type Draft } from './draft.ts';
import { fullName, roundOut, SIZE } from './plantel.ts';
import { buildDays, kept, placeOf, MAX_STAGE, NO_WORKS, stands, withParts, workCost, workDays, WORKS, type Build, type Work } from './works.ts';
import { countryOf, folkOf } from '../data/names.ts';
import { allSquads, squadOf } from '../data/squads.ts';
import { ajuste } from '../data/nivel-mundial.ts';
import { genteAlDia } from '../data/gente.ts';
import { alDia, rebautizar, type Nombres } from '../data/nombres.ts';
import { bajo, evenLevel, evenMap, evenSteps, type Vara } from './parejo.ts';
import { COMODIN, conMejoras, cual, gastar, mejoraBlock, sinMejoras, sortear } from './mejoras.ts';
import { fixture, quick, splitRounds, roundName, seeded, table, winnerOf, type Result, type Row } from './league.ts';
import { bracketOf, emptyBracket, type Stage } from './bracket.ts';
import { llaveDe, ramasDe, type Ramas } from './llave.ts';
import { cuts } from '../data/past.ts';
import { comunGames, groupDays, openComun, playComun, comunDays, esTurno, stepComun, turnoDe, TURNOS, type Comun, type Turno } from './comun.ts';
import { blankBracket, cutDays, elsewhere, koDays, koSeeds, openKo, playKo, playTour, sortConf, stepKo, relegated, type Around, type Lados, type Tour } from './around.ts';
import { afterFinal, firstGroup, GRUPOS, groupsOf, LEVELS, LOW_CUT, openGrupos, PER, qualifiers, TOP_CUT, turnGrupos, zonaOf } from './grupos.ts';

/** 2: `live`, el partido empezado y sin terminar. 3: patrocinador, objetivos, cuerpo técnico, hinchada y decisiones.
    4: contratos, historial, liga continental, obras, dirigencia y desafío semanal.
    5: la pirámide real del Modo carrera y los sobres de Mi Club. */
export const CAREER_VERSION = 5;
/** La de Mi Club con las regiones a la par: una app vieja, sin actualizar, no la abre con la escala equivocada. */
export const EVEN_VERSION = 6;
export const ME = 'yo';
export type Facility = 'estadio' | 'entrenamiento' | 'inferiores' | 'medico';
export const FACILITIES: { id: Facility; label: string; hint: string; /** Lo que hace en Mi Club, si es otra cosa. */ ut?: string }[] = [
    { id: 'estadio', label: 'Estadio', hint: 'Más tribuna y más ingresos por partido de local.' },
    { id: 'entrenamiento', label: 'Centro de entrenamiento', hint: 'Más puntos de entrenamiento por fecha.', ut: 'Con cada mejora de los sobres elegís entre más habilidades.' },
    { id: 'inferiores', label: 'Juveniles', hint: 'En las inferiores crecen más rápido y llegan más lejos.' },
    { id: 'medico', label: 'Cuerpo médico', hint: 'Recuperan antes y se lesionan por menos fechas.' },
];
/** `MAX_SIGN`: fichajes por temporada. */
export const MAX_LEVEL = 5, MAX_SQUAD = SIZE + 5, MAX_SIGN = 6;
/** Cuántos entran en el plantel. En Mi Club se juntan cartas: no hay tope. */
/** El lugar que hay en el plantel. Cada joker médico trae el suyo mientras dura la lesión. */
export const squadMax = (c: Pick<Career, 'ut' | 'squad' | 'files'>) => (c.ut ? Infinity : MAX_SQUAD + c.squad.filter((p) => c.files[p.id]?.pr?.jk).length);
export interface Season { n: number; /** A dónde va de verdad (-1 sube, 1 baja), si el cambio de formato movió lo que decía la tabla. */ pasa?: number; /** Cómo quedaron las tablas y los cuadros. */ foto?: Foto; /** Ganó el Apertura. */ ape?: 1; /** Los premios de la liga. */ aw?: Premios; /** La primera etapa del año, donde hay dos. */ pre?: { div: number; pos: number; cup: string }; /** -1 es la Liga Continental de las partidas de antes. */ div: number; /** Hasta dónde llegó en la Copa Continental. */ conti?: string; /** Y en la copa por el ascenso a la Liga Mundial. */ sube?: string; pos: number; cup: string; move: -1 | 0 | 1; /** Hasta dónde llegó en la copa de la división. */ local?: string; /** Cómo se llamaba esa copa, en una pirámide real: se le puede cambiar el nombre o sacarla. */ copaN?: string; /** La copa internacional: cómo se llamaba y hasta dónde llegó. */ inter?: [string, string]; /** Y las otras que jugó. */ mas?: [string, string][]; /** Hasta dónde llegó en el playoff por el ascenso, en las categorías regionales. */ asc?: string; /** Objetivos cumplidos. */ goals?: number; /** Hasta dónde llegó en la Copa de Campeones. */ champs?: string; /** Cómo se llamaba, si no era esa. */ extra?: string; /** Las copas que ganó ese año antes de la última. */ cups?: string[]; /** Goleador y figura del año. */ top?: { name: string; g: number }; star?: string; /** Cómo terminaron la liga y las copas. Falta en las temporadas de antes. */ rec?: YearRec; /** En qué lugar quedó para clasificar, si la final lo cambió: primero el campeón, después el otro finalista y el resto según la tabla. */ place?: number }
/** Un rival quiere a una de tus figuras. */
export interface Bid { pid: string; club: string; pay: number; /** Lo que se va negociando. */ t?: Trato }
export interface Career {
    /** El ranking de ligas. Sin él, cada una vale lo de siempre. */ rk?: Rk; /** De qué liga viene cada uno del mercado. */ vienen?: Record<string, string>; /** En qué puesto del ranking mundial terminó cada club el año anterior. */ rkc?: Record<string, number>; /** Los de otros clubes que ya se descubrieron ojeando. */ vistos?: string[];
    v: number; sport: Sport; gender: Gender; rng: number; season: number; /** Los torneos a los que se les cambió el nombre: del que trae el juego al que se eligió. */ nombres?: Record<string, string>;
    you: Club; squad: Player[]; tactics: Tactics;
    credits: number; points: number; fac: Record<Facility, number>;
    divs: string[][]; div: number; results: Result[];
    /** Cuánto se acercan este año los de Primera que ya pasaste. */ near?: Record<string, number>;
    /** En la escala pareja de Mi Club (`parejo.ts`). Las partidas de antes no la tienen y siguen con la suya. */ even?: boolean; /** Con qué vara se mide esa escala. Sin el dato, la de antes. */ vara?: 2;
    cal: { k: 'liga' | 'copa' | Turno | 'conti' | 'campeones' | 'reclas' | 'ascenso'; n: number }[]; day: number;
    cup: { size: number; pairs: [string, string][]; results: Result[]; out: string | null; /** Los que esperan en la ronda siguiente. */ byes?: string[]; /** Las rondas jugadas. */ ko?: Result[][]; /** Los clasificados, si los playoffs se cruzan con los de otra liga. */ seeds?: string[] };
    /** El Apertura de este año, cuando ya tiene campeón: desde ahí se juega el Clausura. */ ape?: { champion: string; out: string | null; ko: Result[][] };
    /** La copa de la división, en Mi Club. */ local?: Comun | null; /** La copa internacional que se le dio a la liga, y las que se sumaron después. */ inter?: Comun | null; cup3?: Comun | null; cup4?: Comun | null;
    market: Player[]; /** Lo que se va negociando por los del mercado, por id. */ tratos?: Record<string, Trato>; adj: Record<string, number>; history: Season[];
    /** Lo que pasó en la última fecha, para contarlo en pantalla. */
    news: string[]; nextId: number;
    /** Temporada terminada: falta pasar a la siguiente. */
    closed: Season | null;
    /** Hay un partido empezado a mano. Si la partida se abre así, ese partido se perdió. */
    live: boolean;
    sponsor: Sponsor | null; /** Lo que ofrecen mientras no hay patrocinador. */ offers: Sponsor[];
    goals: Goal[]; run: Run; staff: Record<Role, number>; /** De 0 a 100. */ fans: number;
    /** Mundial de Clubes: lo juega quien ganó la Copa Continental el año anterior. Los rivales y hasta dónde se llegó. */
    champs: { rivals: string[]; out: string | null; /** El grupo es de ida y vuelta. */ laps?: 2; /** El torneo real que se juega en su lugar. */ name?: string; /** Lo que creció cada rival con su país, en las copas de América. */ by?: Record<string, number>; /** El resto del cuadro, que no se ve jugar. */ ramas?: Ramas; /** Cómo siguió sin el club, si quedó afuera. */ fin?: Result[]; /** Las que ya ganó este año. */ before?: string[]; /** Días de copa que son de las anteriores. */ skip?: number; /** La copa que se juega después de esta, pase lo que pase. */ then?: string; /** Los partidos que ya jugó. */ log?: Step[]; /** Arranca con una fase previa. */ previa?: boolean; /** El grupo, en las copas que lo tienen: quiénes son y cómo salieron. */ grp?: { ids: string[]; results: Result[] } } | null;
    /** La decisión pendiente, si hay. Las ya vistas en la temporada no se repiten. */
    ask: Ask | null; asked: string[];
    /** Los de la división de arriba de Primera: la Liga Mundial de Clubes o, en las temporadas empezadas cuando existía, la Liga Continental. */ cont: string[]; /** La de arriba es la Liga Mundial (`mundial.ts`). */ mun?: true; /** La Copa Continental de Mi Club, la juegue o no el club. */ conti?: Conti;
    /** Contrato e historial de cada uno del plantel, por id. */ files: Record<string, Bio>;
    /** Los que ya no están. */ legends: Legend[]; /** Despedidas por mostrar. */ byes: Legend[]; /** Los que juegan en otro club. */ ex: Ex[];
    /** Ganados, empatados y perdidos contra cada rival, desde siempre. */ h2h: Record<string, [number, number, number]>; /** De qué se acuerda cada rival. */ memo?: Memoria;
    /** Quien dirige y su relación con la jefatura, en el Modo carrera. Falta en las partidas de antes: ahí nadie lo despide. */ dt?: Manager;
    bid: Bid | null; /** Confianza de la dirigencia, de 0 a 100. */ trust: number; /** Fichajes hechos en la temporada. */ signed: number;
    works: Record<Work, number>; /** La obra en marcha. */ site: { id: Build; left: number } | null;
    /** Títulos por festejar. */ party: Party[];
    /** Lo que quedó abierto de otras decisiones, y las últimas que salieron. */ threads: Thread[]; recent: string[];
    /** El desafío semanal: cómo va y cuántos se cumplieron. */ week: Streak; weeks: number;
    /** La pirámide real, en el Modo carrera. */ real: Real | null; /** Los sobres, en Mi Club. */ ut: Ut | null;
    /** De dónde salen los otros torneos del año: la semilla y cómo llegó cada club. Falta en las partidas de antes. `was`: los clubes que entraron a mitad de año por la mudanza, y a quién reemplazó cada uno. */ open?: { seed: number; adj: Record<string, number>; was?: Record<string, string>; /** También se sorteó el calendario de las otras ligas. */ draw?: boolean };
    /** Los clubes armados a mano o inventados que juegan en esta partida, sin su plantel: así se los encuentra aunque ya no estén en la lista. */ guests?: Club[];
    /** Qué división de Mi Club es la de Desarrollo, si se la sumó, y los clubes que entran el año que viene. */ dev?: number; devIn?: string[];
    /** La región de Mi Club, si no es la Argentina. */ region?: Region; /** El nivel de los de afuera en la liga internacional, si no es el de siempre. */ top?: number;
    /** Las copas del año que terminaron y no quedan en otro lado, los campeones por anunciar y el último cambio de temporada que se vio. */ done?: CupRec[]; tell?: CupRec[]; seen?: string; /** La fecha de la última conferencia de prensa, y si se prometió ganar el próximo. */ prensa?: number; promete?: 1; /** La historia de cada club (`vida.ts`). */ vidas?: Vidas; /** Quién ganó cada torneo, año por año (`palmares.ts`). */ palm?: Palmares;
    /** Los que se están ojeando, en el Modo carrera. */ eyes?: Ojeado[];
    /** Si el club es amateur o profesional: lo que se eligió (sin elegir, como en la realidad), lo que rige este año, y cómo va el año amateur. Una partida de antes termina su año sin `modo`. */ pago?: 'am' | 'pro'; modo?: 'am' | 'pro'; am?: Am; /** Quiénes subieron y quiénes se fueron al cerrar un año amateur. */ cierre?: Cierre;
    /** Las divisiones inferiores. Falta en las partidas de antes: ahí sale de la semilla del año (youthOf). */ inf?: Youth;
    /** En Mi Club, las ligas de las otras regiones: quién está en cada división este año. */ mundo?: World;
    /** Los que fichó el Modo carrera, por club: allá ya no juegan. En Mi Club no se usa: ver `idos`. */ gone?: Record<string, string[]>;
    /** El draft de fin de temporada: si se juega, el de este año y los que ya salieron en los de antes. */ draft?: { on: boolean; now?: Draft; gone?: string[] };
    /** La lista de traspasos de Mi Club. Falta en las partidas de antes: ahí está vacía. */ tr?: Tr;
    /** El año de gracia para llegar a la capacidad que pide la división: pasado ese, se juega en una cancha prestada. */ due?: number;
    /** Mi Club sin handicap: cada rival juega con su valoración. */ par?: true;
    /** El seven de fin de temporada, si se jugó. */ sev?: Sev; /** El partido contra las Leyendas. */ ico?: Ico;
    /** El nacional de las universidades, desde que se arma. */ nat?: Nat; /** Los campeonatos propios que se jugaron al cerrar el año. */ mios?: Mio[];
    /** El regalo de Navidad: el año en que se abrió o se dejó pasar. */ nav?: number; /** El de Año Nuevo: qué año era. */ anio?: number;
    /** El rival de la semana. */ riv?: Riv;
    /** La figura del club. */ fig?: Fig;
    /** Quién tenía el Ranfurly Shield al empezar el año. */ shield?: string;
    /** Desde qué división se juega por grupos regionales (`grupos.ts`), en qué grupo está o caería el club, y la temporada en la que se sumaron si ya estaba empezada: esa vez el club no baja. */ reg?: number; zona?: number; regIn?: number;
    /** Los récords que no salen de otro lado. */ rec?: Records; /** Las cartas guardadas de recuerdo. */ album?: Recuerdo[];
    /** El Pie de los forwards ya es el de su puesto. */ /** Ya tiene las ligas a la par entre países (`aLaPar`). */ nv?: 1; foot?: 1; /** Los puntajes guardados están en la escala de ahora. */ esc?: 1;
    /** El club real que se dirige. Falta en las partidas de antes y en los clubes nuevos. */ from?: string; /** Cómo se llamaba el club al arrancar, si después cambió de nombre. */ cuna?: string;
    /** El playoff por el ascenso de una categoría regional, desde que terminan los grupos. */ asc?: { pairs: [string, string][]; byes: string[]; ko: Result[][]; out: string | null } | null;
}
export type World = Partial<Record<Region, string[][]>>;
/** El club real que se dirige, aunque la partida lo tenga con un nombre de antes. Las que no lo anotaban se reconocen por el nombre y la camiseta. */
function realOf(c: Career, antes?: Nombres): Club | undefined {
    if (c.from) return findClub(c.sport, c.from);
    return CLUBS[c.sport].find((x) => x.group !== 'sel' && x.gender === c.gender && x.kit.a === c.you.kit.a && x.kit.b === c.you.kit.b && (x.name === c.you.name || !!alDia(c.sport, x.id, c.you.name, antes)));
}
/** Los clubes de una partida, con el nombre que tienen hoy. El propio también, si es uno real; el que fundaste se llama como le pusiste. */
export function bautizar(c: Career, antes?: Nombres): Career {
    const o = marcasAlDia(rebautizar(c.sport, c, antes), antes), was = c.you.name, q = c.real || !c.ut ? realOf(c, antes) : undefined, now = q && alDia(c.sport, q.id, was, antes); if (!now) return o;
    const mine = (v: unknown): unknown => (Array.isArray(v) ? (v.length === 2 && v[0] === ME && v[1] === was ? [ME, now[0]] : v.map(mine)) : v && typeof v === 'object' && !('sk' in v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, mine(x)])) : v);
    return { ...(mine(o) as Career), you: { ...o.you, name: now[0], short: now[1] }, cuna: cuna(c) };
}
/** Los récords guardan el nombre del rival, sin su id: se busca entre todos los clubes. */
function marcasAlDia(c: Career, antes?: Nombres): Career {
    const r = c.rec, de = CLUBS[c.sport].filter((q) => q.gender === c.gender); if (!r) return c;
    const hoy = (name?: string) => { if (!name || de.some((q) => q.name === name)) return name; for (const q of de) { const now = alDia(c.sport, q.id, name, antes); if (now) return now[0]; } return name; };
    const golpe = hoy(r.golpe?.q), caida = hoy(r.caida?.q), mejor = hoy(r.mejor?.v); if (golpe === r.golpe?.q && caida === r.caida?.q && mejor === r.mejor?.v) return c;
    return { ...c, rec: { ...r, ...(r.golpe ? { golpe: { ...r.golpe, q: golpe } } : {}), ...(r.caida ? { caida: { ...r.caida, q: caida } } : {}), ...(r.mejor ? { mejor: { ...r.mejor, v: mejor! } } : {}) } };
}
/** De qué nombre salen las semillas de la partida: el que tenía el club cuando arrancó. */
export const cuna = (c: Pick<Career, 'you' | 'cuna'>) => c.cuna ?? c.you.name;
/** Una partida guardada con una versión anterior, puesta al día; null si no se puede. */
export function migrateCareer(prev: Career): Career | null { const old = migrate(prev && Array.isArray(prev.divs) && prev.you ? bautizar(genteAlDia(prev)) : prev), q = old?.works && old.fac && (old.works.cesped === undefined || old.works.luces === undefined) ? { ...old, works: withParts(old.works, old.fac.estadio) } : old; return sooner(q && Array.isArray(q.divs) && leagueOf(q) ? sinPuntos(aLaVara(wider(greener(noMarket(homeward(byRating(feet(deCero(q))))))))) : q); }
/** Una partida de cuando los forwards pateaban como un tres cuartos: se les baja el Pie a todos los que estén guardados, por única vez. */
function feet(c: Career): Career {
    if (c.foot || c.sport !== 'rugby') return c;
    const walk = (v: unknown): unknown => { if (Array.isArray(v)) return v.map(walk); if (!v || typeof v !== 'object') return v; const q = v as Player; return q.sk && typeof q.sk.pie === 'number' && q.pos ? feetOf(q) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])); };
    return { ...(walk(c) as Career), foot: 1 };
}
/** Los puntajes de antes se medían contra otra tabla y sin contar los pases de try: mezclados con los de ahora, medio plantel parecería en baja. Se empieza de nuevo, una sola vez. */
function deCero(c: Career): Career {
    if (c.esc) return c;
    const limpia = <B extends { ul?: number[] }>(b: B): B => { if (!b?.ul) return b; const q = { ...b }; delete q.ul; return q; };
    return { ...c, esc: 1, files: Object.fromEntries(Object.entries(c.files ?? {}).map(([k, b]) => [k, limpia(b)])) };
}
/** Una partida en marcha con cinco divisiones suma las regionales al abrirse. Si la temporada ya terminó, las suma al empezar la próxima. */
function wider(c: Career): Career { if (c.closed || !Array.isArray(c.cont) || !Array.isArray(c.history) || !canReg(c)) return c; const o = addReg(c); return { ...o, news: [...o.news, [`Tu liga ahora tiene más categorías: debajo de la ${divisionName(o.reg! - 1, o)} hay grupos por región.`, ...(spared(o) ? ['Este año tu club no puede bajar.'] : [])].join(' ')] }; }
const stageOf = (c: Pick<Career, 'fac' | 'works'>, id: Build) => (id === 'estadio' ? c.fac.estadio : c.works[id]);
/** ¿Es una división de las más altas de su torneo? En el NOA lo son el Regional A, el Anual Tucumano y la Liga Norte Grande. */
const topFlight = (c: Career, div: number) => (c.real ? (c.real.noa ? [0, 4, 5].includes(div) : (c.real.tiers[div]?.up ?? 0) < 0) : div <= 0);
/** En la división más alta se juega siempre en una cancha buena: el pasto arranca, como mínimo, en el nivel que pide la liga. */
const LEVELED = GRADE.indexOf(LAWN);
function greener(c: Career): Career { return c.works && topFlight(c, c.div) && c.works.cesped < LEVELED ? { ...c, works: { ...c.works, cesped: LEVELED } } : c; }
/** Una obra empezada cuando tardaban más no dura más que las de ahora. */
function sooner(c: Career | null): Career | null { const s = c?.site, most = s && c.works ? buildDays(s.id, stageOf(c, s.id)) : 0; return s && most > 0 && s.left > most ? { ...c, site: { ...s, left: most } } : c; }
function migrate(c: Career): Career | null {
    if (c?.v === CAREER_VERSION || c?.v === EVEN_VERSION) {
        // Una temporada empezada antes de que hubiera copa de la división la suma en lo que queda, si hay lugar.
        if (c.real || c.local !== undefined || c.closed || !Array.isArray(c.cal) || !(c.div >= 0) || c.cal.slice(c.day + 1).filter((d) => d.k === 'liga').length < 6) return settle(c);
        const o = copy(c); openLocal(o); return settle(o);
    }
    // Un Modo carrera empezado con las divisiones de antes las conserva hasta el final.
    if (c?.v === 4) return settle({ ...c, v: CAREER_VERSION, real: null, ut: NEW_UT() });
    if (!(c?.v === 1 || c?.v === 2 || c?.v === 3) || !Array.isArray(c.squad) || !Array.isArray(c.divs)) return null;
    const old = c.v, o: Career = { ...copy(c), ...(old < 3 ? { ...office(), live: old === 2 && !!c.live } : {}), v: CAREER_VERSION, ...depth() }, rng = rngFromState(o.rng);
    // La temporada ya empezada se termina sin objetivos: se fijan con el campeonato en cero.
    if (old < 3) o.offers = sponsorsFor(rng, purse(o), Math.max(1, o.cal.length - o.day), clamp(strength(o), 2, 6));
    // Nadie se queda sin contrato en la temporada que ya se está jugando. Lo de antes no estaba anotado: se cuenta desde acá.
    o.squad.forEach((p, i) => { o.files[p.id] = { since: o.season, yrs: 0, pj: 0, g: 0, end: o.season + 1 + (i % 2) }; });
    if (o.closed && o.closed.div === 0 && o.closed.pos <= 2) o.closed.move = -1;
    delete o.mun;
    o.rng = rng.state;
    return settle(o);
}
/** Los que no son del catálogo: los armados a mano y los que inventó la partida para completar una división. */
const isOwn = (id: string) => id.startsWith('propio-') || id.startsWith('inv-');
/** Los clubes de otra región que quedaron adentro de la pirámide. Los de afuera de la liga internacional no cuentan. */
const strangers = (c: Career, home: Region) => [...c.divs.flat(), ...(c.mun ? [] : c.cont)].filter((id) => id !== ME && !foreignOf(id) && !isOwn(id) && regionOf(id) !== home);
/** De qué región es una partida que no lo dice: de la Argentina, salvo que se juegue con un club real de otra. */
function homeOf(c: Career): Region {
    if (c.region) return c.region;
    const q = CLUBS[c.sport].find((x) => x.group !== 'sel' && x.gender === c.gender && (x.name === c.you.name || !!alDia(c.sport, x.id, c.you.name)) && x.kit.a === c.you.kit.a && x.kit.b === c.you.kit.b), r = q ? regionOf(q.id) : 'ar';
    return shapeOf(c.sport, c.gender, r) ? r : 'ar';
}
/** Cambia unos clubes por otros en toda la partida: el que entra queda con el nivel, los puntos y el historial del que se va. */
function replace(prev: Career, to: Map<string, string>): Career {
    const c = swapIds<Career>({ ...prev, h2h: {} }, to), named = new Map([...to].map(([a, b]): [string, string] => [clubOf(prev, a).name, clubOf(c, b).name]));
    for (const [a, b] of to) c.adj[b] = levelOf(prev, a) - baseLevel(c, b);
    for (const id of Object.keys(prev.h2h).sort()) { const k = to.get(id) ?? id, was = c.h2h[k] ?? [0, 0, 0]; c.h2h[k] = prev.h2h[id].map((v, i) => v + was[i]) as [number, number, number]; }
    clearSheets([...c.results, ...c.cup.results, ...(c.cup.ko ?? []).flat(), ...TURNOS.flatMap((k) => [...(c[k]?.ko ?? []).flat(), ...(c[k]?.grp?.results ?? [])])], new Set(to.values()));
    c.news = c.news.map((q) => swapNames(q, named)); for (const q of c.party) if (q.rival) q.rival = named.get(q.rival) ?? q.rival;
    return c;
}
const spareOf = (c: Career, home: Region) => { const used = new Set([...c.divs.flat(), ...c.cont]); return clubsOf(c.sport, c.gender, home).filter((q) => !used.has(q.id) && q.name !== c.you.name); };
/** Mi Club mezclaba clubes de todo el mundo. En esas partidas, cada uno de otra región deja su lugar a uno de la propia, sin usar
    y de nivel parecido. No cambia ningún resultado ni ninguna tabla. Si no alcanzan los clubes, se acomoda al cerrar la temporada. */
function settle(c: Career): Career {
    if (c.real || !Array.isArray(c.divs)) return c;
    if (c.region) return unmix(c);
    if (!strangers(c, 'ar').length) return c;
    const home = homeOf(c), out = strangers(c, home), free = spareOf(c, home);
    if (out.length > free.length) return c;
    const to = pairUp(out, free, (id) => baseLevel(c, id)), o = replace(copy(c), to);
    if (home !== 'ar') o.region = home;
    // Los otros torneos de este año salen de los nombres de los clubes: se siguen calculando con los de antes.
    o.open = { seed: c.open?.seed ?? yearSeed(c), adj: { ...(c.open?.adj ?? c.adj) }, was: Object.fromEntries(flip(to)) };
    o.news = [...o.news, `Tu liga ahora es solo de ${regionInfo(home).label}. ${out.length === 1 ? 'Un club de otro país le dejó su lugar a uno de nivel parecido' : `${out.length} clubes de otros países les dejaron su lugar a otros de nivel parecido`}. Los resultados y las tablas quedaron igual.`];
    return o;
}
/** En Sudamérica las franquicias jugaban contra los clubes. Ahora tienen su torneo: a cada una la reemplaza un club de nivel parecido. */
function unmix(c: Career): Career {
    const out = [...c.divs.flat(), ...c.cont].filter((id) => { const q = id !== ME && regionOf(id) === c.region && findClub(c.sport, id); return q && isApart(q, c.region!); }), free = spareOf(c, c.region!);
    if (!out.length || out.length > free.length) return c;
    const to = pairUp(out, free, (id) => baseLevel(c, id)), o = replace(copy(c), to);
    o.open = { seed: c.open?.seed ?? yearSeed(c), adj: { ...(c.open?.adj ?? c.adj) }, was: Object.fromEntries(flip(to)) };
    o.news = [...o.news, 'Las franquicias ya no juegan contra los clubes: tienen su propio torneo. Los clubes que entraron en su lugar son de nivel parecido, y los resultados y las tablas quedaron igual.'];
    return o;
}
/** Donde no alcanzaban los clubes, al pasar de temporada quedan las divisiones que la región puede llenar: la propia y las de alrededor. */
function reshape(prev: Career): Career {
    const home = homeOf(prev), n = shapeOf(prev.sport, prev.gender, home)!.at.length, from = clamp(prev.div, 0, Math.max(0, prev.divs.length - n));
    let c: Career = { ...prev, divs: prev.divs.slice(from, from + n), div: prev.div - from, cont: [] };
    c = replace(c, pairUp(strangers(c, home), spareOf(c, home), (id) => baseLevel(c, id)));
    if (home !== 'ar') c.region = home;
    setTop(c);
    const at = (id: string) => { const lv = levelOf(prev, id); return c.divs.flat().filter((q) => q !== ME).sort((a, b) => Math.abs(levelOf(c, a) - lv) - Math.abs(levelOf(c, b) - lv) || a.localeCompare(b))[0]; };
    for (const q of [...c.ex, ...c.threads]) if (q.club && !isAny(c, q.club)) q.club = at(q.club);
    return c;
}

const depth = () => ({ cont: [], files: {}, legends: [], byes: [], ex: [], h2h: {}, bid: null, trust: 55, signed: 0, works: NO_WORKS(), site: null, party: [], threads: [], recent: [], week: { id: 0, n: 0, done: false }, weeks: 0, real: null, ut: NEW_UT() });
const office = () => ({ sponsor: null, offers: [], goals: [], run: NEW_RUN(), staff: NO_STAFF(), fans: 50, champs: null, ask: null, asked: [] });

/* ---------- armado ---------- */
/** Las divisiones de una región, de la más fuerte a la más débil, con clubes reales de ahí y de ningún otro lado. */
export function pyramid(sport: Sport, gender: Gender, region: Region = 'ar'): string[][] {
    const l = clubsOf(sport, gender, region), { size, at, grupos } = shapeOf(sport, gender, region)!;
    const top = at.map((i) => l.slice(i, i + size).map((c) => c.id));
    return grupos ? [...top, ...openGrupos(l.slice(at.at(-1)! + size).map((c) => c.id))] : top;
}
/** Si esa división se juega por grupos regionales. */
export const isReg = (c: Pick<Career, 'reg' | 'dev'>, i: number) => c.reg !== undefined && i >= c.reg && i !== c.dev;
/** En qué grupo de su división está un club. */
const groupAt = (ids: string[], id: string) => Math.floor(ids.indexOf(id) / PER);
/** El grupo regional que juega el club, o null si está en una división nacional. */
export const myGroup = (c: Career): number | null => (isReg(c, c.div) ? groupAt(c.divs[c.div], ME) : null);
export const groupName = (g: number) => GRUPOS[g]?.label ?? 'Regional';
/** La división propia, con el grupo. */
export const leagueName = (c: Career) => { const g = myGroup(c); return g === null ? divisionName(c.div, c) : `${divisionName(c.div, c)} · ${groupName(g)}`; };
/** Cuántos entran al playoff por el ascenso de esa categoría regional. */
export const ascCut = (c: Pick<Career, 'reg' | 'mun' | 'sport' | 'gender'>, i: number) => (c.mun && i === 0 ? regionsFor(c.sport, c.gender).length : i === c.reg ? TOP_CUT : LOW_CUT);
/** Cuánto más arriba de Primera están los de afuera. Donde Primera no es la de siempre, se guarda: los campeones de otros países acompañan. */
const LIFT = 7;
function setTop(c: Career) {
    const l = c.divs[0].filter((id) => id !== ME), base = Math.round(l.reduce((v, id) => v + levelOf(c, id), 0) / l.length + LIFT);
    if (c.region || Math.abs(base - contBase(c.sport, c.gender)) > 3) c.top = base;
}
/** Si ese club de la liga internacional es de afuera de la región. */
const away = (c: Career, id: string) => !!foreignOf(id) || (!!c.region && id !== ME && !isOwn(id) && regionOf(id) !== c.region);
/** Las dos copas de Mi Club que salen de la región. */
export const contiName = (c: Pick<Career, 'region'>) => (!c.region || c.region === 'sa' ? 'Copa Continental' : 'Copa Intercontinental');
export const WORLD_CUP = 'Mundial de Clubes';
/** Con la carrera, el nombre de verdad de la división. La liga de arriba de todo junta clubes de varios países, y se llama así. */
export const divisionName = (i: number, c?: Pick<Career, 'real' | 'region' | 'dev' | 'mun'>) => (c?.dev !== undefined && c.dev === i ? 'División de Desarrollo' : c?.real ? c.real.tiers[i]?.name ?? 'Otra liga' : i < 0 ? (c?.mun ? LIGA_MUNDIAL : c?.region ? 'Liga Intercontinental' : 'Liga Continental') : i === 0 ? 'Primera División' : `División ${i + 1}`);
/** La copa que juegan todas las divisiones de Mi Club, y de dónde son sus clubes. */
export const cupName = (c: Pick<Career, 'region'>) => regionInfo(c.region ?? 'ar').cup;
export const homeName = (c: Pick<Career, 'region'>) => regionInfo(c.region ?? 'ar').label;

/** Los campeones de afuera: un equipo inventado por país, con su camiseta y sus nombres. Cada ronda, uno mejor. */
const CHAMP = [85, 89, 93], CHAMP_ROUND = ['Cuartos de final', 'Semifinal', 'Final'], GROUP = 'Fase de grupos';
/** Cuántas fechas tiene el grupo de la copa. */
export const grupoDias = (q: { laps?: 2 }) => (q.laps ? 6 : 3);
const grupoFechas = (q: NonNullable<Career['champs']>) => fixture(q.grp!.ids, !!q.laps);
/** Cómo se llama cada partido de la copa que se juega. */
export const cupStages = (q: { rivals: string[]; previa?: boolean; grp?: unknown; laps?: 2 }): string[] => (q.grp ? [...(q.previa ? ['Fase previa'] : []), ...Array.from({ length: grupoDias(q) }, () => GROUP), 'Octavos de final', ...CHAMP_ROUND] : CHAMP_ROUND.slice(-q.rivals.length));
/** Qué partido del grupo es el partido `n` de la copa, desde cero; -1 si es de eliminación. */
const groupDay = (q: NonNullable<Career['champs']>, n: number) => { const k = n - Number(!!q.previa); return q.grp && k >= 0 && k < grupoDias(q) ? k : -1; };
function foreign(c: Career, id: string): Club {
    const code = id.slice(5), ciudad = c.sport === 'hockey' ? SEDE[code] : undefined, nation = CLUBS[c.sport].find((q) => q.group === 'sel' && q.gender === c.gender && q.id.endsWith(`-${code.toLowerCase()}`)), n = Math.max(0, c.champs?.rivals.indexOf(id) ?? 0), level = (c.even ? [88, 90, 92][n] : c.top === undefined ? CHAMP[n] : clamp(c.top + [-3, 1, 5][n], 30, 95)) + (c.div < 0 && !c.mun ? 4 : 0);
    const tactics = defaultTactics(c.sport);
    return { id, name: ciudad ?? `Campeón de ${SCOUTED[c.sport][code] ?? NEAR[code]}`, short: code, kit: nation?.kit ?? { a: '#14203a', b: '#ffffff', shorts: '#14203a', pattern: 'liso' }, level, gender: c.gender, group: 'propio', tactics, squad: makeSquad(c.sport, `${id}:${c.season}`, level, c.gender, tactics.formation, 0, code) };
}
/** En hockey no hay clubes de afuera en el catálogo: el campeón de cada liga lleva el nombre de su ciudad, como los demás. */
const SEDE: Record<string, string> = { NED: 'Bloemendaal', GER: 'Mannheim', AUS: 'Perth', IND: 'Bhubaneswar', BEL: 'Amberes', ESP: 'Terrassa', ENG: 'Surbiton', NZL: 'Auckland', RSA: 'Ciudad del Cabo', CHI: 'Santiago', URU: 'Montevideo' };
const isForeign = (id: string) => id.startsWith('camp-');
/** Con qué vara se miden las valoraciones de esta partida. */
export const varaDe = (c: Pick<Career, 'vara'>): Vara => c.vara ?? 1;
/** El nivel de un rival antes de lo que mejoró o empeoró en esta partida, en la escala en la que se juega. En Mi Club las valoraciones son siempre las reales. */
function baseLevel(c: Career, id: string): number {
    const q = foreignOf(id), k = known(c, id); if (q) return (c.top ?? contBase(c.sport, c.gender)) + q.by;
    if (c.real?.squads?.[id]) return c.real.squads[id].lv;
    if (!k) return 50;
    // En Mi Club cada club vale lo mismo se juegue desde donde se juegue.
    if (c.even) { /* Los equipos de Leyendas y los especiales valen lo que dicen sus cartas. */ if (isOwn(id) || especial(id)) return k.level; const q = evenLevel(c.sport, c.gender, regionOf(id), id, varaDe(c)); if (q !== null) return q; const v = rawLevel(c.sport, id) ?? rawFor(c.sport, k); return bajo(isAmateur(c.sport, id) ? toWorld(v) : v, varaDe(c)); }
    const raw = c.real || isOwn(id) ? rawFor(c.sport, k) : rawLevel(c.sport, id) ?? rawFor(c.sport, k);
    return !crossed(c, id) ? raw : amateurs(c) ? toLocal(raw) : toWorld(raw);
}
function known(c: Career, id: string): Club | undefined {
    const q = especial(id) ?? findClub(c.sport, id) ?? c.guests?.find((x) => x.id === id);
    return q && !c.real && id.startsWith('propio-') ? plain(c, q) : q;
}
/** Un club creado, como juega en Mi Club: jugadores genéricos del nivel de la división de Desarrollo, tenga lo que tenga en el editor. */
export const plainLevel = (c: Pick<Career, 'sport' | 'gender' | 'region' | 'even' | 'vara'>, q: Club) => (c.even ? Math.round(evenSteps(c.gender, c.region ?? 'ar', 9, 5, varaDe(c))[hashSeed(q.id) % 5]) : Math.min(q.level, clamp(devLevel(c.sport, c.gender, c.region ?? 'ar') - (hashSeed(q.id) % 5), c.sport === 'rugby' ? 12 : 30, 90)));
const plain = (c: Career, q: Club): Club => ({ ...q, squad: undefined, level: plainLevel(c, q) });
/** Si ese club está cargado en la otra escala: uno de afuera, o uno armado a mano en una liga de clubes amateurs. En las partidas de antes, los mezclados quedan como estaban. */
const crossed = (c: Career, id: string) => c.sport === 'rugby' && !c.even && amateurs(c) !== isAmateur(c.sport, id) && !c.real?.squads?.[id] && (!!c.real || isOwn(id) || !isAny(c, id)) && !!known(c, id);

/* ---------- la escala y el handicap ---------- */
/*
 * Una carrera en una liga amateur de América calcula todo en la escala local (`data/scale.ts`) y muestra la mundial. Los
 * jugadores que llegan de afuera pasan los cien: por eso el tope es otro.
 *
 * El handicap es de Mi Club, en rugby: al que es peor que vos, en tu división, lo acerca: te juega a mitad de camino
 * y nunca más de `LEAD` puntos abajo, así armar un equipo fuerte no deja sin rival. El que es mejor te juega con todo. Entre ellos, y en la tabla, cada uno vale lo suyo. Viene puesto y se
 * puede sacar al llegar a Primera. Las Leyendas no lo llevan: juegan siempre con su valoración.
 */
/** Si se juega en una liga amateur de América. */
export function amateurs(c: Career): boolean {
    if (c.sport !== 'rugby') return false;
    if (!c.real) return !c.even && (!c.region || c.region === 'sa');
    return inLocal(c.sport, c.real.tiers.map((t) => t.id), c.divs.flat());
}
/** Lo que se muestra de una valoración, una habilidad o un techo de esta partida. */
export const shownIn = (c: Career): ((v: number) => number) => (amateurs(c) ? shownLocal : Math.round);
/** Hasta dónde llega una habilidad en esta partida: siempre se ve 99. */
export const roof = (c: Career) => (amateurs(c) ? LOCAL_TOP : 99);
/** Si en esta partida hay handicap para elegir. */
export const hasPar = (c: Career) => c.sport === 'rugby' && !c.real;
export const handicapped = (c: Career) => hasPar(c) && !c.par;
/** Por qué todavía no se puede sacar, o null. */
export const parBlock = (c: Career): string | null => (c.par || c.div <= 0 || c.history.some((h) => h.div <= 0) ? null : 'Se habilita cuando llegues a Primera División');
/** Saca o vuelve a poner el handicap. No cambia la valoración de nadie: solo a qué nivel te juegan de ahora en más. */
export function setPar(c: Career, par: boolean): Career {
    if (!hasPar(c) || !!c.par === par || (par && parBlock(c))) return c;
    const o = { ...c }; if (par) o.par = true; else delete o.par;
    return o;
}
/** La ventaja más grande que se lleva a la cancha con el handicap: el que la tiene gana cerca de tres de cada cuatro. */
export const LEAD = 6;
/*
 * Con las regiones a la par, los clubes no miran por dónde vas: cada uno vale lo suyo y vive su vida. Recién en Primera,
 * los que ya pasaste se acercan un poco: de un año al otro, hasta mitad de camino y nunca a menos de `NEAR_BY` puntos.
 */
export const NEAR_BY = 4, NEAR_STEP = 3;
/** El nivel del plantel con el mejor equipo posible: dejar a los mejores en el banco no engaña a nadie. */
const might = (c: Career) => { const l = c.squad.map((p) => ({ ...p, inj: 0, energy: 100 })); return teamLevel(c.sport, bestTeam(c.sport, l, c.tactics.formation), c.tactics.formation); };
function drawNear(c: Career, was: Career['near']) {
    delete c.near; if (!c.even || c.div > 0) return;
    const me = might(c), out: Record<string, number> = {};
    for (const id of leagueOf(c)) if (id !== ME) { const v = levelOf(c, id), up = Math.min((me - v) / 2, me - NEAR_BY - v, (was?.[id] ?? 0) + NEAR_STEP); if (up > 0) out[id] = Math.round(up * 10) / 10; }
    c.near = out;
}
/** Una división, entera o por sus grupos regionales. */
const groupsIn = (c: Career, region: Region, i: number, d: string[]): string[][] => { const s = shapeOf(c.sport, c.gender, region)!; return s.grupos && i >= s.at.length && i < s.at.length + LEVELS ? groupsOf(d) : [d]; };
/** Un año más en la vida de los clubes: los valores son de los puestos, y cambia quién los ocupa. Pesa mitad la tabla, mitad la historia, y algo de suerte. */
function turnLadder(c: Career, region: Region, was: string[][][], now: string[][], rng: Rng, vuelve?: string) {
    now.forEach((d, i) => groupsIn(c, region, i, d).forEach((part) => {
        const l = part.filter((id) => id !== ME), born = l.slice().sort((a, b) => baseLevel(c, b) - baseLevel(c, a) || a.localeCompare(b)), end = Math.max(1, l.length - 1);
        const rank = (id: string) => { const t = was[i]?.find((q) => q.includes(id)), from = was.findIndex((q) => q.some((g) => g.includes(id))); return t ? t.indexOf(id) / Math.max(1, t.length - 1) : id === vuelve || (from >= 0 && from < i) ? 0 : 1; };
        const order = l.slice().sort((a, b) => a.localeCompare(b)).map((id) => ({ id, v: (rank(id) + born.indexOf(id) / end) / 2 + rng.float(-0.2, 0.2) })).sort((a, b) => a.v - b.v || a.id.localeCompare(b.id));
        const steps = evenSteps(c.gender, region, i, l.length, varaDe(c));
        order.forEach((q, k) => { c.adj[q.id] = Math.round((steps[k] - baseLevel(c, q.id)) * 100) / 100; });
    }));
}
/* ---------- la Liga Mundial ---------- */
/** Donde las regiones están a la par y hay con quién: el rugby de Mi Club. */
const conMundial = (c: Career) => !c.real && !!c.even && regionsFor(c.sport, c.gender).length > 2;
/** Juega la Primera de su región, con la Liga Mundial arriba: el campeón va por el ascenso. */
export const porMundial = (c: Pick<Career, 'mun' | 'div' | 'real'>) => !!c.mun && !c.real && c.div === 0;
/** De qué pirámide es un club: los armados a mano son de la propia. */
const casaDe = (c: Career, id: string): Region => (id === ME || isOwn(id) ? c.region ?? 'ar' : regionOf(id));
/** Los niveles de la Liga Mundial: cambia quién ocupa cada puesto, mitad por la tabla y mitad por la historia. `era`: cómo terminó. */
function turnMundial(c: Career, era: string[], rng: Rng) {
    const l = c.cont.filter((id) => id !== ME), [top, , , , , mid] = evenSteps(c.gender, c.region ?? 'ar', 0, 10, varaDe(c)), steps = escala(top, mid, l.length), end = Math.max(1, l.length - 1), born = l.slice().sort((a, b) => (rawLevel(c.sport, b) ?? 0) - (rawLevel(c.sport, a) ?? 0) || a.localeCompare(b));
    const order = l.slice().sort((a, b) => a.localeCompare(b)).map((id) => ({ id, v: (era.includes(id) ? era.indexOf(id) / Math.max(1, era.length - 1) + born.indexOf(id) / end : 2) / 2 + rng.float(-0.2, 0.2) })).sort((a, b) => a.v - b.v || a.id.localeCompare(b.id));
    order.forEach((q, k) => { c.adj[q.id] = Math.round((steps[k] - baseLevel(c, q.id)) * 100) / 100; });
}
/** Cambia uno por otro en una región. Devuelve quién le dejó el lugar al que vuelve. */
function moverRegion(c: Career, r: Region, era: string[][], puesto: (id: string) => number, sale?: string, vuelve?: string): string | undefined {
    const home = r === (c.region ?? 'ar'), n = home ? c.reg ?? c.dev ?? c.divs.length : c.mundo![r]!.length, divs = home ? c.divs.slice(0, n) : c.mundo![r]!;
    const libre = () => {
        const used = new Set([...c.divs.flat(), ...c.cont, ...Object.values(c.mundo ?? {}).flat(2), ...(sale ? [sale] : [])]), ult = divs[n - 1].filter((id) => id !== ME), at = ult.reduce((v, id) => v + levelOf(c, id), 0) / Math.max(1, ult.length);
        return clubsOf(c.sport, c.gender, r).filter((q) => !used.has(q.id) && q.name !== c.you.name).map((q) => ({ id: q.id, d: Math.abs(baseLevel(c, q.id) - at) })).sort((a, b) => a.d - b.d || a.id.localeCompare(b.id))[0]?.id;
    };
    const o = encajar(divs, era, { sale, vuelve, puesto, libre, quieto: ME });
    if (home) c.divs = [...o.divs, ...c.divs.slice(n)]; else c.mundo![r] = o.divs;
    return o.baja;
}
/** Se funda con los mejores de cada región. Los que quedan se corren un lugar. */
function fundarMundial(c: Career, rng: Rng) {
    c.mundo = openWorld(c, c.mundo); c.mun = true;
    const all = regionsFor(c.sport, c.gender).map((r) => r.id), home = c.region ?? 'ar', fuerza = (id: string) => rawLevel(c.sport, id) ?? 0, top = (r: Region) => (r === home ? c.divs : c.mundo![r]!)[0].filter((id) => id !== ME && !isOwn(id)).sort((a, b) => fuerza(b) - fuerza(a) || a.localeCompare(b));
    const order = all.map((id) => ({ id, v: fuerza(top(id)[0]) })).sort((a, b) => b.v - a.v || a.id.localeCompare(b.id)), cupo = reparto(order.length);
    const van = order.flatMap(({ id }, i) => top(id).slice(0, cupo[i]).map((q): [Region, string] => [id, q]));
    for (const [r, id] of van) { const era = r === home ? c.divs : c.mundo![r]!, lv = new Map(era.flat().map((q) => [q, levelOf(c, q)])); c.cont.push(id); moverRegion(c, r, era, (q) => -(lv.get(q) ?? 0), id); }
    // Los que se corrieron toman el nivel del puesto nuevo: cada división vale lo mismo que antes de que se fueran los mejores.
    for (const r of all) (r === home ? c.divs.slice(0, c.reg ?? c.dev ?? c.divs.length) : c.mundo![r]!.slice(0, shapeOf(c.sport, c.gender, r)!.at.length)).forEach((d, i) => {
        const l = d.filter((id) => id !== ME).map((id) => ({ id, v: levelOf(c, id) })).sort((a, b) => b.v - a.v || a.id.localeCompare(b.id)), steps = evenSteps(c.gender, r, i, l.length, varaDe(c));
        l.forEach((q, k) => { c.adj[q.id] = Math.round((steps[k] - baseLevel(c, q.id)) * 100) / 100; });
    });
    turnMundial(c, c.cont, rng);
}
/** Los campeones de cada región, del más fuerte al más flojo, o vacío si falta terminar alguna. */
function campeonesDeRegion(c: Career, l: Around[], level: (id: string) => number, propio: string | null): string[] {
    const own = c.div === 0 ? propio : l.find((t) => t.id === 'division-0')?.champion, out = [own, ...Object.keys(worldOf(c)).sort().map((r) => l.find((t) => t.id === `mundo-${r}-0`)?.champion)];
    return out.every((id): id is string => !!id) ? out.sort((a, b) => level(b) - level(a) || a.localeCompare(b)) : [];
}
const PRIMERAS = (t: Tour) => t.id === 'division-0' || /^mundo-\w+-0$/.test(t.id);
/** El mata-mata por el ascenso cuando no lo juega el club: se define con las ligas terminadas. */
function farMundial(c: Career, l: Around[], seed: number, level: (id: string) => number): Around[] {
    if (!c.mun || (c.asc && porMundial(c))) return [];
    const ids = campeonesDeRegion(c, l, level, c.closed ? standings(c)[0].id : null); if (!ids.length) return [];
    return [playTour(c.sport, { id: 'sube-mundial', name: REPECHAJE, zone: '', group: 'copa', tier: -1, ids, rounds: [], knockout: true, cut: 0, up: 0, down: 0 }, seed, level, 1)];
}
/** Lo que se juega en cada puesto de una Primera, con la Liga Mundial arriba. */
const zonasPrimera = (n: number, down: number): (Zone | null)[] => Array.from({ length: n }, (_, i) => (!i ? { kind: 'playoff', label: 'Va por la Liga Mundial' } : i >= n - down ? { kind: 'baja', label: 'Descenso' } : null));
/** Lo que se juega en cada puesto de la Liga Mundial. */
export const zonasMundial = (n: number): (Zone | null)[] => Array.from({ length: n }, (_, i) => (i < AL_MUNDIAL ? { kind: 'copa', label: WORLD_CUP } : i === n - 1 ? { kind: 'baja', label: 'Descenso' } : null));

/** A qué nivel le juega un rival al club. Nunca por debajo del suyo. */
export function facing(c: Career, id: string): number {
    const v = levelOf(c, id); if (c.even) return handicapped(c) ? v + (c.near?.[id] ?? 0) : v;
    const me = id === ME ? v : levelOf(c, ME);
    return handicapped(c) && me > v && leagueOf(c).includes(id) ? Math.max((v + me) / 2, me - LEAD) : v - thin(c, id);
}
/** La cuenta pendiente con un rival, y qué le estudió a tu club. */
export const cuenta = (c: Career, id: string): Cuenta | null => cuentaDe(c.memo, id, c.season, c.sport);
export const estudio = (c: Career, id: string): Estudio | null => estudioDe(c.memo, id);
/** El rival como llega hoy: sin los que están en el Super Rugby Américas. */
export function dayTeam(c: Career, id: string, level?: number): MatchTeam {
    const t = teamFor(c, id, level), l = id === ME ? [] : lent(c, id, t.players);
    if (id !== ME) t.tactics = estudiada(t.tactics, estudio(c, id));
    return l.length ? { ...t, players: without(t.players, l.map(full), id, c.gender, countryOf(id, clubOf(c, id).group), SUB_GAP) } : t;
}
/** Quiénes de ese plantel están hoy con su franquicia. */
export const lent = (c: Career, id: string, squad = teamFor(c, id).players): Player[] => (sraLeft(c) && isAmateur(c.sport, id) ? squad.filter((p) => suFranquicia(c, p, id)) : []);
/** En qué franquicia juega en esta carrera: las que se sumaron al Super Rugby Américas también se llevan a los suyos, y las que se sacaron no. */
function suFranquicia(c: Career, p: Player, club?: string): string | null {
    const was = franchiseOf(p), q = c.real?.ajenos?.sra; if (!q || (was && !q.out.includes(was))) return was;
    return q.add.length ? enSumada(p, club ?? cunaDe(p.id), q.add) : null;
}
/** Cuánto baja un rival por los titulares que le faltan. */
const thin = (c: Career, id: string) => (id === ME || !sraLeft(c) || !isAmateur(c.sport, id) ? 0 : (lent(c, id, teamFor(c, id).players.slice(0, STARTERS[c.sport])).length * SUB_GAP) / STARTERS[c.sport]);
/**
 * El partido que viene, como entra a la cancha. El motor llega hasta 99: si en una liga amateur alguien lo pasa, los dos
 * equipos se acercan a la escala mundial lo justo para que el mejor entre entero. `see` es cómo se lee ahí una valoración.
 */
export function onPitch(c: Career, h: string, a: string): { home: MatchTeam; away: MatchTeam; see: (v: number) => number } {
    const at = (id: string) => dayTeam(c, id, id === ME ? undefined : facing(c, id) + thin(c, id)), home = at(h), away = at(a);
    const top = Math.max(...[home, away].flatMap((t) => t.players.flatMap((p) => Object.values(p.sk))));
    /** Con cuánto Pie se lee cada uno: de ahí salen los metros de una patada, y no de la escala de adentro. */
    const read = (t: MatchTeam, see: (v: number) => number): MatchTeam => ({ ...t, ficha: [see(0), see(1) - see(0)] });
    if (!amateurs(c)) return { home, away, see: shownIn(c) };
    if (top <= 99) return { home: read(home, toWorld), away: read(away, toWorld), see: shownIn(c) };
    const k = (top - 99) / (top - toWorld(top)), into = (v: number) => v + k * (toWorld(v) - v), slope = into(1) - into(0);
    const fit = (t: MatchTeam): MatchTeam => ({ ...t, players: t.players.map((p) => { const sk = { ...p.sk }; for (const q of Object.keys(sk).sort() as SkillKey[]) sk[q] = Math.round(clamp(into(sk[q]), 1, 99)); return { ...p, sk }; }) });
    const real = (v: number) => toWorld((v - into(0)) / slope); return { home: read(fit(home), real), away: read(fit(away), real), see: (v) => Math.round(real(v)) };
}
/** Los países que mandan a su campeón a una liga amateur de América: los que también tienen clubes amateurs. */
const NEAR: Record<string, string> = { ARG: 'Argentina', URU: 'Uruguay', CHI: 'Chile', BRA: 'Brasil', PAR: 'Paraguay', COL: 'Colombia', PER: 'Perú', USA: 'Estados Unidos', CAN: 'Canadá' };
export const levelOf = (c: Career, id: string): number => (isForeign(id) ? foreign(c, id).level : id === ME ? teamLevel(c.sport, c.squad, c.tactics.formation) : baseLevel(c, id) + (c.adj[id] ?? 0) + (c.champs?.by?.[id] ?? empuje(c, id)));
/** Lo que mejoró o empeoró un club de otro lado, con su liga. Los de la pirámide propia ya lo llevan año a año. */
function empuje(c: Career, id: string): number { if (!c.rk || isAny(c, id)) return 0; const l = ligaDe(c.sport, c.gender, id); return l ? Math.round((cambio(c.rk, l) * 0.6) / (amateurs(c) ? LOCAL_STEP : 1)) : 0; }
/** Un club de afuera de la Liga Continental: siempre la misma gente, con el nivel que tenga hoy. */
function abroad(c: Career, id: string): Club {
    const q = foreignOf(id)!, tactics = clubTactics(c.sport, { id } as Club), level = levelOf(c, id);
    return { id, name: q.name, short: q.short, kit: q.kit, level, gender: c.gender, group: 'propio', tactics, squad: makeSquad(c.sport, id, level, c.gender, tactics.formation, 0, q.code) };
}
/** Un club que ya no está en el catálogo no rompe la partida: juega con otro nombre. */
const lost = (c: Career, id: string): Club => ({ id, name: 'Club invitado', short: 'INV', kit: { a: '#5b6670', b: '#ffffff', shorts: '#5b6670', pattern: 'liso' }, level: 50, gender: c.gender, group: 'propio' });
/** El del catálogo. En Mi Club, los retoques cambian el nombre y la camiseta, no los jugadores. */
function catalogue(c: Career, id: string): Club | undefined { if (id.startsWith('esp-')) return known(c, id); const q = known(c, id), own = q && c.real?.squads?.[id]; if (own) return { ...q, squad: own.l, level: own.lv }; return q?.squad && !c.real && !isOwn(id) ? { ...q, level: originalClub(c.sport, id)?.level ?? q.level, squad: undefined } : q; }
export const clubOf = (c: Career, id: string): Club => (isForeign(id) ? foreign(c, id) : id === ME ? c.you : foreignOf(id) ? abroad(c, id) : catalogue(c, id) ?? lost(c, id));
/** Los del torneo que juega el club. */
export const leagueOf = (c: Career): string[] => (c.div < 0 ? c.cont : isReg(c, c.div) ? groupsOf(c.divs[c.div])[groupAt(c.divs[c.div], ME)] : c.divs[c.div]);
export const isAny = (c: Career, id: string) => c.cont.includes(id) || c.divs.some((d) => d.includes(id));

/** Cuántas franquicias propias más entran a un torneo, además de la que se dirige. */
export const MAX_FRANQUICIAS = 20;
/** `from`: tomar un club real en su división. Sin eso, el club nuevo arranca en la última, en lugar del más débil. */
export function newCareer(opt: { /** Cómo se llama el manager y cuánto le exigen. */ dt?: { name: string; modo: Exigencia }; /** Si el club es amateur o profesional. Sin eso, como en la realidad. */ pago?: 'am' | 'pro'; /** Con cuántos se juega. Sin eso, como en la realidad. */ modalidad?: string; /** Con división de Desarrollo en Mi Club: qué clubes armados a mano entran y si el propio arranca ahí. */ dev?: { clubs: string[]; here: boolean }; /** Con draft al final de cada temporada. */ draft?: boolean; sport: Sport; gender: Gender; club: Club; from?: string; /** La liga real en la que juega `from`. Sin `from`, el club nuevo entra a esa liga como uno más. */ league?: string; /** Otras franquicias armadas a mano que entran con el club nuevo a esa liga. */ mas?: string[]; /** De qué país es un club nuevo en una liga real. */ land?: string; /** Dónde juega Mi Club. Sin eso, en la Argentina. */ region?: Region; /** En qué grupo regional entra, donde los hay. */ zona?: number; /** Una rueda en las ligas largas. */ short?: boolean; /** La época de la que se copia el formato (`data/eras.ts`). */ era?: string; /** Equipos de antes que se suman a la liga, y cuántos clasifican. */ past?: string[]; cut?: number; /** Qué copas se juegan. */ path?: Path; /** Mi Club como antes de que las regiones quedaran a la par: para probar las partidas empezadas. */ old?: true; seed: number }): Career {
    const { sport, gender, seed } = opt, rng = createRng(seed), was = opt.from ? findClub(sport, opt.from) : undefined, land = was ? countryOf(was.id, was.group) : opt.land ?? 'ARG';
    const open = opt.league ? openReal(sport, opt.league, land, !!opt.short, { past: opt.past, cut: opt.cut, path: opt.path, era: opt.era, from: opt.from }) : null, asked = open ? 'ar' : opt.region ?? (was ? regionOf(was.id) : 'ar'), region = shapeOf(sport, gender, asked) ? asked : 'ar', divs = open?.divs ?? pyramid(sport, gender, region), reg = !open && shapeOf(sport, gender, region)!.grupos ? shapeOf(sport, gender, region)!.at.length : undefined, zona = clamp(opt.zona ?? GRUPOS.findIndex((g) => g.zona === zonaOf(opt.from ?? '')), 0, GRUPOS.length - 1);
    // El club propio ocupa el lugar de otro: si baja, vuelve a la liga de la zona de ese.
    if (open && opt.from && open.real.home[opt.from]) open.real.home[ME] = open.real.home[opt.from];
    /** Los de esa división o, si se juega por grupos, los del grupo propio, y el lugar del más flojo. */
    const start = reg ?? divs.length - 1, near = (i: number) => (reg !== undefined && i >= reg ? groupsOf(divs[i])[zona] : divs[i]), tail = (i: number) => (reg !== undefined && i >= reg ? zona * PER : 0) + near(i).length - 1;
    // La carrera se calcula en la escala de su liga.
    const local = open ? inLocal(sport, open.real.tiers.map((t) => t.id), divs.flat()) : !!opt.old && sport === 'rugby' && (region === 'ar' || region === 'sa'), even = !open && sport === 'rugby' && !opt.old, lv = (id: string) => (open ? levelAs(sport, findClub(sport, id)!, local) : (even ? evenLevel(sport, gender, region, id) : null) ?? rawLevel(sport, id)!);
    const avg = (d: string[]) => d.reduce((v, id) => v + lv(id), 0) / d.length, low = avg(near(divs.length - 1));
    let div = start, level: number;
    if (opt.from) {
        level = lv(opt.from);
        const at = divs.findIndex((d) => d.includes(opt.from!));
        div = at >= 0 ? at : divs.map((_, i) => [Math.abs(avg(near(i)) - level), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][1];
        const i = divs[div].indexOf(opt.from);
        divs[div][i >= 0 ? i : tail(div)] = ME;
    } else if (open) { div = Math.max(0, open.real.tiers.findIndex((t) => t.id === opt.league)); level = avg(divs[div]) - 1; divs[div].push(...[...new Set(opt.mas ?? [])].filter((id) => findClub(sport, id)?.gender === gender && !divs.some((d) => d.includes(id))).slice(0, MAX_FRANQUICIAS), ME); }
    else { level = avg(near(div)) + (even && reg !== undefined ? 3 : -1); /* Con una división más por delante, entre los buenos de su grupo. */ if (!opt.dev?.here) divs[div][tail(div)] = ME; }
    // El club propio ocupa su lugar en la conferencia.
    if (open?.real.fmt) for (const q of Object.values(open.real.fmt)) if (q.conf) q.conf.of = q.conf.of.map((z) => z.map((id) => (id === opt.from ? ME : id)));
    if (open?.real.fmt) for (const q of Object.values(open.real.fmt)) if (q.menos) q.menos = Object.fromEntries(Object.entries(q.menos).map(([id, n]) => [id === opt.from ? ME : id, n]));
    if (open && !divs[div].includes(ME)) throw new Error(`${opt.from} no juega en ${opt.league}`);
    // Un club nuevo de otra región junta gente de varios de sus países.
    const folk = region === 'ar' || was ? [land] : regionInfo(region).folk, tactics = { ...clubTactics(sport, opt.club) };
    if (!opt.from) tactics.formation = sport === 'hockey' ? '433' : 'xv';
    const fresh = !!open && !opt.from && sport === 'rugby' && gender === 'm';
    const dev = opt.dev && !open && !opt.from ? openDev(sport, gender, `${seed}`, near(divs.length - 1).length, local ? toWorld(low) : low, regionInfo(region).folk, opt.dev.clubs, opt.dev.here, opt.club.name) : null;
    if (dev) { divs.push(dev.ids); if (opt.dev!.here) { div = divs.length - 1; level = low - 5; } }
    const c: Career = {
        v: even ? EVEN_VERSION : CAREER_VERSION, sport, gender, rng: rng.state, season: 1, foot: 1, esc: 1, nv: 1,
        you: { ...opt.club, id: ME, gender, level: Math.round(level), group: 'propio', squad: undefined, tactics: undefined },
        squad: open && was ? realSquad(sport, was, level, tactics.formation, rng) : makeSquad(sport, `${opt.from ?? opt.club.name}:${seed}`, level, gender, tactics.formation, fresh ? 0 : 3, folk).map((p, i) => (folk[i % folk.length] === 'ARG' ? p : { ...p, from: folk[i % folk.length] })), tactics,
        credits: 600, points: open || opt.from ? 12 : 0,
        fac: { estadio: opt.from ? clamp(Math.round((level - 42) / 10), 1, 4) : open ? clamp(Math.round((level - 42) / 10) - 1, 1, 3) : 1, entrenamiento: 1, inferiores: 1, medico: 1 },
        divs, div, results: [], cal: [], day: 0,
        cup: { size: 0, pairs: [], results: [], out: null }, market: [], adj: {}, history: [], news: [], nextId: 1, closed: null, live: false, ...office(), ...depth(),
        ...(dev ? { dev: divs.length - 1, guests: dev.made } : {}), ...(open ? { real: open.real } : {}), ...(open || opt.from ? { ut: null } : {}), ...(region !== 'ar' ? { region } : {}), ...(reg !== undefined ? { reg, zona } : {}), ...(even ? { even: true, vara: 2 as const } : {}), ...(opt.from ? { from: opt.from } : {}),
    };
    // Una franquicia nueva sin plantel elegido completa el suyo con inventados: tiene el mismo largo que uno elegido.
    if (fresh && !opt.club.squad) c.squad = roundOut(`${opt.club.name}:${seed}`, c.squad, level - 6, land);
    // Un club retocado a mano arranca con sus jugadores.
    const mine = (p: Player) => (local ? locally(p, LOCAL_TOP) : structuredClone(p));
    opt.club.squad?.forEach((p, i) => { if (c.squad[i]) c.squad[i] = { ...mine(p), id: c.squad[i].id }; else if (i < MAX_SQUAD) c.squad.push({ ...mine(p), id: `yo-m${i}` }); });
    if (opt.draft && canDraft(c)) c.draft = { on: true };
    // Los contratos vencen escalonados: nunca se van todos juntos.
    c.squad.forEach((p, i) => { c.files[p.id] = { since: 1, yrs: 0, pj: 0, g: 0, end: 1 + (i % 3), was: ovr(p) }; });
    if (!open) setTop(c);
    c.ut = byRating(c).ut;
    if (open) { const formation = opt.modalidad ?? modalidadDe(opt.league!); if (sport === 'rugby' && formation !== 'xv') { c.tactics = { ...c.tactics, formation }; c.squad = bestTeam(sport, c.squad, formation); } if (opt.pago) c.pago = opt.pago; fijarModo(c); }
    if (open && opt.dt) c.dt = nuevoManager(opt.dt.name, opt.dt.modo);
    if (conMundial(c)) fundarMundial(c, createRng(hashSeed(`mundial:${opt.seed}`)));
    { const q = cuposOf(c); if (q?.own) c.real!.cupos = guardable(q); }
    openSeason(c, rng); if (c.am) abrir(c, true); c.rng = rng.state;
    // En una liga con ventanas internacionales el plantel arranca con cuarenta.
    if (c.real && sport === 'rugby' && gender === 'm' && !c.am && windowsOf(c.real.tiers[c.div].id, rounds(c).length).length) fill(c, createRng(hashSeed(`cuarenta:${seed}`)), homeLevel(c), PLANTEL);
    return c;
}
/**
 * El manager pasa a otro club. `next` es la partida ya en el año que empieza; el club que deja vuelve a ser uno más, con el nivel
 * que tiene. Con `league` en null el nuevo es de la misma pirámide, y todo lo que pasó ahí sigue igual. Si no, se abre la suya.
 */
export function asumir(prev: Career, next: Career, id: string, league: string | null, dt: Manager): Career {
    const seed = hashSeed(`asume:${semilla(prev)}:${prev.season}:${id}`), rng = createRng(seed), was = clubOf(next, id), viejo = next.from ?? `inv-dt${prev.season}`, to = new Map([[ME, viejo], [id, ME]]);
    let c: Career;
    if (league) c = newCareer({ sport: next.sport, gender: next.gender, club: findClub(next.sport, id)!, from: id, league, short: next.real!.short, pago: next.pago, seed });
    else {
        const level = levelOf(next, id), local = amateurs(next), { squad: suyos, ...sin } = was, tactics = { ...clubTactics(next.sport, was) };
        const guests = [...(next.guests ?? []), ...(next.from ? [] : [{ ...next.you, id: viejo, level: Math.round(local ? toWorld(levelOf(next, ME)) : levelOf(next, ME)) }])];
        c = { ...swapIds(next, to), ...office(), ...depth(), ut: null, guests, from: id, tactics, you: { ...sin, id: ME, level: Math.round(level), group: 'propio', tactics: undefined }, squad: realSquad(next.sport, was, level, tactics.formation, rng),
            credits: 600, points: 12, fac: { estadio: clamp(Math.round((level - 42) / 10), 1, 4), entrenamiento: 1, inferiores: 1, medico: 1 }, market: [], news: [], nextId: 1, live: false };
        c.real = swapIds(next.real!, to); if (c.real.squads) delete c.real.squads[ME]; c.divs = next.divs.map((d) => d.map((q) => to.get(q) ?? q)); c.div = c.divs.findIndex((d) => d.includes(ME));
        delete c.adj[ME]; c.adj[viejo] = 0; c.adj[viejo] = clamp(levelOf(next, ME) - levelOf(c, viejo), -8, 26);
        suyos?.forEach((p, i) => { const q = local ? locally(p, LOCAL_TOP) : structuredClone(p); if (c.squad[i]) c.squad[i] = { ...q, id: c.squad[i].id }; else if (i < MAX_SQUAD) c.squad.push({ ...q, id: `yo-m${i}` }); });
        for (const k of ['cuna', 'eyes', 'am', 'modo', 'cierre', 'inf', 'gone', 'draft', 'tr', 'due', 'sev', 'ico', 'nat', 'mios', 'rec', 'album', 'riv', 'fig', 'shield', 'near', 'asc', 'champs', 'conti', 'seen', 'devIn'] as const) delete (c as Partial<Career>)[k];
        c.champs = null;
        if (next.draft && canDraft(c)) c.draft = { on: next.draft.on, ...(next.draft.gone ? { gone: next.draft.gone } : {}) };
        fijarModo(c);
    }
    c.season = next.season; c.history = []; c.closed = null; c.dt = dt; c.trust = 60; if (next.palm) c.palm = swapIds(next.palm, to); if (next.vidas) c.vidas = swapIds(next.vidas, to); delete c.memo; if (next.pago) c.pago = next.pago;
    c.files = Object.fromEntries(c.squad.map((p, i) => [p.id, { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season + (i % 3), was: ovr(p) }]));
    openSeason(c, rng); if (c.am) abrir(c, true); c.news = [`${dt.name} es el nuevo manager de ${c.you.name}.`, ...c.news]; c.rng = rng.state;
    return c;
}
/** Una carrera de antes se suma a la jefatura: desde ese día hay objetivos a medida, y puede haber despido. */
export function presentarse(prev: Career, name: string, modo: Exigencia): Career {
    if (!prev.real) return prev;
    const c = copy(prev); if (c.dt) { c.dt.name = nuevoManager(name).name; c.dt.modo = modo; return c; }
    c.dt = nuevoManager(name, modo, 1); c.dt.ini = obrasDe(c); if (!c.day && !c.closed && !c.live) pedir(c); return c;
}
const obrasDe = (c: Career) => ({ fac: FACILITIES.reduce((v, f) => v + (f.id === 'estadio' ? 0 : c.fac[f.id]), 0), est: c.fac.estadio + WORKS.reduce((v, w) => v + c.works[w.id], 0) + Number(!!c.site) });
/** Lo que lleva hecho este año, con lo que solo cuenta la jefatura. */
export function marcha(c: Career): Run {
    if (!c.dt?.ini) return c.run;
    const q = obrasDe(c), estadio = Math.max(0, q.est - c.dt.ini.est);
    return { ...c.run, estadio, obras: estadio + Math.max(0, q.fac - c.dt.ini.fac), crecen: c.squad.filter((p) => p.age < 23 && ovr(p) > (c.files[p.id]?.was ?? 99)).length, ...(c.closed ? { move: c.closed.move } : {}) };
}
/** Leyó la advertencia. */
export const leido = (c: Career): Career => { if (!c.dt?.aviso) return c; const dt = { ...c.dt }; delete dt.aviso; return { ...c, dt }; };
/** En un club profesional la jefatura mira la tabla durante el año: advierte y, si no levanta, no espera al final. */
function vigilar(c: Career) {
    const m = c.dt; if (!m || !c.real || m.fuera || m.modo === 'libre' || !conContrato(c) || !c.goals.length) return;
    const l = c.cal.map((d, i) => (d.k === 'liga' ? i : -1)).filter((i) => i >= 0), done = l.filter((i) => i < c.day).length, at = revisiones(done, l.length); if (at <= (m.rev ?? 0) || done >= l.length) return;
    m.rev = at; const pos = standings(c).findIndex((r) => r.id === ME) + 1, q = revisar(m, c.trust, vaMal(c.goals[0], pos, moves(c).up, m.modo)); c.trust = q.trust;
    if (m.aviso) c.news.push('La jefatura te advirtió: los resultados no alcanzan.');
    if (q.fuera) { m.fuera = 1; m.en = done; m.won = trophies(c).length; m.fama = clamp(m.fama - 13, 0, 100); c.news.push(`La jefatura despidió a ${m.name}.`); }
}
/** La jefatura arma lo que pide este año. */
function pedir(c: Career) {
    delete c.dt!.rev; delete c.dt!.avisos; delete c.dt!.aviso;
    const l = leagueOf(c).filter((id) => id !== ME).map((id) => levelOf(c, id)), me = levelOf(c, ME), way = c.real!.noa ? { up: 0, down: 0 } : moves(c), games = c.cal.filter((d) => d.k === 'liga').length, junta = c.credits + purse(c) * games * 0.35, paso = nextStep(c);
    c.goals = objetivos(createRng(hashSeed(`jefatura:${openSeed(c)}:${c.season}`)), c.sport, { rank: strength(c), teams: l.length + 1, gap: me - Math.max(...l), ...way, games, purse: purse(c), young: c.squad.filter((p) => p.age < 23).length, estadio: !c.site && c.fac.estadio < MAX_LEVEL && upgradeCost(c.fac.estadio, c, 'estadio') <= junta, obra: !!paso && paso.cost <= junta }, c.dt!.modo);
}
/** El año visto por la jefatura: cuánto cambia la relación, la fama del manager y si sigue. */
function rendir(c: Career, place: number, move: number) {
    const m = c.dt!, run = marcha(c), [g, ...l] = c.goals, main = goalDone(g, run, place), champion = place === 1 && !!leagueOf(c).length;
    const by = balance(m.modo, { main, cerca: g.kind === 'puesto' && place - g.n === 1, otros: l.filter((q) => goalDone(q, run, place)).length, de: l.length, move, champion, pedia: g.n === 1 && g.kind === 'puesto' });
    c.trust = clamp(c.trust + by, 0, 100); m.ult = by; if (!m.fuera) m.fama = clamp(m.fama + (main ? 4 : -5) + (champion ? 8 : 0) - move * 6, 0, 100);
    return main;
}

/** El nivel de un club creado para la división de Desarrollo de esa región, en la escala mundial: algo menos que los de la última. */
const DEV = new Map<string, number>();
export function devLevel(sport: Sport, gender: Gender, region: Region): number {
    const key = `${sport}:${gender}:${region}`, was = DEV.get(key); if (was !== undefined) return was;
    const l = pyramid(sport, gender, shapeOf(sport, gender, region) ? region : 'ar').at(-1)!, v = Math.round(l.reduce((v, id) => v + levelAs(sport, findClub(sport, id)!, false), 0) / l.length) - 3;
    DEV.set(key, v); return v;
}
/** La división de Desarrollo: los clubes armados a mano y, hasta completarla, otros inventados algo más flojos que los de la última división. `low`: el nivel de esa división en la escala mundial, en la que se guardan los inventados. */
function openDev(sport: Sport, gender: Gender, seed: string, size: number, low: number, folk: string[], own: string[], me: boolean, mine: string): { ids: string[]; made: Club[] } {
    const l = [...new Set(own)].map((id) => findClub(sport, id)).filter((q): q is Club => q?.gender === gender).slice(0, MAX_DIVISION - 1), made: Club[] = [];
    for (let i = 0; l.length + made.length + Number(me) < size; i++) { const q = inventClub(sport, gender, folk[i % folk.length], clamp(low - 3 - (i % 5) * 1.1, sport === 'rugby' ? 12 : 30, 90), `${seed}:${i}`, [mine, ...[...l, ...made].map((x) => x.name)]); made.push({ ...q, id: q.id.replace('propio-', 'inv-') }); }
    return { ids: [...l.map((q) => q.id), ...made.map((q) => q.id), ...(me ? [ME] : [])], made };
}
/** Los clubes armados a mano que se pueden sumar a Mi Club: los de su región que todavía no juegan. */
export function devClubs(c: Pick<Career, 'sport' | 'gender' | 'region' | 'divs'>, own: Club[]): Club[] {
    const lands = regionInfo(c.region ?? 'ar').lands, busy = new Set(c.divs.flat());
    return own.filter((q) => q.gender === c.gender && lands.includes(q.land ?? 'ARG') && !busy.has(q.id));
}
/** Abre la división de Desarrollo o le suma clubes. Vale enseguida si no se jugó nada; si no, el año que viene. Con null, se deja sin efecto. */
export function planDev(prev: Career, ids: string[] | null): Career {
    if (prev.real || prev.closed) return prev;
    const c = copy(prev); delete c.devIn;
    if (!ids) return c;
    c.devIn = ids;
    if (c.day || c.results.length || c.live) return c;
    const rng = rngFromState(c.rng); applyDev(c); openSeason(c, rng); c.rng = rng.state;
    return c;
}
/** Si a esta partida le faltan las categorías regionales: es de cuando había solo cinco divisiones. */
export const canReg = (c: Career) => { const q = !c.real && c.reg === undefined && c.div >= 0 && !c.cont.length ? shapeOf(c.sport, c.gender, c.region ?? 'ar') : undefined; return !!q?.grupos && (c.dev ?? c.divs.length) === q.at.length && !strangers(c, c.region ?? 'ar').length; };
/** Le suma las categorías regionales a una partida que ya venía. Nadie se mueve: el club, sus rivales, los resultados y las cinco divisiones quedan como estaban, y las nuevas se abren abajo con clubes más flojos que los de la última. */
export function addReg(prev: Career, late = !!(prev.day || prev.results.length || prev.live)): Career {
    if (!canReg(prev)) return prev;
    const c = copy(prev), reg = c.dev ?? c.divs.length, list = clubsOf(c.sport, c.gender, 'ar').map((q) => q.id), at = new Map(list.map((id, i) => [id, i])), busy = new Set(c.divs.flat()), rank = c.divs[reg - 1].flatMap((id) => at.get(id) ?? []).sort((a, b) => a - b), cut = rank.at(-1) ?? 0;
    const pool = clubsOf(c.sport, c.gender, 'ar').filter((q) => !busy.has(q.id) && q.name !== c.you.name).map((q) => q.id), low = (i: number) => (c.dev !== undefined && i >= c.dev ? i + LEVELS : i);
    // La de Desarrollo sigue siendo la última: se corre, y también en la historia del club.
    c.div = low(c.div); for (const h of [...c.history, ...(c.closed ? [c.closed] : [])]) h.div = low(h.div);
    c.divs.splice(reg, 0, ...openGrupos(pool, (id) => at.get(id)! > cut)); if (c.dev !== undefined) c.dev += LEVELS;
    c.reg = reg; c.zona = firstGroup(zonaOf(clubsOf(c.sport, c.gender, 'ar').find((q) => q.name === c.you.name)?.id ?? '') ?? 0);
    if (late) c.regIn = c.season;
    return c;
}
/** Se sumaron con la temporada empezada: el club no puede bajar de la que era la última. */
export const spared = (c: Career) => c.regIn === c.season && c.div === c.reg! - 1;
/** Desde una división nacional, a qué grupo regional iría el club. */
export const setZona = (c: Career, g: number): Career => (c.reg === undefined || isReg(c, c.div) ? c : { ...c, zona: clamp(g, 0, GRUPOS.length - 1) });
function applyDev(c: Career) {
    const own = (c.devIn ?? []).filter((id) => !c.divs.some((d) => d.includes(id)) && findClub(c.sport, id)); delete c.devIn;
    if (c.dev === undefined) {
        const last = isReg(c, c.divs.length - 1) ? groupsOf(c.divs[c.divs.length - 1])[c.zona ?? 0] : c.divs[c.divs.length - 1], low = last.filter((id) => id !== ME).reduce((v, id, _, q) => v + levelOf(c, id) / q.length, 0), d = openDev(c.sport, c.gender, `${c.season}:${c.you.name}`, last.length, amateurs(c) ? toWorld(low) : low, regionInfo(c.region ?? 'ar').folk, own, false, c.you.name);
        c.guests = [...(c.guests ?? []), ...d.made]; c.divs.push(d.ids); c.dev = c.divs.length - 1; return;
    }
    // Los nuevos ocupan el lugar de los inventados; cuando no quedan, la división crece.
    const d = c.divs[c.dev];
    for (const id of own) { const i = d.findIndex((q) => q.startsWith('inv-')); if (i >= 0) d[i] = id; else if (d.length < MAX_DIVISION) d.push(id); }
}
/** Guarda en la partida los clubes que no son del catálogo. */
function keepGuests(c: Career) {
    const l = new Map((c.guests ?? []).map((q) => [q.id, q]));
    for (const id of [...c.divs.flat(), ...(c.real?.cups ?? []).flatMap((q) => q.far)]) if (isOwn(id)) { const q = findClub(c.sport, id); if (q) { const { squad: _s, ...rest } = q; void _s; l.set(id, rest); } }
    if (l.size) c.guests = [...l.values()];
}
/** La misma gente que ese club tiene en los demás modos, y tres más para completar el plantel. En un club de la región están también los suyos del Super Rugby Américas: mientras se juega faltan (`sraTurn`). */
function realSquad(sport: Sport, club: Club, level: number, formation: string, rng: Rng): Player[] {
    const from = origin(club), land = countryOf(club.id, club.group), at = (i: number) => (typeof from === 'string' ? from : from[i % from.length]);
    const l = makeSquad(sport, club.id, level, club.gender, formation, 0, from), lasts = new Set(l.map((p) => p.last)), fulls = new Set(l.map((p) => `${p.first} ${p.last}`));
    const out = l.map((p, i) => (at(i) === 'ARG' ? p : { ...p, from: at(i) }));
    const more = spare(club.id, l);
    for (let i = 0; i < 3; i++) { const p = makePlayer(rng, `${club.id}-x${i}`, more[i] ?? rng.pick(POSITIONS[sport]), level - 5, club.gender, rng.int(18, 22), land); if (land !== 'ARG') p.from = land; out.push(rename(rng, p, club.gender, lasts, fulls)); }
    const all = realNames(club.id, out, 0); return sport === 'rugby' && club.gender === 'm' ? withPros(club.id, all, STARTERS.rugby).map((p) => (p.from || land === 'ARG' ? p : { ...p, from: land })) : all;
}
/** La copa que esa división comparte con otras, si la hay. */
const commonOf = (c: Pick<Career, 'real'>, div: number, turno: Turno = 'local') => c.real?.cups?.find((q) => turnoEn(q) === turno && q.in.includes(c.real!.tiers[div]?.id));
/** Los clubes de una copa entre ligas. Donde entran unos pocos de cada una, los que mejor terminaron el año pasado; el primer año, los más fuertes y el club propio, invitado. */
export function idsIn(c: Career, q: Common): string[] {
    const here = c.divs.flat(), r = c.real!, pick = (ids: string[], id: string) => {
        const n = entran(q, id); if (!n) return ids;
        const was = r.order?.[id], at = (x: string) => (x === ME && (q.nueva || !was) ? 0 : was ? was.indexOf(x) + 1 || 99 : 1);
        return ids.slice().sort((a, b) => at(a) - at(b) || levelOf(c, b) - levelOf(c, a) || a.localeCompare(b)).slice(0, n);
    };
    return [...new Set([...r.tiers.flatMap((t, i) => (q.in.includes(t.id) ? pick(c.divs[i], t.id) : [])), ...q.far.filter((id) => !here.includes(id) && findClub(c.sport, id))])];
}
/** Quiénes juegan la copa de esa división: los suyos o, si es compartida, los de todas esas ligas. */
function localIds(c: Career, div: number): string[] {
    const q = commonOf(c, div); if (!q) return (div < 0 ? c.cont : div === c.div ? leagueOf(c) : c.divs[div]).slice();
    return idsIn(c, q);
}
/** Las ligas que juegan la copa en común de la división propia. */
export const commonWith = (c: Career, turno: Turno = 'local'): string[] => { const q = commonOf(c, c.div, turno); return q ? [...c.real!.tiers.filter((t) => q.in.includes(t.id)).map((t) => t.name), ...(q.more ?? [])] : []; };
/** En qué parte de cada tramo del año cae una fecha de cada copa: así no se pisan. */
const CAE: Record<Turno, number> = { local: 0.5, inter: 0.2, cup3: 0.35, cup4: 0.7 };
/** La copa de la división o una a medida: reparte sus fechas entre las de liga que quedan. */
function openLocal(c: Career, k: Turno = 'local') {
    const form = commonOf(c, c.div, k), ids = (k === 'local' ? localIds(c, c.div) : idsIn(c, form!)).sort((a, b) => levelOf(c, b) - levelOf(c, a) || a.localeCompare(b)), cup = openComun(ids, form), days = comunDays(cup, ids.length);
    const free = c.cal.flatMap((d, i) => (d.k === 'liga' && (!c.day || i > c.day) ? [i] : []));
    c[k] = cup;
    for (let n = days - 1; n >= 0; n--) c.cal.splice(free[Math.floor(((n + CAE[k]) * free.length) / days)] + 1, 0, { k, n });
}
const sinCopas = (c: Career) => { c.local = null; for (const k of TURNOS) if (k !== 'local') delete c[k]; };
/** Las copas entre ligas del año. Se juegan si hay cuatro clubes o más y el propio está entre los que entran. */
function openShared(c: Career) {
    sinCopas(c);
    for (const k of TURNOS) { const q = commonOf(c, c.div, k), ids = q ? idsIn(c, q) : []; if (ids.length > 3 && ids.includes(ME)) openLocal(c, k); }
}
export const interName = (c: Pick<Career, 'real' | 'div'>) => commonOf(c, c.div, 'inter')?.name ?? 'Copa internacional';
export const sharedName = (c: Career, k: Turno) => (k === 'inter' ? interName(c) : k === 'local' ? localName(c, c.div) : commonOf(c, c.div, k)?.name ?? 'Copa');
/** Las copas a medida que le tocan a la división propia este año, juegue o no. */
export const copasMias = (c: Career) => TURNOS.flatMap((k) => { const q = c.real && commonOf(c, c.div, k); return q ? [{ k, name: q.name, lib: !!q.lib, juega: !!c[k] }] : []; });
/** Cuántas fechas de esa copa ya pasaron. */
const sharedDone = (c: Career, k: Turno) => c.cal.slice(0, c.day).filter((d) => d.k === k).length;
/** Lo que se dice al quedar afuera antes del cuadro. */
export const IN_GROUPS = 'Fase de grupos';
/** Lo que viene de esa copa: la ronda o la fecha del grupo, y sus partidos. */
export function sharedNext(c: Career, k: Turno): { name: string; pairs: [string, string][] } | null {
    const l = c[k]; if (!l) return null;
    const n = sharedDone(c, k), days = groupDays(l), pairs = comunGames(l, n);
    return pairs.length ? { name: n < days ? `Grupo, fecha ${n + 1} de ${days}` : localRound(c, k), pairs } : null;
}
export const localName = (c: Pick<Career, 'real' | 'dev' | 'reg' | 'mun'>, div: number) => commonOf(c, div)?.name ?? (isReg(c, div) ? 'Copa Regional' : `Copa de ${div ? 'la ' : ''}${divisionName(div, c)}`);
export const localRound = (c: Career, k: Turno = 'local') => { const l = c[k]; return !l ? '' : l.byes.length && l.pairs.length ? 'Primera ronda' : l.ko.length && l.pairs.length === 16 ? 'Ronda de 32' : roundName((l.pairs.length || 1) * 2); };
/** Suma al calendario los playoffs por el título. Con Apertura y Clausura, los primeros van a mitad de año. */
function finales(c: Career) {
    const K = Math.ceil(Math.log2(Math.max(1, titleCut(c)))), ap = aperturaDe(c), days = (from: number) => Array.from({ length: K }, (_, n) => ({ k: 'copa' as const, n: from + n }));
    if (ap && !c.ape && !c.cup.ko) c.cal.splice(c.cal.findIndex((d) => d.k === 'liga' && d.n === ap - 1) + 1, 0, ...days(0));
    c.cal.push(...days(c.ape?.ko.length ?? (ap ? K : 0)));
}
function openSeason(c: Career, rng: Rng, /** Los campeones del año que terminó. */ reales: string[] = []) {
    let total: number, cups = 0; c.works = greener(c).works;
    // El calendario se sortea todos los años: nunca se juega en el mismo orden.
    // Va con su propio azar: lo demás de la temporada no cambia por el sorteo.
    const lot = createRng(hashSeed(`sorteo:${rng.state >>> 0}`));
    if (!c.real) { c.mundo = openWorld(c, c.mundo); drawConti(c, lot); }
    c.divs = c.divs.map((d, i) => (isReg(c, i) ? groupsOf(d).flatMap((g) => shuffle(g, lot)) : shuffle(d, lot)));
    delete c.asc; const mine = myGroup(c); if (mine !== null) c.zona = mine;
    c.cal = []; c.open = { seed: rng.state >>> 0, adj: { ...c.adj }, draw: true };
    if (c.real) {
        // En la pirámide real no hay copa inventada: arriba, los primeros juegan por el título.
        c.cup = { size: titleCut(c), pairs: [], results: [], out: null }; total = rounds(c).length;
    } else {
        const all = c.divs.flat();
        let size = 32; while (size > all.length) size /= 2;
        // Arriba, la copa se juega contra los de arriba: Primera y así hasta completar.
        const high = c.div <= 0 ? all : shuffle(all, rng);
        const others = high.filter((id) => id !== ME).slice(0, size - 1);
        c.cup = { size, pairs: pair(shuffle([ME, ...others], rng)), results: [], out: null };
        total = (leagueOf(c).length - 1) * 2; cups = Math.log2(size);
    }
    for (let r = 0, k = 0; r < total; r++) { c.cal.push({ k: 'liga', n: r }); if (k < cups && r % 3 === 1) c.cal.push({ k: 'copa', n: k++ }); }
    c.day = 0; sinCopas(c); keepGuests(c);
    // El que juega la Copa Continental no juega la de la división: el año ya es largo.
    if (c.conti && inConti(c.conti, ME)) for (let n = CONTI_DAYS - 1; n >= 0; n--) c.cal.splice(c.cal.findIndex((d) => d.k === 'liga' && d.n === contiAt(n, total)) + 1, 0, { k: 'conti', n });
    else if (!c.real) openLocal(c); else openShared(c);
    const last = c.history.at(-1);
    c.champs = null;
    if (c.real) {
        if (c.real.path) c.real.on = c.real.path; else delete c.real.on;
        const x = last ? extraFor(c.sport, c.gender, c.real.tiers[last.div].id, last.place ?? last.pos, wonLeague(c, last) || !!last.ape, ME, rng, wonCups(last).find((q) => Object.values(SIDE_NAME).includes(q)) ?? (ganoLugar(c, last) ? SIDE_NAME.lib : undefined) ?? (last.champs === 'Campeón' ? last.extra : undefined), cuposOf(c), c.real.path, euroOf(c)) : null;
        // La final contra la otra liga es con el que la ganó de verdad ese año.
        if (x?.name === FINAL) { const far = leagueById(c.sport, c.real.tiers[last!.div].id === 'sra' ? 'us-mlr' : 'sra'), won = last!.rec?.otros.find(([t]) => t === far?.name)?.[1], id = (far ? clubesAjeno(c, far.id) : undefined)?.find((q) => clubOf(c, q).name === won || !!alDia(c.sport, q, won ?? '')); if (id) x.rivals = [id]; }
        if (x) enterCup(c, x, c.real.tiers[last!.div].id);
    } else if (last && (last.conti === 'Campeón' || (last.pos === 1 && (last.div < 0 || (last.div === 0 && !PARTNER[c.region ?? 'ar']))) || (c.mun && last.div < 0 && last.pos <= AL_MUNDIAL))) {
        // Cada ronda, uno mejor: el último es el más fuerte de los tres.
        const l = reales.length > 3 ? reales : campeonesDe(c), van = shuffle(l, rng).slice(0, 3); if (van.every((id) => !isForeign(id))) van.sort((a, b) => levelOf(c, a) - levelOf(c, b) || a.localeCompare(b));
        c.champs = { rivals: van, out: null }; c.champs.ramas = ramasDe(c, undefined, l);
    }
    if (c.champs) dateCup(c, 0);
    delete c.ape; if (c.real) finales(c);
    if (lados(c)) c.cal.push({ k: 'ascenso', n: 0 });
    if (mine !== null || porMundial(c)) for (let n = 0; n < koDays(ascCut(c, c.div)); n++) c.cal.push({ k: 'ascenso', n });
    if (!c.real) { for (const r of Object.keys(c.mundo!).sort() as Region[]) c.mundo![r] = c.mundo![r]!.map((d) => shuffle(d, lot)); }
    c.day = 0; c.results = []; c.closed = null; if (c.eyes) c.eyes = newEyes(c.eyes); delete c.done; delete c.tell; delete c.sev; delete c.nat; delete c.mios; delete c.ico; if (c.ut) c.ut.bought = 0;
    for (const p of c.squad) { p.pj = 0; p.goals = 0; delete p.min; p.energy = 100; p.inj = 0; delete p.ban; delete p.sel; }
    for (const b of [...Object.values(c.files), ...(c.tr?.list ?? []).map((q) => q.bio)]) if (b) delete b.yr;
    c.signed = 0; c.bid = null; c.threads = c.threads.filter((t) => alive(t, scene(c)));
    refreshMarket(c, rng);
    const rank = strength(c); if (c.real?.noa) total += 9; // falta el Regional
    c.run = NEW_RUN(); c.sponsor = null; c.ask = null; c.asked = []; delete c.prensa; delete c.promete;
    c.offers = sponsorsFor(rng, purse(c), total, clamp(rank, 2, 6));
    openYouth(c);
    if (c.dt && c.real) { c.dt.ini = obrasDe(c); pedir(c); } else c.goals = goalsFor(rng, c.sport, purse(c), c.real ? rank : Math.min(rank, leagueOf(c).length - 1), total, !!c.real);
    c.news = c.news.filter((q) => !AWAY_NEWS.test(q)); sraTurn(c, rng);
}
/** Sortea la Copa Continental: los ocho primeros de Primera, que son los que se quedaron, y ocho de la región vecina. */
function drawConti(c: Career, rng: Rng) {
    delete c.conti;
    const near = PARTNER[c.region ?? 'ar']; if (!near) return;
    const real = c.mundo?.[near]?.[0]?.slice(0, SIDE), home = c.divs[0].slice(0, SIDE), guests = real?.length === SIDE ? real : FOREIGN.map((q) => q.id);
    if (home.length < SIDE) return;
    // Cada uno juega con el nivel que tiene.
    c.conti = openConti(home, guests, (id) => levelOf(c, id), {}, rng);
}
/** Por dónde va la Copa Continental, en palabras. */
export const contiStage = (n: number) => (n < GROUP_DAYS ? `Grupo, fecha ${n + 1} de ${GROUP_DAYS}` : CHAMP_ROUND[n - GROUP_DAYS]);
/** Terminó una fecha de la Copa Continental. */
function afterConti(c: Career, n: number, day: Result[], played: Played | null) {
    const q = c.conti!, t = contiName(c), sport = c.sport, mine = played?.result; stepConti(q, sport, n, day);
    if (mine) {
        const won = winnerOf(mine) === ME, even = mine.hs === mine.as;
        if (n < GROUP_DAYS) {
            const rows = contiTables(q, sport).find((l) => l.some((r) => r.id === ME))!, at = rows.findIndex((r) => r.id === ME) + 1; if (won || even) c.credits += purse(c) * (won ? 1 : 0.5);
            if (n < GROUP_DAYS - 1) c.news.push(`${even ? 'Empataste' : won ? 'Ganaste' : 'Perdiste'} en el grupo. ${t}: vas ${at}.º.`);
            else if (at <= 2) c.news.push(`Pasaste el grupo: ${at}.º. ${t}: siguen los cuartos de final.`);
            else { q.out = GROUP; c.news.push(`Terminaste ${at}.º en el grupo. ${t}: quedaste afuera.`); }
        } else if (!won) { q.out = contiStage(n); c.news.push(`Quedaste afuera. ${t}: ${contiStage(n).toLowerCase()}.`); }
        else if (n < CONTI_DAYS - 1) { const prize = purse(c) * 2; c.credits += prize; c.news.push(`Pasaste de ronda. ${t}: ${prize} créditos.`); }
        else { const prize = 2500; q.out = 'Campeón'; crown(c, 'continental', t, prize, played!); c.credits += prize; c.fans = clamp(c.fans + 15, 0, 100); c.news.push(`Ganaste la ${t}: ${prize} créditos. El año que viene jugás el ${WORLD_CUP}.`); }
    }
    if (q.champion) tell(c, contiRec(c));
}
const contiRec = (c: Career) => (c.conti?.champion ? cupRec(contiName(c), c.conti.ko, ME, (id) => who(c, id)) : null);
/** Cuántos clasifican a los playoffs en la división en la que está; cero si no hay. */
export const titleCut = (c: Career): number => (c.real ? playoffs(c.real, c.divs, c.div) : 0);
/** Con qué liga cruza los playoffs la división en la que está, o null. */
export const mixOf = (c: Career): Mix | null => (c.real && c.div >= 0 ? mixes(c.real, c.divs)[c.div] : null);
export const mixName = (c: Career): string => { const m = mixOf(c); return !m ? '' : m.far?.name ?? c.real!.tiers[m.at].name; };
/** La tabla de hoy de la liga con la que se cruza. */
const mateRows = (c: Career, whole: boolean): Row[] => { const id = mixOf(c)!.id; return others(c, whole, (t) => t.id === id).find((t) => t.id === id)?.rows ?? []; };
/** Los clasificados a los playoffs con la tabla de hoy, del primero al último. `whole`: con la otra liga terminada. */
const seedsOf = (c: Career, whole = false): string[] => { const m = mixOf(c); return m ? c.cup.seeds ?? crossSeeds(standings(c), mateRows(c, whole), m.n) : koSeeds(torneoRows(c).slice(desdeDe(c), desdeDe(c) + titleCut(c)).map((r) => r.id), koOf(c), conferences(c), hashSeed(`${c.open?.seed ?? c.season}:${c.div}${c.ape ? ':cla' : ''}`)); };
/** Cómo se sube de la división propia, donde hay playoffs. */
export const subeDe = (c: Career): Fmt['sube'] => (c.real && !c.real.noa && !mixOf(c) && c.real.tiers[c.div]?.up >= 0 && hasPlayoffs(c) ? comoSube(c.real, c.divs, c.div) : undefined);
/** Desde qué puesto entran a los playoffs: donde el primero ya es campeón y sube, desde el segundo. */
const desdeDe = (c: Career) => Number(subeDe(c) === 'espera');
/** Cómo se arma el cuadro de la liga propia, si se lo cambió. */
const koOf = (c: Career) => (mixOf(c) ? undefined : c.real?.fmt?.[c.real.tiers[c.div]?.id]?.ko);
/** Quiénes entran a los playoffs, en una frase. */
export const whoEnters = (c: Career): string => { const m = mixOf(c), n = titleCut(c); return m ? `Entran ${m.n} de ${divisionName(c.div, c)} y ${m.n} de ${mixName(c)}.` : desdeDe(c) ? `Entran del segundo al ${ORDINAL[n + 1]}.` : `Entran los ${HOW_MANY[n] ?? n} primeros.`; };
export const ORDINAL: Record<number, string> = { 3: 'tercero', 5: 'quinto', 7: 'séptimo', 9: 'noveno', 17: 'decimoséptimo' };
/** Si en la división en la que está se asciende por los playoffs, y no por la tabla. */
export const upByKo = (c: Career): boolean => !!c.real && !c.real.noa && c.real.tiers[c.div]?.up >= 0 && hasPlayoffs(c) && subeDe(c) !== 'tabla';
export const hasPlayoffs = (c: Career) => titleCut(c) > 0;
/** La ronda que se juega. Con seis clasificados, los dos primeros esperan en la semifinal. */
export const cupRound = (c: Career) => roundName(c.cup.byes?.length ? 8 : (c.cup.pairs.length || c.cup.results.length) * 2);
export const HOW_MANY: Record<number, string> = { 2: 'dos', 4: 'cuatro', 6: 'seis', 8: 'ocho', 16: 'dieciséis' };
/** Entra a una copa de clubes. Cada rival juega con el nivel que tiene: no se acomoda al del club. `league`: con la que se clasificó. */
function enterCup(c: Career, x: Extra, league: string) {
    const old = c.champs, before = [...(old?.before ?? []), ...(old?.name && old.out === 'Campeón' ? [old.name] : [])], q = cuposOf(c);
    const { grp, ...cup } = x;
    c.champs = { ...cup, ...(grp ? { grp: { ids: grp, results: [] } } : {}), out: null, ...(before.length ? { before } : {}), ...(old?.name ? { skip: c.cal.slice(0, c.day + 1).filter((d) => d.k === 'campeones').length } : {}) };
    // Lo que creció cada uno está en la escala local: en una liga que se juega en la mundial vale menos.
    if (q) c.champs.by = Object.fromEntries(x.rivals.map((id) => [id, Math.round(lift(q, id) * (amateurs(c) ? 1 : LOCAL_STEP) * 10) / 10 || 0]));
    c.champs.ramas = ramasDe(c, league);
}
/** Terminó una copa. Si la ganó, sigue la que viene; si no, la que ya tenía por su puesto en la liga. */
function onward(c: Career, won: boolean, rng: Rng) {
    const q = c.champs!; if (!c.real || !q.name) return;
    const league = c.real.tiers[c.div].id, up = won ? extraAfter(c.sport, c.gender, league, q.name, ME, rng, cuposOf(c), c.real.on) : null, low = !won && q.previa && q.out === 'Fase previa' ? euroDrop(q.name) : null, euro = euroOf(c), x = low && euro ? drawEuro(league, low, false, ME, rng, euro) : up ?? (q.then ? drawCup(c.sport, c.gender, league, q.then, ME, rng, cuposOf(c) ?? undefined) : null);
    if (!x) return;
    // Lo que faltaba de la copa perdida ya no se juega.
    c.cal = c.cal.filter((d, i) => i <= c.day || d.k !== 'campeones');
    if (up && q.then && !Object.values(SIDE_NAME).includes(up.name)) x.then = q.then;
    enterCup(c, x, league); dateCup(c, c.day + 1); c.news.push(low ? `Seguís en la copa de abajo: ${x.name}.` : up ? `Clasificaste: ${x.name}. Se juega este año.` : `Ahora sigue la ${x.name}: el lugar lo tenías por la liga.`);
}
/** Los campeones de otros países que pueden ir al Mundial de Clubes. */
/** El mejor club de un país que no juega ninguna de tus ligas, o el equipo inventado si no hay ninguno. */
function campeonDe(c: Career, code: string, used: Set<string>): string {
    return CLUBS[c.sport].filter((q) => (q.group === 'pro' || q.group === 'club') && q.gender === c.gender && !used.has(q.id) && !isFranchise(q.id) && q.name !== c.you.name && countryOf(q.id, q.group) === code).sort((a, b) => (rawLevel(c.sport, b.id) ?? 0) - (rawLevel(c.sport, a.id) ?? 0) || a.id.localeCompare(b.id))[0]?.id ?? `camp-${code}`;
}
/** Los campeones del año que termina: el de la Primera de cada región y los mejores de la Liga Mundial. Son los que se cruzan en el Mundial de Clubes. */
function campeonesDelAnio(prev: Career): string[] {
    if (!conMundial(prev) || !prev.closed) return [];
    const at = (id: string) => levelOf(prev, id), l = campeonesDeRegion(prev, others(prev, true, PRIMERAS), at, prev.div === 0 ? standings(prev)[0].id : null), arriba = prev.mun && prev.div < 0 ? standings(prev).slice(0, AL_MUNDIAL + 1).map((r) => r.id) : [];
    // De la propia región no va nadie más, salvo que venga de la Liga Mundial.
    return [...new Set([...arriba, ...l.filter((id) => regionOf(id) !== (prev.region ?? 'ar'))])].filter((id) => id !== ME);
}
const campeonesDe = (c: Career) => { const near = regionInfo(c.region ?? 'ar').lands; return Object.keys(amateurs(c) ? NEAR : SCOUTED[c.sport]).filter((q) => !near.includes(q)).sort().map((q) => campeonDe(c, q, new Set([...c.divs.flat(), ...c.cont]))); };
const extraLeague = (c: Career) => c.real?.tiers[c.history.at(-1)?.div ?? c.div]?.id ?? c.real?.tiers[c.div]?.id;
/** Cuántos partidos de la copa de ahora pasaron. */
export const extraDays = (c: Career) => c.cal.slice(0, c.day).filter((d) => d.k === 'campeones').length - (c.champs?.skip ?? 0);
/** El cuadro de la copa a la que se clasificó. */
export const extraBracket = (c: Career): Stage[] => (c.champs ? llaveDe(c, extraDays(c), extraLeague(c), campeonesDe(c)) : []);
/** Los títulos de copa de una temporada, sin contar los de la liga. */
const wonCups = (h: Season) => [...(h.champs === 'Campeón' && h.extra ? [h.extra] : []), ...(h.cups ?? [])];
/** Ganó una copa a medida que da un lugar en la Libertadores. */
const ganoLugar = (c: Career, h: Season) => TURNOS.some((k) => { const q = commonOf(c, h.div, k); return !!q?.lib && (k === 'local' ? h.local === 'Campeón' && (h.copaN ?? q.name) === q.name : [...(h.inter ? [h.inter] : []), ...(h.mas ?? [])].some(([name, out]) => name === q.name && out === 'Campeón')); });
/** La liga armada a mano que da los lugares de su país: la división más alta de la carrera, si casi todos sus clubes son de uno de los doce. */
function propiaDe(c: Career): Propia | null {
    const r = c.real!, i = r.tiers.findIndex((t, k) => t.up < 0 && c.divs[k].length > 0); if (i < 0 || !esMia(r.tiers[i].id)) return null;
    const d = c.divs[i], land = paisDeLiga(d, (id) => (id === ME ? r.land : (findClub('rugby', id) ?? c.guests?.find((q) => q.id === id))?.land ?? landOf(id))); if (!land) return null;
    // Van los que mejor terminaron; los que recién suben, detrás. El primer año, por fuerza.
    const was = r.order && r.tiers.flatMap((t) => r.order![t.id] ?? []), at = (id: string) => (was!.indexOf(id) + 1 || 999), ids = d.filter((id) => id !== ME).sort();
    return { land, league: r.tiers[i].id, ids: was ? ids.sort((a, b) => at(a) - at(b) || a.localeCompare(b)) : ids, ...(was ? { orden: true as const } : {}) };
}
/** Los lugares de cada país en las dos copas de América; undefined donde no se juegan. */
export function cuposOf(c: Career): Cupos | undefined {
    if (!c.real || c.sport !== 'rugby' || c.gender !== 'm') return undefined;
    const q = c.real.cupos ?? openCupos(), own = propiaDe(c);
    return own ? conPropia(q, own, !c.real.cupos) : c.real.tiers.some((t) => copaLand(t.id)) ? q : undefined;
}
/** El país al que le da lugares la liga de la carrera. */
export const paisCopas = (c: Career): string | null => { const q = cuposOf(c); return !q ? null : q.own?.land ?? c.real!.tiers.map((t) => copaLand(t.id)).find(Boolean) ?? null; };
/** Elige cuántos lugares da la liga en cada copa; con null, vuelven a salir de la cancha. Vale desde el año que viene. */
export function setFijos(prev: Career, n: { lib: number; sud: number } | null): Career {
    const land = paisCopas(prev); if (!land) return prev;
    const c = copy(prev); delete c.real!.fijos; if (n) { const q = conFijos(cuposOf(c)!, land, n).now; c.real!.fijos = { lib: q.lib[land], sud: q.sud[land] }; } return c;
}
/** Una carrera empezada antes de que su liga diera lugares en las copas de América. Lo que se ganó el año pasado lo juega este, si queda temporada. Se hace una sola vez. */
export function sumarCopas(prev: Career): Career {
    const q = prev.real && !prev.real.cupos && !prev.live ? cuposOf(prev) : undefined; if (!q?.own) return prev;
    const c = copy(prev), r = c.real!, last = c.history.at(-1), left = c.cal.slice(c.day).filter((d) => d.k === 'liga').length; r.cupos = guardable(q);
    if (!last && !c.day) return c;
    const league = last && r.tiers[last.div]?.id, rng = createRng(hashSeed(`copas-de-america:${copaKey(c)}:${c.season}`)), x = last && league && !c.champs && !c.closed && left > 3 ? extraFor(c.sport, c.gender, league, last.place ?? last.pos, wonLeague(c, last) || !!last.ape, ME, rng, undefined, q, r.path) : null;
    c.news = [...c.news, `Tu liga ahora da ${q.now.lib[q.own.land]} lugares en la ${SIDE_NAME.lib} y ${q.now.sud[q.own.land]} en la ${SIDE_NAME.sud}. También podés crear copas: están en Liga, Copas.`];
    if (x && league) { enterCup(c, x, league); dateCup(c, c.day); c.news.push(`Por cómo terminaste el año pasado, este año jugás la ${x.name}.`); }
    return c;
}
/** Un Modo carrera de antes de poner las ligas a la par entre países (`data/nivel-mundial.ts`). Los rivales ya salen con el nivel de ahora: el plantel se mueve lo mismo que su división, así nadie gana ni pierde terreno. Por única vez. */
export function aLaPar(prev: Career): Career {
    if (!prev.real || prev.nv || prev.sport !== 'rugby' || prev.live || prev.closed) return prev;
    const local = amateurs(prev), l = leagueOf(prev).filter((id) => id !== ME), by = Math.round(l.reduce((v, id) => { const raw = levelCargado(prev.sport, id), q = raw === undefined ? 0 : ajuste(id, raw); return v + (local || !isAmateur(prev.sport, id) ? q : q * LOCAL_STEP); }, 0) / Math.max(1, l.length));
    if (!by) return { ...prev, nv: 1 };
    const top = local ? LOCAL_TOP : 99, walk = (v: unknown): unknown => {
        if (Array.isArray(v)) return v.map(walk); if (!v || typeof v !== 'object') return v;
        const q = v as Player & { was?: number }; if (q.sk && typeof q.pot === 'number' && q.pos) return { ...moved([q], by, top)[0], pot: clamp(q.pot + by, 1, top), ...(typeof q.was === 'number' ? { was: q.was + by } : {}) };
        return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)]));
    };
    // Los invitados y los planteles elegidos a mano valen lo que dice cada uno.
    const { guests, real, ...rest } = prev, c = { ...(walk(rest) as Career), real, ...(guests ? { guests } : {}), nv: 1 as const };
    c.files = Object.fromEntries(Object.entries(c.files).map(([k, b]) => [k, b.was === undefined ? b : { ...b, was: b.was + by }]));
    if (c.inf?.base !== undefined) c.inf = { ...c.inf, base: c.inf.base + by };
    c.news = [...c.news, by > 0 ? 'Subieron las valoraciones de los clubes argentinos, comparados con los de otros países. Tu plantel sube en la misma medida.' : 'Bajaron las valoraciones de los clubes de tu país, comparados con los de otros países. Tu plantel baja en la misma medida.']; return c;
}
/** Una carrera que tenía la Libertadores o la Sudamericana sin grupos. Si el club todavía no la empezó, se sortea de nuevo con grupos; si no, termina como estaba. */
export function agruparCopa(prev: Career): Career {
    const q = prev.champs; if (!prev.real || prev.live || prev.closed || !q?.name || q.grp || q.out || q.log?.length || !Object.values(SIDE_NAME).includes(q.name) || extraDays(prev) > 0) return prev;
    const c = copy(prev), league = extraLeague(c), x = league && drawCup(c.sport, c.gender, league, q.name, ME, createRng(hashSeed(`grupos:${openSeed(c)}:${c.season}`)), cuposOf(c)); if (!x || !x.grp) return prev;
    c.cal = c.cal.filter((d, i) => i < c.day || d.k !== 'campeones'); if (q.then) x.then = q.then;
    enterCup(c, x, league); if (q.skip === undefined) delete c.champs!.skip; else c.champs!.skip = q.skip; dateCup(c, c.day); c.news = [...c.news, `La ${q.name} ahora tiene fase de grupos: seis fechas, de ida y vuelta, y pasan dos.`]; return c;
}
/** Los lugares de cada liga en las copas abiertas de Europa, si la carrera las juega. */
export const euroOf = (c: Pick<Career, 'real' | 'sport' | 'gender'>): Euro | undefined => (c.real && c.sport === 'rugby' && c.gender === 'm' && (c.real.path === 'europa' || c.real.on === 'europa') && c.real.tiers.some((t) => t.id in EURO_LAND) ? c.real.euro ?? openEuro() : undefined);
/** Con qué se reparten las copas del año que viene. */
export function placesOf(c: Career): Places {
    const q = cuposOf(c), land = q && c.real!.fijos ? paisCopas(c) : null;
    return { cupos: q && land ? conFijos(q, land, c.real!.fijos!) : q, euro: euroOf(c), path: c.real?.path };
}
/** A qué copa por cupos, de América o de Europa, se va con ese puesto en la liga que se juega. */
export const copaFor = (c: Career, pos: number, won: boolean) => (c.real ? spotFor(placesOf(c), c.sport, c.real.tiers[c.div].id, pos, won) : null);
/** Las maneras de jugar que ofrece la liga de la carrera. */
export const plansOf = (c: Career): Plan[] => (c.real ? plansFor(c.sport, c.gender, c.real.tiers[0].id, cuposOf(c)?.own?.land) : []);
/** ¿Se puede elegir qué copas jugar? */
export const canPath = (c: Career) => plansOf(c).length > 1;
/** Elige qué copas jugar. Vale desde el año que viene: lo que ya se está jugando no cambia. */
export function setPath(c: Career, path?: Path): Career { if (!plansOf(c).some((q) => q.path === path) || !canPath(c)) return c; const real = { ...c.real! }; delete real.path; return { ...c, real: path ? { ...real, path } : real }; }
/* ---------- cambiar el torneo ---------- */
/** ¿Se puede cambiar el formato de la liga? El año en dos etapas del NOA es fijo. */
export const canEdit = (c: Career) => !!c.real && !c.real.noa && !c.closed;
/** Hasta cuántos entran en la división de Desarrollo de Mi Club. */
export const MAX_DIVISION = 20;
/** Hasta cuántos clubes entran en la división `i`: con grupos, más. */
const topeEn = (r: Real, i: number) => caben(r.fmt?.[r.tiers[i].id]);
/** Suben o bajan directo, sin contar los que van a un play-out. */
const directo = (n: number, po = 0) => Math.max(0, n - po);
/** Cómo está hoy la división propia, con lo que ya se cambió para el año que viene. */
export function shapeOfTour(c: Career, i = c.div) {
    const r = c.real!, t = r.tiers[i], e = r.edit?.league === t.id ? r.edit : r.otras?.[t.id], mix = mixes(r, c.divs)[i], po = lados(c, i), kids = below(r.tiers, i), n = c.divs[i].length, many = t.up >= 0 && below(r.tiers, t.up).length > 1;
    const cupHere = (k: ClaveCopa): SharedCup | null => { const q = e?.fmt.cups?.[k] ?? (e?.fmt.cups?.[k] === null ? null : r.fmt?.[t.id]?.cups?.[k]); return q === undefined ? leagueById(c.sport, t.id)?.[k] ?? null : q; }, cupFrom = (k: ClaveCopa) => { const q = commonOf(c, i, turnoDe(k)); return q?.by && q.by !== t.id ? { name: q.name, league: leagueById(c.sport, q.by)?.name ?? '' } : null; };
    return { league: t.id, n, laps: (e?.fmt.laps ?? laps(r, n, t.id)) > 1 ? 2 : 1, cut: e?.fmt.cut ?? ownCut(r, c.divs, i), dos: e?.fmt.dos ?? !!r.fmt?.[t.id]?.dos, bonus: e?.fmt.bonus ?? r.fmt?.[t.id]?.bonus ?? 'cuatro' as 'cuatro' | 'tres', cruce: (e?.fmt.cruce !== undefined ? e.fmt.cruce && { with: e.fmt.cruce.with, n: e.fmt.cruce.n } : mix && { with: mix.id, n: mix.n }) as { with: string; n: number } | null, conf: (e?.fmt.conf !== undefined ? e.fmt.conf : confOf(r, c.divs[i], i)) as Conf | null, /** Cómo se sube donde hay playoffs. Null, el que los gana. */ sube: (t.up < 0 ? null : e?.fmt.sube !== undefined ? e.fmt.sube : r.fmt?.[t.id]?.sube) ?? null, ko: (e?.fmt.ko !== undefined ? e.fmt.ko : r.fmt?.[t.id]?.ko) ?? null, cup: cupHere('cup'), inter: cupHere('inter'), cup3: cupHere('cup3'), cup4: cupHere('cup4'), /** Las copas que juega por lo que dice otra liga: se cambian desde esa. */ from: { cup: cupFrom('cup'), inter: cupFrom('inter'), cup3: cupFrom('cup3'), cup4: cupFrom('cup4') }, up: t.up < 0 ? null : many ? null : e?.up ?? directo(climbs(r.tiers, c.divs, i), po?.sube), down: kids.length ? e?.down ?? directo(drops(r.tiers, c.divs, i), po?.baja) : null, /** Los que lo juegan en un play-out. Null, si no se puede: solo donde asciende una única división. */ acUp: t.up < 0 || many ? null : e?.acUp ?? po?.sube ?? 0, acDown: kids.length === 1 ? e?.acDown ?? po?.baja ?? 0 : null, menos: (e ? e.fmt.menos : r.fmt?.[t.id]?.menos) ?? {}, add: e?.add ?? [], out: e?.out ?? [], /** Cuántos suben de más de la división de abajo o, en negativo, cuántos bajan de más. */ extra: e?.size === undefined ? 0 : e.size - (n - e.out.length + e.add.length) };
}
/** Las divisiones que se juegan, de arriba para abajo, con cuántos clubes tiene cada una. */
export function escalera(c: Career): { id: string; i: number; name: string; n: number }[] {
    const T = c.real!.tiers, hondo = (i: number): number => (T[i].up < 0 ? 0 : 1 + hondo(T[i].up));
    return T.flatMap((t, i) => (c.divs[i].length ? [{ id: t.id, i, name: t.name, n: c.divs[i].length }] : [])).sort((a, b) => hondo(a.i) - hondo(b.i) || a.i - b.i);
}
/** Las divisiones de abajo de `i` que se juegan. */
const abajo = (c: Career, i: number): number[] => below(c.real!.tiers, i).filter((k) => c.divs[k].length);
/** Cuántos clubes más entran de `i` para abajo, y cuántos puede dar: lo que no entra en una división pasa a la que sigue. */
const lugar = (c: Career, i: number): number => Math.max(0, topeEn(c.real!, i) - c.divs[i].length) + abajo(c, i).reduce((v, k) => v + lugar(c, k), 0), sobran = (c: Career, i: number): number => Math.max(0, c.divs[i].length - LEAST) + abajo(c, i).reduce((v, k) => v + sobran(c, k), 0);
/** De dónde sale el que asciende de más, y entre cuántos se puede elegir. Null si no hay una división abajo. */
export function under(c: Career, i = c.div): { name: string; ids: string[]; /** Cuántos pueden subir y bajar sin dejar ninguna división muy corta o muy larga. */ up: number; down: number } | null {
    const r = c.real; if (!r) return null; const kids = abajo(c, i); if (!kids.length) return null;
    return { name: kids.map((k) => r.tiers[k].name).join(', '), ids: kids.flatMap((k) => c.divs[k]), up: kids.reduce((v, k) => v + sobran(c, k), 0), down: kids.reduce((v, k) => v + lugar(c, k), 0) };
}
/** La gente de un club propio que entra a la liga, con su valoración. */
export const rosterOf = (sport: Sport, l: Player[], formation: string): Roster => ({ l, lv: Math.round(teamLevel(sport, l, formation)) });
/** Pone otra vez, al final del calendario, los playoffs y el play-out que tocan con el formato de hoy. */
function cierre(c: Career) {
    c.cup = { size: titleCut(c), pairs: [], results: [], out: null }; delete c.asc; c.cal = c.cal.filter((d, i) => i < c.day || (d.k !== 'copa' && d.k !== 'ascenso'));
    finales(c);
    if (lados(c)) c.cal.push({ k: 'ascenso', n: 0 });
}
const sinJugar = (c: Career) => !c.day && !c.results.length && !c.live;
/** Una copa que se crea, se cambia o se saca con el año empezado. La que ya tiene partidos no se toca: false. */
function copasDelAnio(c: Career, prev: Career): boolean {
    const left = c.cal.slice(c.day + 1).filter((d) => d.k === 'liga').length, forma = (q?: Common) => { const { nueva: _n, ...x } = q ?? {} as Common; void _n; return JSON.stringify(x); };
    for (const k of TURNOS) {
        const q = commonOf(c, c.div, k), was = c[k]; if (forma(q) === forma(commonOf(prev, prev.div, k))) continue;
        if (was && (was.ko.length || was.grp?.results.length)) return false;
        c.cal = c.cal.filter((d, i) => i < c.day || d.k !== k); if (k === 'local') c.local = null; else delete c[k];
        const ids = q ? idsIn(c, q) : []; if (!q || ids.length < 4 || !ids.includes(ME)) continue;
        // Hasta dos fechas de copa por cada una de liga que queda: con menos, empieza el año que viene.
        if (comunDays(openComun(ids, q), ids.length) > left * 2) c.news.push(`La ${q.name} arranca el año que viene: a este le quedan pocas fechas.`); else openLocal(c, k);
    }
    return true;
}
/** El cambio puesto en la temporada que se está jugando, sin tocar lo jugado: play-out, ascensos, playoffs, descuentos y copas que no empezaron. Null, si mueve el calendario. */
function sobreLaMarcha(prev: Career, e: Edit): Career | null {
    if (prev.live || !prev.cal.slice(prev.day).some((d) => d.k === 'liga')) return null;
    const c = copy(prev); delete c.real!.edit; const hoy = shapeOfTour(c), same = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
    const { cups, laps: l, ...fmt } = e.fmt, copas = !!cups && !COPAS.every((k) => same(cups[k], hoy[k]));
    aplicar(c, { ...e, fmt: { ...fmt, ...(copas ? { cups } : {}), ...(l !== undefined && l !== hoy.laps ? { laps: l } : {}) } });
    if (!same(c.divs, prev.divs) || !same(rounds(c), rounds(prev))) return null;
    // Con el Apertura en los playoffs, o si se cambia entre uno y dos torneos por año, el calendario es otro.
    if (aperturaDe(prev) !== aperturaDe(c) || (aperturaDe(c) && (prev.cup.pairs.length || prev.cup.ko?.length))) return null;
    if (copas && !copasDelAnio(c, prev)) return null;
    cierre(c); return c;
}
/** Qué pasa si el cambio se pone ahora: `libre`, no se jugó nada; `sigue`, la tabla queda como está; `empieza`, la liga arranca de cero; null, hay un partido a medias. */
export const siEsAhora = (c: Career, e: Edit): 'libre' | 'sigue' | 'empieza' | null => (sinJugar(c) ? 'libre' : c.live ? null : sobreLaMarcha(c, e) ? 'sigue' : 'empieza');
/** Le cambia el nombre a una división de la carrera. Vale enseguida, no toca lo jugado, y el historial pasa a nombrarla así. */
export function llamar(prev: Career, id: string, name: string): Career {
    const to = name.trim().slice(0, 40), i = prev.real?.tiers.findIndex((t) => t.id === id) ?? -1, was = prev.real?.tiers[i]?.name; if (!to || was === undefined || was === to || prev.real!.tiers.some((t, k) => k !== i && t.name === to)) return prev;
    const c: Career = JSON.parse(JSON.stringify(prev), (_, v) => (v === was ? to : v)); for (const e of pendientes(c.real!)) if (e.league === id) delete e.title; return c;
}
/** Cómo se llama en esta carrera un torneo que no es el propio. Es solo cómo se muestra: con el nombre del juego, vuelve a ser el de siempre. */
export function apodar(prev: Career, was: string, name: string): Career {
    const to = name.trim().slice(0, 40), c = copy(prev), l = { ...c.nombres }; if (!to || to === was) delete l[was]; else l[was] = to;
    if (Object.keys(l).length) c.nombres = l; else delete c.nombres; return c;
}
/** Deja sin efecto los cambios que esperan en una división. */
export function olvidar(prev: Career, league: string): Career {
    const c = copy(prev), r = c.real; if (!r) return prev;
    if (r.edit?.league === league) delete r.edit; if (r.otras) { delete r.otras[league]; if (!Object.keys(r.otras).length) delete r.otras; } return c;
}
/** Los cambios se aplican enseguida si todavía no se jugó nada; si no, el año que viene, o `ya` si se lo pide. Con null se olvidan los que esperan. Los de otra división de la pirámide van igual, sin el `ya`. */
export function editTour(prev: Career, e: Edit | null, ya = false): Career {
    if (!canEdit(prev)) return prev;
    const c = copy(prev), otra = !!e && e.league !== c.real!.tiers[c.div].id; if (otra && !c.real!.tiers.some((t) => t.id === e.league)) return prev;
    if (!otra) delete c.real!.edit;
    if (!e) return c;
    if (!sinJugar(c)) {
        if (otra) { c.real!.otras = { ...c.real!.otras, [e.league]: e }; return c; }
        if (!ya || c.live) { c.real!.edit = e; return c; }
        const o = sobreLaMarcha(prev, e); if (o) return o;
        // Empieza la liga otra vez. El que estaba lesionado o suspendido sigue así.
        const was = new Map(c.squad.map((p) => [p.id, { inj: p.inj, ban: p.ban }])); aplicar(c, e); otraVez(c);
        for (const p of c.squad) { const q = was.get(p.id); if (q) { p.inj = q.inj; if (q.ban) p.ban = q.ban; } }
        c.news.push('La liga volvió a empezar con los cambios que hiciste.'); return c;
    }
    aplicar(c, e);
    c.cal = rounds(c).map((_, n) => ({ k: 'liga' as const, n }));
    // La copa que comparten varias divisiones se arma otra vez: sus fechas iban entre las de la liga.
    if (TURNOS.some((k) => c[k]) || e.fmt.cups) openShared(c);
    if (c.champs) dateCup(c, 0);
    cierre(c); return c;
}
/** Deja la división `i` con `size` clubes: suben los mejores de abajo o bajan los peores, también el propio. `orders`: cómo terminó cada una; sin eso, por nivel, y el propio se queda. */
function resize(c: Career, i: number, size: number, orders?: string[][]) {
    const r = c.real!, hondo = (k: number): number => (r.tiers[k].up < 0 ? 0 : 1 + hondo(r.tiers[k].up)), de = new Map<string, [number, number]>((orders ?? []).flatMap((l, k) => l.map((id, j): [string, [number, number]] => [id, [hondo(k), j]]))), at = (id: string) => { const q = de.get(id); return q ? q[0] * 100 + q[1] : 9999; },
        // El que viene de más abajo es el primero que se vuelve; el que acaba de bajar de arriba, el último.
        intruso = (id: string) => Number(!!orders && (de.get(id)?.[0] ?? 99) > hondo(i)), best = (l: string[]) => l.slice().sort((a, b) => at(a) - at(b) || levelOf(c, b) - levelOf(c, a) || a.localeCompare(b));
    // Uno que recién bajó no vuelve a subir en el mismo año, salvo que no quede otro.
    const fell = (id: string) => Number(!!orders?.[i].includes(id)), goal = clamp(size, LEAST, topeEn(r, i)), kids = abajo(c, i), libre = (id: string) => !!orders || id !== ME;
    const go = (id: string, a: number, b: number) => { c.divs[a] = c.divs[a].filter((q) => q !== id); c.divs[b].push(id); };
    while (c.divs[i].length < goal) {
        const k = kids.filter((q) => sobran(c, q) > 0).sort((a, b) => c.divs[b].length - c.divs[a].length || a - b)[0]; if (k === undefined) break;
        if (c.divs[k].length <= LEAST) resize(c, k, c.divs[k].length + 1, orders);
        const id = best(c.divs[k].filter(libre)).sort((a, b) => fell(a) - fell(b))[0]; if (!id) break; if (kids.length > 1) r.home[id] = r.tiers[k].id; go(id, k, i);
    }
    while (c.divs[i].length > goal) {
        const id = best(c.divs[i].filter(libre)).sort((a, b) => intruso(a) - intruso(b)).at(-1), own = kids.find((q) => r.tiers[q].id === r.home[id ?? '']), k = own !== undefined && lugar(c, own) > 0 ? own : kids.filter((q) => lugar(c, q) > 0).sort((a, b) => c.divs[a].length - c.divs[b].length || a - b)[0]; if (!id || k === undefined) break;
        if (c.divs[k].length >= topeEn(r, k) && !abajo(c, k).length) break; go(id, i, k);
    }
}
/** Cambió la cantidad de clubes de una o más divisiones: se recalculan de arriba para abajo. Las de abajo conservan la suya, y la diferencia queda en la última. */
function encadenar(c: Career, sizes: Map<number, number>, orders?: string[][]) {
    const goal = c.divs.map((d, i) => sizes.get(i) ?? d.length), baja = (i: number, toca: boolean) => { const on = toca || sizes.has(i), kids = abajo(c, i); if (on && kids.length && c.divs[i].length) resize(c, i, goal[i], orders); for (const k of kids) baja(k, on); };
    c.real!.tiers.forEach((t, i) => { if (t.up < 0) baja(i, false); }); c.div = c.divs.findIndex((d) => d.includes(ME));
}
/** Arranca de nuevo la temporada que ya estaba abierta. En una liga amateur, los que se acercan al club también son otros. */
function otraVez(c: Career) { const rng = rngFromState(c.rng); openSeason(c, rng); if (c.am) abrir(c, false); c.rng = rng.state; }
/** Los cambios que esperan: el de la división propia y los de las otras. */
const pendientes = (r: Real): Edit[] => [...(r.edit ? [r.edit] : []), ...Object.keys(r.otras ?? {}).sort().map((k) => r.otras![k])];
function applyEdit(c: Career, orders?: string[][]) { const l = pendientes(c.real!); delete c.real!.edit; delete c.real!.otras; for (const { size: _s, ...e } of l) { void _s; aplicar(c, e); } encadenar(c, new Map(l.flatMap((e) => (e.size === undefined ? [] : [[c.real!.tiers.findIndex((t) => t.id === e.league), e.size] as [number, number]]))), orders); }
function aplicar(c: Career, e: Edit) {
    const r = c.real!, i = r.tiers.findIndex((t) => t.id === e.league); if (i < 0) return;
    // Si se elige con quién cruzar los playoffs, lo que decían las otras divisiones sobre esta ya no vale.
    if (e.fmt.cruce !== undefined && r.fmt) for (const f of Object.values(r.fmt)) if (f.cruce?.with === e.league) delete f.cruce;
    // Con otra cantidad de ruedas, los partidos de más y la segunda rueda corta no van.
    if (e.fmt.laps !== undefined && r.fmt?.[e.league] && e.fmt.laps !== laps(r, c.divs[i].length, e.league)) { delete r.fmt[e.league].mas; delete r.fmt[e.league].top; }
    const x = e.fmt.cruce, far = x && !r.tiers.some((t) => t.id === x.with) ? farIn(c.sport, x.with) ?? r.fmt?.[e.league]?.cruce?.far : undefined;
    if (e.nuevo && r.fmt?.[e.league]) { const { cups, menos } = r.fmt[e.league]; r.fmt[e.league] = { ...(cups ? { cups } : {}), ...(menos ? { menos } : {}) }; }
    r.fmt = { ...r.fmt, [e.league]: { ...r.fmt?.[e.league], ...e.fmt, ...(e.fmt.cups ? { cups: { ...r.fmt?.[e.league]?.cups, ...e.fmt.cups } } : {}), ...(x ? { cruce: { with: x.with, n: x.n, ...(far ? { far } : {}) } } : {}) } };
    if (e.fmt.menos && !Object.keys(e.fmt.menos).length) delete r.fmt[e.league].menos;
    if (x && r.fmt[x.with]?.cruce) delete r.fmt[x.with].cruce;
    if (e.fmt.cups) { const de = (q: Common) => `${q.by}:${turnoEn(q)}`, was = new Map((r.cups ?? []).map((q) => [de(q), !!q.nueva])), cups = commonCups(c.sport, r.tiers, r.fmt).map((q) => (was.get(de(q)) ?? true ? { ...q, nueva: true as const } : q)); if (cups.length) r.cups = cups; else delete r.cups; }
    if (e.title) r.tiers[i].name = e.title;
    // Si se tocan los ascensos o se cruzan los playoffs, no hay más lugares propios: va por la tabla.
    if (e.up !== undefined || e.down !== undefined || x) for (const t of r.tiers) if (t === r.tiers[i] || t.up === i || t.id === x?.with) delete t.propio;
    // Los que se eligen a mano suben y bajan directo, salvo los que se mandan a un play-out.
    const acceso = (t: Tier, n = 0) => { delete t.ac; delete t.po; if (n) t.ac = n; };
    if (e.up !== undefined) acceso(r.tiers[i], e.acUp);
    if (e.down !== undefined) for (const t of r.tiers) if (t.up === i) acceso(t, e.acDown);
    if (e.up !== undefined && r.tiers[i].up >= 0) r.tiers[i].swap = e.up;
    if (e.down !== undefined) { const kids = below(r.tiers, i); kids.forEach((k, j) => { r.tiers[k].swap = kids.length === 1 ? e.down! : Number(j < e.down!); }); }
    const out = new Set(e.out.filter((id) => id !== ME)); c.divs = c.divs.map((d) => (d.filter((id) => !out.has(id)).length >= 4 ? d.filter((id) => !out.has(id)) : d));
    // El que se suma desde otra división de la pirámide deja la suya. Si esa queda con muy pocos, no se juega más.
    for (const id of e.add) if (id !== ME && !c.divs[i].includes(id) && !(i !== c.div && c.divs[c.div].includes(id) && c.divs[c.div].length <= LEAST) && c.divs[i].length < topeEn(r, i) && findClub(c.sport, id)) { c.divs = c.divs.map((d) => d.filter((q) => q !== id)); c.divs[i].push(id); if (e.squads?.[id]) r.squads = { ...r.squads, [id]: e.squads[id] }; }
    if (e.size !== undefined) encadenar(c, new Map([[i, e.size]]));
    c.div = c.divs.findIndex((d) => d.includes(ME));
    c.divs.forEach((d, j) => { if (j !== c.div && d.length && d.length < LEAST) { for (const t of r.tiers) if (t.up === j) t.up = r.tiers[j].up; r.tiers[j].up = -1; c.divs[j] = []; } });
    // El que se fue vuelve a ser el de siempre.
    if (r.squads) for (const id of Object.keys(r.squads).sort()) if (!c.divs.some((d) => d.includes(id))) delete r.squads[id];
}
/* ---------- dónde juega cada uno el año que viene ---------- */
/** Si hay algo guardado que mueve clubes, además de lo que diga la tabla. */
export const mueveClubes = (c: Career): boolean => !!c.real && !c.real.noa && (!!c.real.destinos || !!c.real.plan || pendientes(c.real).some((e) => e.size !== undefined || e.add.length > 0 || e.out.length > 0));
/** Los clubes que se mandaron a una división a mano. */
function aDestino(c: Career, era: string[][], orders: string[][]) {
    const r = c.real!, q = r.destinos; delete r.destinos; if (!q) return;
    const o = acomodar({ tiers: r.tiers, era, divs: c.divs, orders, destinos: q }); c.divs = o.divs; r.home = { ...r.home, ...o.casa }; c.div = c.divs.findIndex((d) => d.includes(ME));
}
/** Cómo quedarían las divisiones si la temporada terminara hoy. Sale de las mismas cuentas que el cambio de año. */
export interface Rumbo { tiers: Tier[]; divs: string[][]; /** Cómo está hoy cada división, del primero al último. */ orders: string[][] }
export function rumbo(prev: Career): Rumbo | null {
    if (!prev.real || prev.real.noa || isNoa(prev.real) || prev.div < 0) return null;
    const c: Career = { ...prev, real: structuredClone(prev.real), divs: prev.divs.map((d) => d.slice()) }, r = c.real!, { orders, mixed } = endOrders(prev, others(prev, !!prev.closed, (t) => t.group === 'tuya'));
    c.divs = reshuffle(r, c.divs, orders, ME, (id) => levelOf(prev, id), mixed, prev.closed ? pasan(prev, orders) : []); formatoAlDia(c.sport, r);
    applyPlan(c); if (pendientes(r).length) applyEdit(c, orders); aDestino(c, prev.divs, orders);
    return { tiers: r.tiers, divs: c.divs, orders };
}
/** A qué división va un club, y si baja (1 o más), sube o se queda. Null, si deja el torneo. */
export function vaA(q: Rumbo, i: number, id: string): { to: number; baja: number } | null { const to = q.divs.findIndex((d) => d.includes(id)); return to < 0 ? null : { to, baja: to === i ? 0 : hondura(q.tiers, to) - hondura(q.tiers, i) }; }
/** Lo que marca la tabla de la división `i` con los cambios que esperan. `base` es lo que diría sin ellos. */
export function zonaCon(q: Rumbo, i: number, id: string, base: Zone | null, elegido = false): Zone | null {
    const v = vaA(q, i, id); if (!v) return { kind: 'baja', label: 'Deja el torneo' };
    if (v.baja > 0) return { kind: 'baja', label: `Descenso a ${q.tiers[v.to].name}` };
    if (v.baja < 0) return base?.kind === 'playoff' && !elegido ? base : { kind: 'ascenso', label: `Ascenso a ${q.tiers[v.to].name}` };
    return base?.kind === 'ascenso' || (base?.kind === 'baja' && (elegido || base.label === 'Descenso')) ? null : base;
}
/** ¿Se puede elegir a qué división va cada club? También con la temporada terminada, antes de empezar la otra. */
export const canDestino = (c: Career) => !!c.real && !c.real.noa && !isNoa(c.real) && c.div >= 0 && !c.dt?.fuera && escalera(c).length > 1;
/** Manda un club a una división el año que viene, termine donde termine. Con null, vuelve a decidir la tabla. Sin club, se olvidan todos. */
export function destinar(prev: Career, id: string | null, tier: string | null = null): Career {
    if (!canDestino(prev) || (id && !prev.divs.some((d) => d.includes(id))) || (tier && !hasTier(prev, tier))) return prev;
    const c = copy(prev), q = { ...c.real!.destinos }; if (id) { if (tier) q[id] = tier; else delete q[id]; }
    if (id && Object.keys(q).length) c.real!.destinos = q; else delete c.real!.destinos;
    if (c.closed) { delete c.closed.pasa; if (mueveClubes(c)) conPasa(c, c.closed.move); } return c;
}
/** Con la temporada cerrada: si los cambios llevan al club a otro lado que lo que decía la tabla, queda anotado. */
function conPasa(c: Career, move: number) { const T = c.real!.tiers, next = nextSeason({ ...c, ...(c.dt ? { dt: { ...c.dt, fuera: undefined } } : {}) }), to = Math.sign(hondura(next.real!.tiers, next.div) - hondura(T, c.div)); if (to !== move) c.closed!.pasa = to; }
/** Las divisiones de la carrera, de la más alta a la última, sin las ramas. */
export function cadena(c: Career): number[] { const l = escalera(c), out: number[] = []; let at = l.find((q) => c.real!.tiers[q.i].up < 0)?.i; while (at !== undefined) { out.push(at); at = abajo(c, at)[0]; } return out; }
/** Usa un formato hecho en toda la liga, o solo en la división `solo`. `clubes`: también toma cuántos juegan en cada una. */
export function usarFormato(prev: Career, pisos: Piso[], q: { solo?: number; clubes: boolean }): Career {
    if (!canEdit(prev) || !pisos.length) return prev;
    const l = cadena(prev), r = prev.real!, hoy = l.map((i) => prev.divs[i].length), size = q.clubes && q.solo === undefined ? medidas(hoy, pisos) : hoy, una = (i: number) => below(r.tiers, i).filter((k) => prev.divs[k].length).length === 1, mapa = new Map(pisos.map((p, k) => [p.id, r.tiers[l[k]]?.id]));
    const copas = (p: Piso): Fmt['cups'] => { const d = leagueById(prev.sport, p.id); if (!d?.own) return undefined; const m = (id: string) => (mapa.has(id) ? mapa.get(id) : id), o = Object.fromEntries(COPAS.flatMap((k) => { const x = d[k]; if (!x) return []; const por = Object.entries(x.por ?? {}).flatMap(([id, v]): [string, number][] => { const to = m(id); return to ? [[to, v]] : []; }); return [[k, { ...x, with: x.with.flatMap((id) => m(id) ?? []), ...(x.por ? { por: Object.fromEntries(por) } : {}) }]]; })); return Object.keys(o).length ? o : undefined; };
    let c = prev;
    l.forEach((i, k) => {
        if (q.solo !== undefined ? i !== q.solo : k >= pisos.length) return;
        const piso = pisos[Math.min(k, pisos.length - 1)], up = r.tiers[i].up, toda = q.solo === undefined, abajoK = l[k + 1];
        c = editTour(c, edicion({ sport: prev.sport, league: r.tiers[i].id, ids: prev.divs[i], size: size[k], antes: c.divs[i].length, piso, ...(toda && k && una(up) ? { arriba: size[k - 1] } : {}), ...(toda && abajoK !== undefined && pisos[k + 1] && una(i) ? { abajo: { n: size[k + 1], piso: pisos[k + 1] } } : {}), ...(toda ? { cups: copas(piso) } : {}) }));
    });
    return c;
}
/** ¿Se pueden pasar clubes de una división a otra? Solo antes de la primera fecha. */
export const canMove = (c: Career) => canEdit(c) && !c.day && !c.results.length && !c.live && c.real!.tiers.filter((_, i) => c.divs[i].length).length > 1;
/** Reparte los clubes de la pirámide de otra manera. El propio se queda en su división. */
export function moveClubs(prev: Career, divs: string[][]): Career {
    const all = (d: string[][]) => d.flat().sort().join();
    if (!canMove(prev) || divs.length !== prev.divs.length || all(divs) !== all(prev.divs) || !divs[prev.div].includes(ME) || divs.some((d, i) => (prev.divs[i].length ? d.length < LEAST || d.length > topeEn(prev.real!, i) : d.length))) return prev;
    const c = copy(prev); c.divs = divs.map((d) => d.slice()); otraVez(c);
    return c;
}
/* ---------- divisiones armadas a mano ---------- */
/** ¿Esa división está en la pirámide de la carrera? La que se sacó queda vacía: el historial la sigue nombrando. */
export const hasTier = (c: Career, id: string) => { const i = c.real?.tiers.findIndex((t) => t.id === id) ?? -1; return i >= 0 && c.divs[i].length > 0; };
/** Suma una división o la saca. Vale enseguida si todavía no se jugó nada; si no, el año que viene. */
export function planDivision(prev: Career, d: OwnDivision, out = false): Career {
    if (!canEdit(prev) || (out && prev.real!.tiers[prev.div].id === d.id)) return prev;
    const c = copy(prev), p = c.real!.plan ?? { add: [], out: [] }, rest = { add: p.add.filter((q) => q.id !== d.id), out: p.out.filter((q) => q !== d.id) }, there = hasTier(c, d.id);
    // Sumar una que ya está, o sacar una que no entró, es arrepentirse.
    c.real!.plan = { add: !out && !there ? [...rest.add, d] : rest.add, out: out && there ? [...rest.out, d.id] : rest.out };
    if (!c.real!.plan.add.length && !c.real!.plan.out.length) { delete c.real!.plan; return c; }
    if (c.day || c.results.length || c.live) return c;
    applyPlan(c); otraVez(c);
    return c;
}
function applyPlan(c: Career) {
    const r = c.real!, p = r.plan; if (!p) return;
    delete r.plan;
    for (const id of p.out) {
        const i = r.tiers.findIndex((t) => t.id === id); if (i < 0 || i === c.div) continue;
        const up = r.tiers[i].up; for (const t of r.tiers) if (t.up === i) t.up = up;
        r.tiers[i].up = -1; c.divs[i] = [];
    }
    for (const d of p.add) {
        const up = r.tiers.findIndex((t) => t.id === d.up); if (up < 0 || !c.divs[up].length || hasTier(c, d.id)) continue;
        const was = r.tiers.findIndex((t) => t.id === d.id), i = was < 0 ? r.tiers.length : was, kid = r.tiers.find((t) => t.id === d.down && t.up === up), taken = (id: string) => c.divs.some((q) => q.includes(id) && (id === ME || q.length <= LEAST));
        const ids = d.clubs.filter((id) => findClub(c.sport, id) && !taken(id)); if (ids.length < LEAST) continue;
        c.divs = c.divs.map((q) => q.filter((id) => !ids.includes(id))); c.divs[i] = ids;
        r.tiers[i] = { id: d.id, name: d.name, up, swap: d.swap, ...(d.ac ? { ac: d.ac } : {}), rank: Math.max(1, r.tiers[up].rank - 0.5) };
        const f = fmtOf(c.sport, d.id, r.tiers.map((t) => t.id)); if (f) r.fmt = { ...r.fmt, [d.id]: f };
        if (kid) { kid.up = i; kid.rank = Math.max(0.5, Math.min(kid.rank, r.tiers[i].rank - 0.5)); }
    }
}
/** Reparte los partidos de la copa entre las fechas de liga que quedan desde `from`. Si ganarla da otra copa, termina a mitad de camino. */
function dateCup(c: Career, from: number) {
    const q = c.champs!, left = c.cal.flatMap((d, i) => (i >= from && d.k === 'liga' ? [i] : [])), half = q.then || (q.name && allowed(cupAfter(c.sport, c.gender, q.name), c.real?.on)) ? 0.55 : 1;
    const spread = q.grp ? q.rivals.map((_, i) => (i + 1) / q.rivals.length) : q.name === FINAL ? [0.2] : [0.3, 0.6, 1].slice(-q.rivals.length);
    // El Mundial de Clubes se juega entero antes de que arranque la liga: no se cruza con ningún otro torneo.
    if (!q.name) { c.cal.splice(from, 0, ...q.rivals.map((_, n) => ({ k: 'campeones' as const, n }))); return; }
    const at = spread.map((f) => (left.length ? left[Math.max(0, Math.round(left.length * f * half) - 1)] + 1 : from));
    for (let n = at.length - 1; n >= 0; n--) c.cal.splice(at[n], 0, { k: 'campeones', n });
}
function openTitle(c: Career) {
    const ids = seedsOf(c, true), n = ids.length, m = mixOf(c); if (m) c.cup.seeds = ids;
    c.cup.byes = n === 6 ? ids.slice(0, 2) : undefined; if (n !== 6) delete c.cup.byes;
    // Cuarto contra quinto y tercero contra sexto: el ganador del primero va contra el primero.
    c.cup.pairs = n === 6 ? [[ids[3], ids[4]], [ids[2], ids[5]]] : seeded(ids);
    if (m) c.news.push(ids.includes(ME) ? `Clasificaste a los playoffs con ${mixName(c)}. Lo que viene: ${(c.cup.byes?.includes(ME) ? 'Semifinal' : cupRound(c)).toLowerCase()}.` : `No entraste a los playoffs con ${mixName(c)}.`);
    else if (desdeDe(c)) c.news.push(standings(c)[0].id === ME ? 'Saliste campeón y ascendiste. El otro lugar lo pelean los que siguen.' : ids.includes(ME) ? `Entraste a los playoffs por el ascenso. Lo que viene: ${cupRound(c).toLowerCase()}.` : 'No entraste a los playoffs por el ascenso.');
    else c.news.push(c.cup.byes?.includes(ME) ? 'Terminaste entre los dos primeros: vas directo a la semifinal.' : ids.includes(ME) ? `Terminaste entre los ${HOW_MANY[n]} primeros. Lo que viene: ${cupRound(c).toLowerCase()}.` : `No entraste entre los ${HOW_MANY[n]} que pelean el título.`);
}
/** Con Apertura y Clausura, cuántas fechas tiene el Apertura. Cero, si la liga se juega de corrido. */
export const aperturaDe = (c: Career): number => (c.real && c.div >= 0 && conDos(c.real, c.divs, c.div) ? mitad(rounds(c).length) : 0);
/** Qué torneo se juega ahora, donde hay dos por año. */
export const torneoHoy = (c: Career): 'Apertura' | 'Clausura' | null => (aperturaDe(c) ? (c.ape ? 'Clausura' : 'Apertura') : null);
/** La tabla del torneo que se juega: la del Apertura o la del Clausura, que arranca de cero. Si la liga es una sola, la de siempre. */
export function torneoRows(c: Career, /** Cuál de los dos. Sin el dato, el de ahora. */ cual = torneoHoy(c)): Row[] {
    const ap = aperturaDe(c); if (!ap) return standings(c);
    const n = rounds(c).slice(0, ap).reduce((v, d) => v + d.length, 0), rows = table(c.sport, leagueOf(c), cual === 'Clausura' ? c.results.slice(n) : c.results.slice(0, n), false, bonusDe(c) === 'tres'), q = conferences(c);
    return q ? sortConf(rows, q) : rows;
}
/** Los partidos de la liga propia, con sus playoffs adentro: para las estadísticas es un solo torneo. Donde hay Apertura y Clausura, los de uno, los del otro o los del año. */
export function partidosLiga(c: Career, fase: 'Anual' | 'Apertura' | 'Clausura' = 'Anual'): Result[] {
    const ap = aperturaDe(c), n = ap ? rounds(c).slice(0, ap).reduce((v, d) => v + d.length, 0) : 0, mia = new Set(leagueOf(c)), suya = (r: Result) => mia.has(r.h) || mia.has(r.a);
    // En Mi Club la copa es otra cosa. En el Modo carrera son los playoffs de la liga, y con dos torneos, los del que se juega.
    const ko = (c.real ? c.cup.ko?.flat() ?? c.cup.results : []).filter(suya), sube = (c.asc && !porMundial(c) ? c.asc.ko.flat() : []).filter(suya), ape = c.ape?.ko.flat() ?? [];
    if (!ap || fase === 'Anual') return [...c.results, ...ape, ...ko, ...sube];
    return fase === 'Apertura' ? [...c.results.slice(0, n), ...(c.ape ? ape : ko)] : [...c.results.slice(n), ...(c.ape ? ko : []), ...sube];
}
/** Qué torneo se muestra de entrada: hasta la primera fecha del Clausura, cómo terminó el Apertura. */
export const torneoVer = (c: Career) => (torneoHoy(c) === 'Clausura' && torneoRows(c).every((r) => !r.pj) ? 'Apertura' : torneoHoy(c));
/** Cómo se gana el punto bonus ofensivo en la liga propia. */
export const bonusDe = (c: Career): 'cuatro' | 'tres' => (c.real?.noa ? 'tres' : (c.real && c.div >= 0 && c.real.fmt?.[c.real.tiers[c.div].id]?.bonus) || 'cuatro');
/** Si ganó alguno de los títulos del año. */
const campeon = (c: Career) => c.cup.out === 'Campeón' || c.ape?.out === 'Campeón';
/** Cuántos suben y cuántos bajan de la división en la que está. */
export const moves = (c: Career): { up: number; down: number } => (c.real ? { up: climbs(c.real.tiers, c.divs, c.div), down: drops(c.real.tiers, c.divs, c.div) } : isReg(c, c.div) ? { up: 0, down: c.div === c.dev! - 1 ? 2 : isReg(c, c.div + 1) ? 1 : 0 } : { up: c.div > 0 ? 2 : 0, down: c.div < 0 ? Number(!!c.mun) : c.div < c.divs.length - 1 ? 2 : 0 });
/** El orden con el que se reparten las copas del año que viene: el campeón, el otro finalista y después la tabla. Sin playoffs, o hasta que se juega la final, es la tabla. */
export function finalOrder(c: Career): string[] {
    if (aperturaDe(c)) { const l = standings(c).map((r) => r.id), end = c.cup.ko?.at(-1), won = [end?.length === 1 ? winnerOf(end[0]) : null, c.ape?.champion]; return [...l.filter((id) => won.includes(id)), ...l.filter((id) => !won.includes(id))]; }
    return porSubir(standings(c).map((r) => r.id), hasPlayoffs(c) ? c.cup.ko : undefined, desdeDe(c) ? 'espera' : undefined);
}
/** Si esa temporada salió campeón: con playoffs, el que ganó la final. */
function wonLeague(c: Career, h: Pick<Season, 'div' | 'pos' | 'cup' | 'asc'>) { return c.real && (c.real.tiers[h.div]?.up < 0 || !c.real.noa) && h.cup !== 'No jugó' ? h.cup === 'Campeón' : h.asc !== undefined ? h.asc === 'Campeón' : h.pos === 1; }
/** Cómo terminó cada división, para los ascensos: donde se sube por los playoffs, primero el campeón. Y las que los cruzaron entre ellas. */
function endOrders(c: Career, rest: Around[]): { orders: string[][]; mixed: Mixed[] } {
    const r = c.real!, at = (i: number) => rest.find((t) => t.group === 'tuya' && t.tier === i), rows = (i: number) => (i === c.div ? standings(c) : at(i)?.rows ?? []).map((q) => q.id), ko = (i: number) => (i === c.div ? c.cup.ko : at(i)?.ko), M = mixes(r, c.divs);
    const orders = c.divs.map((_, i) => (r.tiers[i].up >= 0 && playoffs(r, c.divs, i) ? porSubir(rows(i), ko(i), M[i] ? undefined : comoSube(r, c.divs, i)) : rows(i)));
    const mixed = M.flatMap((m, i): Mixed[] => { if (!m || m.at <= i || r.tiers[i].up < 0 || r.tiers[i].up !== r.tiers[m.at].up) return []; const seeds = i === c.div || m.at === c.div ? c.cup.seeds ?? [] : at(i)?.seeds ?? []; return seeds.length ? [{ of: [i, m.at], order: byRun(seeds, ko(i)) }] : []; });
    return { orders, mixed };
}
/** Los partidos de acceso de la pirámide propia. En el NOA no hay. */
const accesosDe = (c: Pick<Career, 'real' | 'divs'>) => (c.real && !c.real.noa ? accesos(c.real.tiers, c.divs) : []);
/** Cuántos de una división juegan un partido de acceso este año: por subir y por no bajar. Null, si ninguno. */
export function lados(c: Pick<Career, 'real' | 'divs' | 'div'>, i = c.div): Lados | null { const l = accesosDe(c), sube = l.find((q) => q.kid === i)?.n ?? 0, baja = l.find((q) => q.up === i)?.n ?? 0; return sube || baja ? { sube, baja } : null; }
/** Terminaron las ligas: los que quedaron entre las dos divisiones juegan por el lugar. */
function openPlayout(c: Career) {
    const { orders } = endOrders(c, others(c, true, (t) => t.group === 'tuya')), l = accesosDe(c).filter((q) => q.kid === c.div || q.up === c.div).flatMap((q) => cruces(q, orders).map((p) => ({ p, abajo: q.abajo }))); if (!l.length) return;
    const pairs = l.map(({ p, abajo }): [string, string] => (abajo ? [p.abajo, p.arriba] : [p.arriba, p.abajo])), mio = l.find(({ p }) => p.arriba === ME || p.abajo === ME)?.p;
    c.asc = { pairs, byes: [], ko: [], out: mio ? null : 'No jugó' }; if (!mio) return;
    const vs = clubOf(c, mio.arriba === ME ? mio.abajo : mio.arriba).name;
    c.news.push(mio.arriba === ME ? `Te jugás la categoría en un play-out contra ${vs}.` : `Jugás el play-out por el ascenso contra ${vs}.`);
}
/** Los que ganaron el lugar en un partido de acceso, y a quién se lo sacaron. Si lo jugaron otros, sale de la semilla del año. */
function pasan(c: Career, orders: string[][]): { arriba: string; abajo: string }[] {
    const seed = `playout:${c.open?.seed ?? yearSeed(c)}`;
    return accesosDe(c).flatMap((q) => cruces(q, orders).filter((p, j) => {
        const was = c.asc?.ko[0]?.find((r) => [r.h, r.a].includes(p.arriba) && [r.h, r.a].includes(p.abajo)), [h, a] = q.abajo ? [p.abajo, p.arriba] : [p.arriba, p.abajo], t = c.real!.tiers[q.kid];
        return winnerOf(was ?? quick(c.sport, h, a, levelOf(c, h), levelOf(c, a), createRng(hashSeed(t.po ? seed : `${seed}:${t.id}:${j}`)), true)) === p.abajo;
    }));
}
/** Los que hoy bajarían de la división propia, si una liga de abajo tiene lugares propios en ella. Null si va por la tabla. */
export function bajanHoy(c: Career): string[] | null { const q = c.real && !c.real.noa ? propiosDe(c.real, c.divs, c.div) : null; if (!q) return null; const b = bajanDe(standings(c).map((x) => x.id), q.ids, q.n, q.m); return [...b.propios, ...b.otros]; }
/** ¿Asciende? Donde se sube por los playoffs, según cómo terminaron. */
function goesUp(c: Career): boolean {
    const r = c.real!, up = r.tiers[c.div].up, { orders, mixed } = endOrders(c, others(c, true, (t) => t.group === 'tuya'));
    return below(r.tiers, up).length > 1 ? rise(r, c.divs, orders, up, ME, (id) => levelOf(c, id), mixed).some((q) => q.id === ME) : orders[c.div].indexOf(ME) < climbs(r.tiers, c.divs, c.div) - (lados(c)?.sube ?? 0);
}
/** En qué puesto de la división está el plantel propio, por nivel. */
const strength = (c: Career) => { const me = levelOf(c, ME); return 1 + leagueOf(c).filter((id) => id !== ME && levelOf(c, id) > me).length; };
const shuffle = <T,>(l: T[], rng: Rng): T[] => { const o = l.slice(); for (let i = o.length - 1; i > 0; i--) { const j = rng.int(0, i); [o[i], o[j]] = [o[j], o[i]]; } return o; };
const pair = (l: string[]) => { const o: [string, string][] = []; for (let i = 0; i < l.length; i += 2) o.push([l[i], l[i + 1]]); return o; };
export const copy = (c: Career): Career => JSON.parse(JSON.stringify(c));

/* ---------- calendario ---------- */
/** Las fechas de un torneo del NOA. */
function noaRounds(i: number, ids: string[], results: Result[]) { const f = FORMAT[i], l = fixture(ids, f.laps > 1); return f.top ? splitRounds('rugby', ids, results, f.top, true) : f.laps > 2 ? [...l, ...l] : l; }
/** El calendario con conferencias sale de una cuenta larga y se pide muchas veces: quedan los últimos. */
const CONFS = new Map<string, [string, string][][]>();
export function confRounds(q: Conf, n: number): [string, string][][] {
    const key = `${n}:${q.cross}:${q.of.map((z) => z.join()).join('|')}`;
    let days = CONFS.get(key); if (!days) { if (CONFS.size > 7) CONFS.clear(); CONFS.set(key, (days = zoneRounds(q.of, n, q.cross, evened(q.of, n, q.cross)))); }
    return days;
}
export function rounds(c: Career): [string, string][][] {
    if (c.real?.noa) return noaRounds(c.div, leagueOf(c), c.results);
    if (!c.real) return fixture(leagueOf(c), true);
    const q = confOf(c.real, leagueOf(c), c.div); if (q) return confRounds(q, laps(c.real, leagueOf(c).length, c.real.tiers[c.div].id));
    const id = c.real.tiers[c.div].id; return fechas(c.sport, leagueOf(c), laps(c.real, leagueOf(c).length, id), c.real.fmt?.[id], c.results);
}
/** Cuántos siguen después de la primera rueda, donde no siguen todos. */
export const siguenEn = (c: Career): number => (!c.real ? 0 : c.real.noa ? FORMAT[c.div].top ?? 0 : conferences(c) ? 0 : siguen(c.real.fmt?.[c.real.tiers[c.div].id], leagueOf(c).length, laps(c.real, leagueOf(c).length, c.real.tiers[c.div].id)));
/** Las fechas de otra liga según su formato: con conferencias o todos contra todos. `n`: las ruedas, si no son las de siempre. */
const played = (ids: string[], conf: Conf | null, n: number | undefined, usual: () => [string, string][][]): Pick<Tour, 'rounds' | 'conf'> => (conf && conf.of.length > 1 ? { rounds: confRounds(conf, n ?? 2), conf: { names: conf.names, of: conf.of, ...(conf.mode ? { mode: conf.mode } : {}) } } : { rounds: usual() });
type Usual = (ids: string[], q?: { laps?: 1 | 2; mas?: number; top?: number }) => [string, string][][];
/** Los que siguen en otra rueda, si no siguen todos. */
const segunda = (q: Fmt | undefined, n: number, l: number): Pick<Tour, 'top'> => { const top = siguen(q, n, l); return top ? { top } : {}; };
/** Las otras ligas del año: las divisiones de la pirámide propia y, en el Modo carrera, las más altas de cada zona. */
function tours(c: Career): Tour[] {
    const r = c.real, all: Usual = (ids, q) => fechas(c.sport, ids, q?.laps ?? (r ? laps(r, ids.length) : 2), q);
    const M = r ? mixes(r, c.divs) : [], conf = (ids: string[], i: number) => (r && !r.noa ? confOf(r, ids, i) : null);
    const own = c.divs.flatMap((ids, i): Tour[] => (isReg(c, i) ? groupTours(c, i, all) : i === c.div || !ids.length ? [] : r?.noa ? [noaTour(c, i, ids)] : [{
        id: r ? r.tiers[i].id : `division-${i}`, name: divisionName(i, c), zone: r?.zone ?? '', group: 'tuya', tier: i, ids, ...played(ids, conf(ids, i), conf(ids, i) ? laps(r!, ids.length, r!.tiers[i].id) : undefined, () => all(ids, r?.fmt?.[r.tiers[i].id])), ...(r && !conf(ids, i) ? segunda(r.fmt?.[r.tiers[i].id], ids.length, laps(r, ids.length, r.tiers[i].id)) : {}), cut: r ? playoffs(r, c.divs, i) : 0, ...(r?.fmt?.[r.tiers[i].id]?.menos ? { menos: r.fmt[r.tiers[i].id].menos } : {}), ...(r?.fmt?.[r.tiers[i].id]?.bonus === 'tres' ? { gap: true } : {}), ...(r && !M[i] && r.tiers[i].up >= 0 && comoSube(r, c.divs, i) ? { sube: comoSube(r, c.divs, i) } : {}), ...(M[i] ? { mix: M[i]!.id } : r?.fmt?.[r.tiers[i].id]?.ko ? { form: r.fmt[r.tiers[i].id].ko! } : {}),
        up: r ? climbs(r.tiers, c.divs, i) : i ? 2 : 0, down: r ? drops(r.tiers, c.divs, i) : i < c.divs.length - 1 ? 2 : 0, ...(lados(c, i) ? { po: lados(c, i)! } : {}), ...(r && conDos(r, c.divs, i) ? { dos: true } : {}), ...(r && !r.noa && propiosDe(r, c.divs, i) ? { propios: propiosDe(r, c.divs, i)! } : {}), to: r ? r.tiers[r.tiers[i].up]?.name : i ? divisionName(i - 1) : `la ${divisionName(-1, c)}`, ...(c.mun && !i ? { zones: zonasPrimera(ids.length, c.divs.length > 1 ? 2 : 0) } : {}),
    }]));
    if (!r) {
        const at = { ...c, adj: c.open?.adj ?? c.adj, conti: undefined };
        const cups = c.divs.flatMap((ids, i): Tour[] => (i === c.div || isReg(c, i) ? [] : [{ id: `copa-${i}`, name: localName(c, i), zone: '', group: 'copa', tier: i, ids: ids.slice().sort((a, b) => levelOf(at, b) - levelOf(at, a) || a.localeCompare(b)), rounds: [], knockout: true, cut: 0, up: 0, down: 0 }]));
        return [...(c.div < 0 || !c.cont.length ? [] : [continental(c, all)]), ...own, ...cups, ...worldTours(c, all)];
    }
    // Las copas compartidas de las otras divisiones también se juegan.
    const shared = (r.cups ?? []).flatMap((q, i): Tour[] => { const div = r.tiers.findIndex((t) => t.id === q.in[0]), now = { ...c, adj: c.open?.adj ?? c.adj }, ids = q === commonOf(c, c.div, turnoEn(q)) && c[turnoEn(q)] ? [] : idsIn(now, q); return ids.length < 4 ? [] : [{ id: `copa-${i}`, name: q.name, zone: '', group: 'copa', tier: div, ids: ids.sort((a, b) => levelOf(now, b) - levelOf(now, a) || a.localeCompare(b)), rounds: [], knockout: true, cut: 0, up: 0, down: 0, ...(q.groups ? { cup: { groups: q.groups, pass: q.pass, laps: q.laps } } : {}) }]; });
    // Las de afuera con las que se cruzan los playoffs, como estaban al empezar la carrera.
    const far = M.flatMap((m, i): Tour[] => (m?.far ? [{ id: m.id, name: m.far.name, zone: m.far.zone, group: c.sport === 'hockey' || areaOf(m.far.zone) === 'ar' ? 'pais' : 'mundo', tier: -1, ids: m.far.clubs, ...played(m.far.clubs, m.far.conf ? fitConf(m.far.conf, m.far.clubs) : null, m.far.laps, () => all(m.far!.clubs, m.far)), cut: m.n * 2, up: 0, down: relegated(c.sport, m.id, m.far.clubs.length), mix: r.tiers[i].id }] : []));
    return [...own, ...shared, ...far, ...abroadTours(c, all, r.tiers.map((t) => t.id), far.map((t) => t.id))];
}
const noaTour = (c: Career, i: number, ids: string[]): Tour => ({ id: c.real!.tiers[i].id, name: divisionName(i, c), zone: c.real!.zone, group: 'tuya', tier: i, ids, rounds: noaRounds(i, ids, []), cut: FORMAT[i].cut, up: 0, down: 0, gap: true, zones: noaZones(c.real!.noa!, i, ids.length, cuposOf(c), c.real!.path), ...(FORMAT[i].top ? { top: FORMAT[i].top } : {}) });
/** Los grupos de una categoría regional, menos el propio. */
const groupTours = (c: Career, i: number, all: (ids: string[]) => [string, string][][]): Tour[] => groupsOf(c.divs[i]).flatMap((ids, g): Tour[] => (i === c.div && g === myGroup(c) ? [] : [{ id: `division-${i}-${g}`, name: `${divisionName(i, c)} · ${groupName(g)}`, sub: divisionName(i, c), zone: '', group: 'tuya', tier: i, ids, rounds: all(ids), cut: i === c.reg ? 0 : LOW_CUT, up: 0, down: 0, zones: groupZones(c, i, ids.length) }]));
/** Lo que se juega en cada puesto de un grupo regional. */
export const groupZones = (c: Pick<Career, 'reg' | 'dev'>, i: number, n: number): (Zone | null)[] => Array.from({ length: n }, (_, p) => (i === c.reg ? (p === 0 ? { kind: 'playoff', label: 'Playoff por el ascenso' } : p === 1 ? { kind: 'playoff2', label: 'Al playoff, los seis mejores segundos' } : p === n - 1 ? { kind: 'baja', label: 'Descenso' } : null) : p < LOW_CUT ? { kind: 'playoff', label: 'Playoff por el ascenso' } : p >= n - (c.dev === i + 1 ? 2 : 0) ? { kind: 'baja', label: 'Descenso' } : null));
/** Quién juega el playoff por el ascenso de la categoría propia, del que mejor terminó al que peor. `rest`: los otros grupos. */
function ascIds(c: Career, rest: () => Around[]): string[] {
    const own = standings(c); if (c.div !== c.reg) return own.slice(0, LOW_CUT).map((r) => r.id);
    const l = rest(); return qualifiers(GRUPOS.map((_, g) => (g === myGroup(c) ? own : l.find((t) => t.id === `division-${c.div}-${g}`)!.rows)));
}
const ownTier = (c: Career) => (t: Tour) => t.group === 'tuya' && t.tier === c.div;
/** El playoff de la primera categoría regional en un año en el que el club no la juega: se define con la temporada terminada. */
function farAscenso(c: Career, l: Around[], seed: number, level: (id: string) => number): Around[] {
    const i = c.reg, t = i === undefined || i === c.div ? [] : l.filter((q) => q.group === 'tuya' && q.tier === i); if (t.length < GRUPOS.length || !t.every((q) => q.champion)) return [];
    return [playTour(c.sport, { id: 'ascenso', name: `${divisionName(i!, c)} · Playoff por el ascenso`, sub: divisionName(i!, c), zone: '', group: 'tuya', tier: i!, ids: qualifiers(t.map((q) => q.rows)), rounds: [], knockout: true, cut: 0, up: 0, down: 0 }, seed, level, 1)];
}
/** Terminaron los grupos: se arma el playoff por el ascenso. */
function openAscenso(c: Career) {
    if (porMundial(c)) {
        const first = standings(c)[0].id;
        // Si no salió campeón, esas fechas no son suyas: la copa la juegan los demás.
        if (first !== ME) { c.cal = c.cal.filter((q, i) => i <= c.day || q.k !== 'ascenso'); c.news.push(`${clubOf(c, first).name} es el campeón y va por el ascenso a la ${LIGA_MUNDIAL}.`); return; }
        const van = campeonesDeRegion(c, others(c, true, PRIMERAS), (id) => levelOf(c, id), ME); if (!van.length) return;
        c.asc = { ...openKo(van), ko: [], out: null }; c.news.push(c.asc.byes.includes(ME) ? `Ganaste la Primera y vas por el ascenso a la ${LIGA_MUNDIAL}. Pasás directo a la ronda siguiente.` : `Ganaste la Primera y vas por el ascenso a la ${LIGA_MUNDIAL}. Lo que viene: ${ascRound(c).toLowerCase()}.`); return;
    }
    const ids = ascIds(c, () => others(c, true, ownTier(c))), inn = ids.includes(ME); c.asc = { ...openKo(ids), ko: [], out: inn ? null : 'No jugó' };
    c.news.push(inn ? `Entraste al playoff por el ascenso. Lo que viene: ${ascRound(c).toLowerCase()}.` : 'No entraste al playoff por el ascenso.');
}
/** Los que pasan directo también cuentan: con siete campeones, la primera ronda son los cuartos. */
export const ascRound = (c: Career) => { const n = (c.asc?.pairs.length || 1) * 2 + (c.asc?.byes.length ?? 0); let size = 2; while (size < n) size *= 2; return roundName(size); };
/** Cómo se llama la primera ronda de la copa de los campeones de región. */
export const firstSube = (c: Career) => (ascCut(c, 0) > 4 ? 'Cuartos de final' : 'Semifinal');
/** Terminó una ronda del playoff por el ascenso. */
function afterAscenso(c: Career, day: Result[], played: Played | null) {
    const l = c.asc; if (!l?.pairs.length) return;
    const name = ascRound(c), top = c.div === c.reg, next = stepKo(l, day), mine = played && winnerOf(played.result) === ME; l.ko.push(day); l.pairs = next.pairs; l.byes = next.byes;
    if (porMundial(c)) {
        if (played && !mine) { l.out = name; c.news.push(`Quedaste afuera de la ${REPECHAJE}: ${name.toLowerCase()}. Seguís en Primera.`); }
        else if (mine && next.pairs.length) { const pay = purse(c) * 2; c.credits += pay; c.news.push(`Pasaste de ronda. ${REPECHAJE}: ${pay} créditos.`); }
        else if (mine) { const prize = prizeFor(c, 1) * 2; l.out = 'Campeón'; crown(c, 'continental', REPECHAJE, prize, played!); c.credits += prize; c.fans = clamp(c.fans + 15, 0, 100); c.news.push(`Ascendiste: el año que viene jugás la ${LIGA_MUNDIAL}. ${prize} créditos.`); }
        if (!next.pairs.length) { const r = subeRec(c); if (r) tell(c, r); }
        return;
    }
    if (c.real) {
        // Cada partido define un lugar: no hay otra ronda.
        l.pairs = []; l.byes = []; const de = (r: Result) => accesosDe(c).find((q) => (q.up === c.div || q.kid === c.div) && c.divs[q.up].some((id) => id === r.h || id === r.a) && c.divs[q.kid].some((id) => id === r.h || id === r.a))!;
        if (!played) { for (const r of day) c.news.push(`${clubOf(c, winnerOf(r)).name} ganó el play-out por un lugar en ${divisionName(de(r).up, c)}.`); return; }
        const { up, kid } = de(played.result), arriba = divisionName(up, c), abajo = divisionName(kid, c);
        l.out = mine ? 'Campeón' : 'Final'; const pay = purse(c) * 2; if (mine) { c.credits += pay; c.fans = clamp(c.fans + 10, 0, 100); }
        c.news.push(c.div === kid ? (mine ? `Ganaste el play-out: el año que viene jugás en ${arriba}. ${pay} créditos.` : `Perdiste el play-out: seguís en ${abajo}.`) : mine ? `Ganaste el play-out: seguís en ${arriba}. ${pay} créditos.` : `Perdiste el play-out: el año que viene jugás en ${abajo}.`);
        return;
    }
    const up = top ? name === 'Semifinal' : name === 'Final', to = divisionName(c.div - 1, c);
    if (played && !mine) { l.out = name; c.news.push(`Quedaste afuera del playoff: ${name.toLowerCase()}.`); }
    else if (mine) { const pay = purse(c) * 2; c.credits += pay; c.news.push(up ? `Ascendiste: el año que viene jugás en la ${to}. ${pay} créditos.` : `Pasaste de ronda en el playoff por el ascenso: ${pay} créditos.`); if (up) c.fans = clamp(c.fans + 10, 0, 100); }
    if (next.pairs.length) return;
    if (mine) { const prize = prizeFor(c, 1); l.out = 'Campeón'; crown(c, 'liga', divisionName(c.div, c), prize, played!); c.credits += prize; c.fans = clamp(c.fans + 12, 0, 100); }
    c.news.push(top ? `${clubOf(c, next.byes[0]).name} es el campeón. ${divisionName(c.div, c)}.` : `${clubOf(c, next.byes[0]).name} es el campeón de tu grupo.`); tell(c, leagueRec(c), true);
}
const subeRec = (c: Career) => (c.asc?.ko.length ? cupRec(REPECHAJE, c.asc.ko, ME, (id) => who(c, id), firstSube(c)) : null);
/** Cómo quedan las divisiones el año que viene, donde las de abajo se juegan por grupos. */
function turnReg(c: Career, rest: Around[]): string[][] {
    const reg = c.reg!, dev = c.dev, own = standings(c).map((r) => r.id), final = (ko?: Result[][]) => { const f = ko?.at(-1); return f?.length === 1 ? [winnerOf(f[0]), f[0].h === winnerOf(f[0]) ? f[0].a : f[0].h] : []; };
    const order = c.divs.map((d, i) => (i === c.div ? own : rest.find((t) => t.group === 'tuya' && t.tier === i)?.rows.map((r) => r.id) ?? d)), out = c.divs.map((d) => d.slice());
    const groups = Array.from({ length: LEVELS }, (_, k) => GRUPOS.map((_, g) => { const mine = c.div === reg + k && g === myGroup(c), t = rest.find((q) => q.id === `division-${reg + k}-${g}`), ids = mine ? own : t?.rows.map((r) => r.id) ?? groupsOf(c.divs[reg + k])[g]; return k ? afterFinal(ids, final(mine ? c.asc?.ko : t?.ko)) : ids; }));
    // Entre las nacionales, como siempre: suben dos y bajan dos.
    for (let i = 0; i < reg - 1; i++) { const down = order[i].slice(-2), up = order[i + 1].slice(0, 2); out[i] = [...out[i].filter((id) => !down.includes(id)), ...up]; out[i + 1] = [...out[i + 1].filter((id) => !up.includes(id)), ...down]; }
    const two = final(c.div === reg ? c.asc?.ko : rest.find((t) => t.id === 'ascenso')?.ko), rise = two.length ? two : groups[0].slice(0, 2).map((g) => g[0]), fall = order[reg - 1].filter((id) => id !== ME || !spared(c)).slice(-2), zona = c.zona ?? 0;
    out[reg - 1] = [...out[reg - 1].filter((id) => !fall.includes(id)), ...rise];
    // La de Desarrollo cambia dos clubes con el grupo propio de la última.
    let safe: string[] = [];
    if (dev !== undefined) { const g = groups[LEVELS - 1][zona], ok = g.slice(1), down = ok.slice(-2); safe = order[dev].slice(0, 2); out[dev] = [...out[dev].filter((id) => !safe.includes(id)), ...down]; groups[LEVELS - 1][zona] = [...g.filter((id) => !down.includes(id)), ...safe]; }
    const busy = new Set([...out.flat(), ...groups.flat(2), ...fall]);
    // Entran primero los del nivel de la última; los fuertes que no estaban jugando, solo si no queda otro.
    const list = clubsOf(c.sport, c.gender, 'ar').map((q) => q.id), at = new Map(list.map((id, i) => [id, i])), ranks = c.divs[reg + 1].flatMap((id) => at.get(id) ?? []).sort((a, b) => a - b), mid = ranks[ranks.length >> 1] ?? 0;
    const free = clubsOf(c.sport, c.gender, 'ar').filter((q) => !busy.has(q.id) && q.name !== c.you.name).map((q) => q.id), spare = [...free.filter((id) => at.get(id)! >= mid), ...free.filter((id) => at.get(id)! < mid).reverse()];
    turnGrupos({ fall, rise, order: groups, spare, me: ME, zona: GRUPOS[zona].zona, safe }).forEach((l, k) => { out[reg + k] = l; });
    return out;
}
const continental = (c: Career, all: (ids: string[]) => [string, string][][]): Tour => ({ id: 'continental', name: divisionName(-1, c), zone: '', group: 'tuya', tier: -1, ids: c.cont, rounds: all(c.cont), cut: 0, up: 0, down: Number(!!c.mun), ...(c.mun ? { zones: zonasMundial(c.cont.length) } : {}) });
/** Las ligas de las otras regiones de Mi Club: la misma pirámide que tendría un club de ahí, con los más fuertes arriba. No entran
    los clubes que ya juegan contra vos. `was`: cómo quedaron el año pasado; los lugares vacíos los ocupan los que siguen en nivel. */
function openWorld(c: Career, was?: World): World {
    const home = c.region ?? 'ar', busy = new Set([...c.divs.flat(), ...c.cont]), out: World = {};
    for (const { id } of regionsFor(c.sport, c.gender)) if (id !== home) {
        const { size, at } = shapeOf(c.sport, c.gender, id)!, all = clubsOf(c.sport, c.gender, id).filter((q) => !busy.has(q.id) && q.name !== c.you.name).map((q) => q.id), ok = new Set(all), old = was?.[id], kept = new Set(old?.flat());
        const divs = at.map((from, k) => (old?.[k] ? old[k].filter((q) => ok.has(q)) : all.slice(k && from, (k && from) + size).filter((q) => !kept.has(q))));
        const spare = all.filter((q) => !divs.some((d) => d.includes(q)));
        for (const d of divs) while (d.length < size && spare.length) d.push(spare.shift()!);
        out[id] = divs.filter((d) => d.length > 3);
    }
    return out;
}
const worldOf = (c: Career) => c.mundo ?? openWorld(c);
const worldTours = (c: Career, all: (ids: string[]) => [string, string][][]): Tour[] => Object.entries(worldOf(c)).sort(([a], [b]) => a.localeCompare(b)).flatMap(([r, divs]) => divs.map((ids, k): Tour => {
    const { label } = regionInfo(r as Region), name = `Liga de ${label}`;
    return { id: `mundo-${r}-${k}`, name: k ? `${name} · División ${k + 1}` : name, zone: label, region: r as Region, group: 'mundo', tier: k, ids, rounds: all(ids), cut: 0, up: k ? 2 : 0, down: k < divs.length - 1 ? 2 : 0, ...(c.mun && !k ? { zones: zonasPrimera(ids.length, divs.length > 1 ? 2 : 0) } : {}), to: k > 1 ? `la División ${k}` : `la ${name}` };
}));
/** Cómo quedan esas ligas el año que viene: suben dos y bajan dos. */
function turnWorld(c: Career, rest: Around[]): World {
    const out: World = {};
    for (const [r, divs] of Object.entries(worldOf(c))) {
        const o = divs.map((ids, k) => rest.find((t) => t.id === `mundo-${r}-${k}`)?.rows.map((q) => q.id) ?? ids), next = o.map((d) => d.slice());
        for (let k = 0; k < o.length - 1; k++) { const down = o[k].slice(-2), up = o[k + 1].slice(0, 2); next[k] = [...next[k].filter((q) => !down.includes(q)), ...up]; next[k + 1] = [...next[k + 1].filter((q) => !up.includes(q)), ...down]; }
        out[r as Region] = next;
    }
    return out;
}
/** Con más clubes que estos, un torneo al que se le sumaron juega una sola rueda. */
const UNA_RUEDA = 12;
export const MAX_AJENO = caben();
/** Si los clubes de ese torneo se pueden cambiar desde esta carrera: los de afuera de la pirámide propia que no se cruzan con ella. */
export const canAjeno = (c: Career, t: { id: string; group: string; mix?: string }): boolean => canEdit(c) && !t.mix && (t.group === 'pais' || t.group === 'mundo') && !!leagueById(c.sport, t.id);
/** Los clubes de ese torneo: como se juega hoy o, si hay cambios guardados, como va a ser el año que viene. */
export function clubesAjeno(c: Career, id: string, va = false): string[] {
    const r = c.real, q = (va ? r?.ajenosVa?.[id] : undefined) ?? r?.ajenos?.[id], l = leagueById(c.sport, id)?.clubs ?? []; return q ? [...l.filter((x) => !q.out.includes(x)), ...q.add] : l.slice();
}
/** Cambia quiénes juegan un torneo de afuera. Con la temporada sin empezar vale enseguida; si no, desde la que viene. Con la lista del juego, vuelve a ser el de siempre. */
export function editAjeno(prev: Career, id: string, clubs: string[]): Career {
    const l = leagueById(prev.sport, id); if (!canEdit(prev) || !l || prev.real!.tiers.some((t) => t.id === id)) return prev;
    const mine = new Set(prev.divs.flat()), want = [...new Set(clubs)].filter((x) => l.clubs.includes(x) || (!mine.has(x) && findClub(prev.sport, x)?.gender === prev.gender)); if (want.length < LEAST || want.length > MAX_AJENO) return prev;
    const c = copy(prev), r = c.real!, q: Ajeno = { add: want.filter((x) => !l.clubs.includes(x)), out: l.clubs.filter((x) => !want.includes(x)) }, va = !sinJugar(c), todo = { ...(va ? r.ajenosVa ?? r.ajenos : r.ajenos) };
    // Nadie juega en dos torneos: el que entra a este deja el otro al que se lo había sumado.
    for (const k of Object.keys(todo)) if (k !== id) todo[k] = { ...todo[k], add: todo[k].add.filter((x) => !q.add.includes(x)) };
    if (q.add.length || q.out.length) todo[id] = q; else delete todo[id];
    if (va) { if (JSON.stringify(todo) === JSON.stringify(r.ajenos ?? {})) delete r.ajenosVa; else r.ajenosVa = todo; return c; }
    if (Object.keys(todo).length) r.ajenos = todo; else delete r.ajenos;
    // Si cambió el Super Rugby Américas, también cambia quién falta en los clubes.
    if (id === 'sra') { const rng = rngFromState(c.rng); for (const p of c.squad) if (p.sel === SRA) { delete p.sel; p.inj = 0; } c.news = c.news.filter((x) => !AWAY_NEWS.test(x)); sraTurn(c, rng); c.rng = rng.state; }
    return c;
}
/** Empieza otro año: entran los cambios guardados. */
function turnAjenos(c: Career) { const r = c.real; if (!r?.ajenosVa) return; if (Object.keys(r.ajenosVa).length) r.ajenos = r.ajenosVa; else delete r.ajenos; delete r.ajenosVa; }
/** Las ligas reales de las otras zonas. */
const abroadTours = (c: Career, all: Usual, mine: string[], far: string[] = []): Tour[] => elsewhere(c.sport, c.gender, mine).filter((l) => !far.includes(l.id)).map((l): Tour => {
    // El que se sumó a la liga propia, o a otra, dejó la suya.
    const aj = c.real?.ajenos, mio = aj?.[l.id], fuera = aj ? new Set(Object.keys(aj).filter((k) => k !== l.id).flatMap((k) => aj[k].add)) : null, clubs = aj ? [...l.clubs.filter((id) => !mio?.out.includes(id) && !fuera!.has(id)), ...(mio?.add ?? [])] : l.clubs, una = !!mio && clubs.length > l.clubs.length && clubs.length > UNA_RUEDA;
    const here = c.divs.flat(), came = !mine.some((id) => leagueById(c.sport, id)?.clubs.some((q) => findClub(c.sport, q)?.name === c.you.name)), all0 = clubs.filter((id) => { const q = findClub(c.sport, id); return q && !here.includes(id) && !(came && q.name === c.you.name); }), ids = c.open?.draw ? shuffle(all0, createRng(hashSeed(`calendario:${c.open.seed}:${l.id}`))) : all0;
    return { id: l.id, name: l.name, zone: l.zone, group: c.sport === 'hockey' || /^a[rf]-/.test(l.id) ? 'pais' : 'mundo', tier: -1, ids, ...played(ids, l.fmt?.conf ? fitConf(l.fmt.conf, ids) : null, una ? 1 : l.fmt?.laps, () => all(ids, una ? { ...l.fmt, laps: 1 } : l.fmt)), ...(l.fmt?.conf ? {} : segunda(l.fmt, ids.length, una ? 1 : l.fmt?.laps ?? 2)), cut: l.fmt?.cut !== undefined ? l.fmt.cut && Math.min(l.fmt.cut, ...cuts(ids.length).slice(-1)) : ids.length >= 6 ? 4 : 0, ...(l.fmt?.ko ? { form: l.fmt.ko } : {}), ...(l.fmt?.menos && c.season === 1 ? { menos: l.fmt.menos } : {}), ...(l.fmt?.bonus === 'tres' ? { gap: true } : {}), up: 0, down: relegated(c.sport, l.id, ids.length) };
}).filter((t) => t.ids.length > 2);
/** La semilla del año en las partidas que no la guardaban. */
const yearSeed = (c: Career) => hashSeed(`${cuna(c)}:${c.season}`);
/** Cuánto del torneo propio pasó, de 0 a 1: las fechas de la liga y, donde hay final, las de los playoffs. */
function paceOf(c: Career, extra = false): number {
    const on = (d: Career['cal'][number]) => d.k === 'liga' || (!!c.real && d.k === 'copa') || (extra && d.k === 'reclas');
    return c.cal.slice(0, c.day).filter(on).length / Math.max(1, c.cal.filter(on).length);
}
/** Una liga que cruza los playoffs con otra. Las dos terminan la fase regular juntas y después viene el cuadro, que es uno solo. */
function crossing(c: Career, t: Tour, all: Tour[], seed: number, level: (id: string) => number, done: number, mine?: string): Around {
    // Con la propia: el cuadro es el que está jugando el club.
    if (t.mix === mine) {
        const days = c.cal.filter((d) => d.k === 'liga').length, now = c.cal.slice(0, c.day).filter((d) => d.k === 'liga').length, q = playTour(c.sport, t, seed, level, now >= days || done >= 1 ? 1 : now / days), ko = c.cup.ko ?? (c.cup.results.length ? [c.cup.results] : []), end = ko.at(-1);
        return { ...q, ...(c.cup.seeds ? { ko, seeds: c.cup.seeds } : q.now && c.results.length ? { seeds: crossSeeds(standings(c), q.rows, t.cut / 2) } : {}), champion: end?.length === 1 ? winnerOf(end[0]) : null };
    }
    const o = all.find((q) => q.id === t.mix), R = Math.max(t.rounds.length, o?.rounds.length ?? 0), K = koDays(Math.max(1, t.cut)), share = R / Math.max(1, R + K), at = done >= share ? 1 : done / share, me = playTour(c.sport, t, seed, level, at); if (!o) return me;
    const he = playTour(c.sport, o, seed, level, at), two = [t.id, o.id].sort().join('+'), seeds = me.now && he.now ? crossSeeds(me.rows, he.rows, t.cut / 2) : [];
    if (at < 1) return { ...me, ...(seeds.length ? { seeds } : {}) };
    const q = playKo(seeds, done >= 1 ? K : Math.min(K - 1, Math.floor(done * (R + K) - R)), (key, h, a) => quick(c.sport, h, a, level(h), level(a), createRng(hashSeed(`${seed}:${two}:${key}:${h}:${a}`)), true));
    return { ...me, seeds, ko: q.ko, champion: q.left.length === 1 ? q.left[0] : null };
}
/** Cómo van los otros torneos, a la altura del año en la que está el propio: nadie sale campeón antes de que termine tu temporada. `whole`: hasta el final. `only`: para no jugar los que no hacen falta. */
export function others(c: Career, whole = false, only: (t: Tour) => boolean = () => true): Around[] {
    const was = c.open?.was;
    if (was) { const back = new Map(Object.entries(was)), open = { seed: c.open!.seed, adj: c.open!.adj }; return swapIds(others({ ...swapIds(c, back), open }, whole, only), flip(back)); }
    // Aunque a tu liga no le queden fechas, puede faltar la final de una copa. En el NOA, para la reclasificación, las otras zonas sí tienen que estar terminadas.
    const done = whole || c.closed ? 1 : c.real?.noa ? paceOf(c) : Math.min(0.99, paceOf(c));
    const at = { ...c, adj: c.open?.adj ?? c.adj, conti: undefined }, seed = c.open?.seed ?? yearSeed(c);
    const n = c.real?.noa, level = (id: string) => levelOf(at, id);
    // Los grupos de la categoría propia terminan con la liga: después viene el playoff entre todos.
    const sube = porMundial(c) && !!c.asc, over = sube || (c.reg !== undefined && c.div === c.reg && paceOf(c) >= 1), mates = sube ? PRIMERAS : ownTier(c);
    if (!n) {
        const all = tours(c), want = all.filter(only), mine = c.real?.tiers[c.div]?.id, l = want.map((t) => (t.cup ? playComun(c.sport, t, seed, level, done) : t.mix ? crossing(c, t, all, seed, level, done, mine) : playTour(c.sport, t, seed, level, t.id === 'sra' ? sraPace(c, done) : over && mates(t) ? 1 : done)));
        return [...l, ...farAscenso(c, l, seed, level), ...farMundial(c, l, seed, level)];
    }
    // En el NOA el año son dos etapas: las otras zonas van por la mitad cuando empieza el Regional.
    const year = whole || c.closed ? 1 : (n.stage - 1 + paceOf(c, true)) / 2, out = tours(c).map((t) => playTour(c.sport, t, seed, level, t.group === 'tuya' ? done : t.id === 'sra' ? sraPace(c, year) : year)), f = n.first;
    if (!f) return out;
    const old = f.divs.map((ids, k): Around => {
        const t: Tour = { ...noaTour(c, k + 4, ids), past: true };
        if (t.tier !== f.div) return playTour(c.sport, t, seed, level, 1);
        const rows = table(c.sport, ids, f.results, false, true), last = f.ko.at(-1)?.[0], rs = noaRounds(f.div, ids, f.results);
        return { ...t, rounds: rs, now: rs.length, results: f.results, rows, ko: f.ko, champion: last ? winnerOf(last) : rows[0].id };
    });
    const k = out.filter((t) => t.group === 'tuya').length;
    return [...out.slice(0, k), ...old, ...out.slice(k)];
}
/** De dónde salen las copas que reparten lugares. */
const copaKey = (c: Career) => `${cuna(c)}:${c.open?.seed ?? 0}`;
/** Un año que ya pasó, para volver a ver los torneos de selecciones: dependen solo de la semilla. */
export const openYear = (c: Career, season: number): Ano => ({ ...yearOf(c), season, seed: yearSeed({ ...c, season }), done: 1 });
/** El año en marcha, para jugar aparte las copas del mundo (`copas.ts`). Una selección vale lo mismo en cualquier partida. */
export function yearOf(c: Career): Ano {
    const at = { ...c, adj: c.open?.adj ?? c.adj, conti: undefined, champs: null }, sels = new Map(CLUBS[c.sport].filter((q) => q.group === 'sel').map((q) => [q.id, q.level]));
    return { sport: c.sport, gender: c.gender, season: c.season, seed: c.open?.seed ?? yearSeed(c), done: c.closed ? 1 : Math.min(0.99, paceOf(c)), level: (id) => sels.get(id) ?? levelOf(at, id), ...(c.from ? { off: c.from } : {}), cupos: cuposOf(c), euro: euroOf(c), key: copaKey(c) };
}
/** El Ranfurly Shield, en la liga que lo juega: quién lo tiene hoy y los desafíos del año. */
export function shieldOf(c: Career): Shield | null {
    if (c.real?.tiers[c.div]?.id !== SHIELD_LEAGUE) return null;
    const ids = leagueOf(c), from = [c.shield, SHIELD_FIRST].find((id) => id && ids.includes(id)) ?? (c.you.name === findClub(c.sport, SHIELD_FIRST)?.name ? ME : ids.slice().sort()[0]);
    return shieldRun(from, c.results);
}
/** Lo que pasó con el escudo en un partido propio de liga. */
function onShield(c: Career, was: string | undefined, r: Result) {
    if (!was || r.h !== was) return;
    const now = shieldOf(c)!.now, prize = purse(c) * 2;
    if (now === ME) { c.credits += prize; c.fans = clamp(c.fans + (was === ME ? 2 : 8), 0, 100); }
    c.news.push(now === ME ? (was === ME ? `Defendiste el ${SHIELD}: ${prize} créditos.` : `Te llevaste el ${SHIELD}: ${prize} créditos.`) : was === ME ? `Perdiste el ${SHIELD}. Se lo lleva ${clubOf(c, now).name}.` : `No pudiste con el ${SHIELD}: lo retiene ${clubOf(c, now).name}.`);
}
/** Cómo se llama el torneo que se juega además de la liga, y su ronda. */
export const extraName = (c: Career) => c.champs?.name ?? WORLD_CUP;
const extraRound = (c: Career, n: number) => cupStages(c.champs ?? { rivals: CHAMP_ROUND })[n];
export interface Next { kind: 'liga' | 'copa' | Turno | 'conti' | 'campeones' | 'reclas' | 'ascenso'; h: string; a: string; label: string; rival: string; knockout: boolean }
/** El próximo partido propio, o null si en la fecha que viene no juega (quedó afuera de la copa) o terminó todo. */
export function nextMatch(c: Career): Next | null {
    const d = c.cal[c.day];
    if (!d) return null;
    if (d.k === 'campeones') {
        const q = c.champs;
        if (!q || q.out) return null;
        const day = groupDay(q, d.n), cross = day < 0 ? null : grupoFechas(q)[day].find((p) => p.includes(ME))!;
        if (cross) return { kind: d.k, h: cross[0], a: cross[1], rival: q.rivals[d.n], label: `${extraName(c)} · Grupo, fecha ${day + 1} de ${grupoDias(q)}`, knockout: false };
        const home = d.n === 0;
        return { kind: d.k, h: home ? ME : q.rivals[d.n], a: home ? q.rivals[d.n] : ME, rival: q.rivals[d.n], label: `${extraName(c)} · ${extraRound(c, d.n)}`, knockout: true };
    }
    if (d.k === 'ascenso') {
        const m = c.asc && !c.asc.out ? c.asc.pairs.find((p) => p.includes(ME)) : null;
        return m ? { kind: d.k, h: m[0], a: m[1], rival: m[0] === ME ? m[1] : m[0], label: c.real ? `Play-out · ${divisionName(c.divs[c.div].includes(m[0] === ME ? m[1] : m[0]) || accesosDe(c).some((q) => q.up === c.div && c.divs[q.kid].includes(m[0] === ME ? m[1] : m[0])) ? c.div : c.real.tiers[c.div].up, c)}` : `${porMundial(c) ? REPECHAJE : 'Playoff por el ascenso'} · ${ascRound(c)}`, knockout: true } : null;
    }
    if (d.k === 'reclas') {
        const m = fixture(c.real?.noa?.re?.ids ?? [], false)[d.n]?.find((p) => p.includes(ME));
        return m ? { kind: d.k, h: m[0], a: m[1], rival: m[0] === ME ? m[1] : m[0], label: `Reclasificación · Fecha ${d.n + 1} de 3`, knockout: false } : null;
    }
    if (d.k === 'conti') {
        const m = c.conti && !c.conti.out ? contiGames(c.conti, d.n).find((p) => p.includes(ME)) : null;
        return m ? { kind: d.k, h: m[0], a: m[1], rival: m[0] === ME ? m[1] : m[0], label: `${contiName(c)} · ${contiStage(d.n)}`, knockout: d.n >= GROUP_DAYS } : null;
    }
    if (esTurno(d.k)) {
        const l = c[d.k], m = l && !l.out ? comunGames(l, d.n).find((p) => p.includes(ME)) : null, days = l ? groupDays(l) : 0;
        return m ? { kind: d.k, h: m[0], a: m[1], rival: m[0] === ME ? m[1] : m[0], label: `${sharedName(c, d.k)} · ${d.n < days ? `Grupo, fecha ${d.n + 1} de ${days}` : localRound(c, d.k)}`, knockout: d.n >= days } : null;
    }
    const all = rounds(c), m = (d.k === 'liga' ? all[d.n] : c.cup.pairs).find((p) => p.includes(ME));
    if (!m) return null;
    return { kind: d.k, h: m[0], a: m[1], rival: m[0] === ME ? m[1] : m[0], label: d.k === 'liga' ? `${fechaDe(c, d.n, all.length)}${shieldOf(c)?.now === m[0] ? ` · ${SHIELD}` : ''}` : `${c.real ? torneoHoy(c) ?? divisionName(c.div, c) : cupName(c)} · ${cupRound(c)}`, knockout: d.k !== 'liga' };
}
/** El número de fecha, contado dentro del torneo que se juega. */
export const fechaDe = (c: Career, n: number, all = rounds(c).length) => { const ap = aperturaDe(c); return !ap ? `Fecha ${n + 1} de ${all}` : n < ap ? `Apertura: fecha ${n + 1} de ${ap}` : `Clausura: fecha ${n - ap + 1} de ${all - ap}`; };
/** El cuadro por el título de la liga propia: con la tabla de hoy mientras se juega la liga, y con lo que va pasando después. Null donde gana la tabla. */
export function titleBracket(c: Career, /** Cuál de los dos torneos, donde hay Apertura y Clausura. Sin el dato, el de ahora. */ cual = torneoHoy(c)): { stages: Stage[]; /** Ya terminó la liga: es el cuadro de verdad. */ on: boolean; /** La última fecha de la liga. */ last: number } | null {
    if (isReg(c, c.div)) {
        const n = ascCut(c, c.div), last = rounds(c).length, over = !c.cal.slice(c.day).some((d) => d.k === 'liga'); if (!c.results.length) return { stages: emptyBracket(n, (q) => `${q}.º clasificado`), on: false, last };
        // Las llaves que ya se jugaron dicen quiénes entraron.
        return { stages: bracketOf(ascIds(c, () => others(c, over, ownTier(c))), c.asc?.ko ?? []), on: over && !!c.asc, last };
    }
    const cut = titleCut(c); if (cut < 2) return null;
    if (cual === 'Apertura' && c.ape) return { stages: jugado(c.ape.ko), on: true, last: aperturaDe(c) };
    if (cual === 'Clausura' && !c.ape) return { stages: blankBracket(cut, conferences(c), koOf(c), desdeDe(c)), on: false, last: rounds(c).length };
    const ap = aperturaDe(c), on = ap ? c.cup.pairs.length > 0 || !!c.cup.ko?.length : !c.cal.slice(c.day).some((d) => d.k === 'liga'), ko = !on ? [] : c.cup.ko ?? (c.cup.results.length ? [c.cup.results] : []);
    const mix = mixName(c), own = mix && divisionName(c.div, c);
    return { stages: (ap ? torneoRows(c).some((r) => r.pj) : c.results.length) ? bracketOf(seedsOf(c), ko) : mix ? emptyBracket(cut, (n) => `${Math.ceil(n / 2)}.º de ${n % 2 ? own : mix}`) : blankBracket(cut, conferences(c), koOf(c), desdeDe(c)), on, last: ap && !c.ape ? ap : rounds(c).length };
}
/** La tabla de la liga. Con conferencias, los primeros de cada una van arriba y después el resto, por puntos. */
export function standings(c: Career): Row[] {
    const rows = table(c.sport, leagueOf(c), c.results, false, bonusDe(c) === 'tres', { menos: c.real && c.div >= 0 ? c.real.fmt?.[c.real.tiers[c.div].id]?.menos : undefined }), q = conferences(c);
    return q ? sortConf(rows, q) : rows;
}
/** Las conferencias de la liga propia, o null. */
export const conferences = (c: Career): Conf | null => (c.real && c.div >= 0 ? confOf(c.real, leagueOf(c), c.div) : null);
/** Los de la región que hoy bajan de la Liga Continental: los dos peores de los cuatro. */
export const dropZone = (c: Career, rows = standings(c)): string[] => (c.div >= 0 ? [] : c.mun ? rows.slice(-1).map((r) => r.id) : rows.map((r) => r.id).filter((id) => !away(c, id)).slice(-2));
/** El clásico: el que se eligió al fundar el club. Si no, el de siempre del club real que se dirige, mientras se lo cruce. Y si no, el rival del torneo contra el que más veces se jugó. */
export function derbyOf(c: Career): string | null {
    const own = elegido(c.sport, c.you)?.id; if (own) return own;
    const old = c.from ? clasicoDe(c.sport, c.from)?.id : undefined; if (old && (leagueOf(c).includes(old) || nextMatch(c)?.rival === old)) return old;
    const n = (id: string) => (c.h2h[id] ?? [0, 0, 0]).reduce((a, b) => a + b, 0);
    const l = leagueOf(c).filter((id) => id !== ME && n(id) >= 2).sort((a, b) => n(b) - n(a) || a.localeCompare(b));
    return l[0] ?? null;
}
/** Lo que hizo el club en la primera etapa del año. */
const preOf = (c: Career) => { const f = c.real?.noa?.first; return f && { div: f.div, pos: f.pos, cup: f.cup }; };
/** Hasta dónde llegó este año en cada copa a medida, para el historial. */
function comoLeFue(c: Career): Pick<Season, 'local' | 'copaN' | 'inter' | 'mas'> {
    const mas = (['cup3', 'cup4'] as const).flatMap((k): [string, string][] => (c[k]?.out ? [[sharedName(c, k), c[k]!.out!]] : []));
    return { ...(c.local?.out ? { local: c.local.out, ...(c.real ? { copaN: localName(c, c.div) } : {}) } : {}), ...(c.inter?.out ? { inter: [interName(c), c.inter.out] as [string, string] } : {}), ...(mas.length ? { mas } : {}) };
}
export function trophies(c: Career): Trophy[] {
    const pre = preOf(c), all: Season[] = [...c.history, c.closed ?? { n: c.season, ...(pre ? { pre } : {}), div: c.div, pos: 0, cup: c.cup.out ?? '', move: 0, ...(myGroup(c) !== null ? { asc: c.asc?.out ?? 'No jugó' } : {}), ...comoLeFue(c), ...(c.conti?.out ? { conti: c.conti.out } : {}), ...(c.champs?.out ? { champs: c.champs.out, extra: c.champs.name } : {}), ...(c.champs?.before ? { cups: c.champs.before } : {}) }];
    // En la pirámide real el título es el de la final, donde hay, y el otro torneo tiene su nombre.
    const l = trophiesOf(c.real ? all.map((h) => ({ ...h, pos: wonLeague(c, h) ? 1 : 99, cup: '' })) : all.map((h) => (h.asc === undefined ? h : { ...h, pos: wonLeague(c, h) ? 1 : 99 })), (i) => divisionName(i, c), contiName(c));
    for (const h of all) if (h.pre && wonLeague(c, h.pre)) { const i = l.findIndex((t) => t.n >= h.n); l.splice(i < 0 ? l.length : i, 0, { n: h.n, kind: 'liga', label: divisionName(h.pre.div, c) }); }
    // La de la división va con el nombre de la división de ese año.
    for (const h of all) for (const label of [...(h.local === 'Campeón' ? [h.copaN ?? localName(c, h.div)] : []), ...[...(h.inter ? [h.inter] : []), ...(h.mas ?? [])].filter((q) => q[1] === 'Campeón').map((q) => q[0])]) { const i = l.findLastIndex((t) => t.n <= h.n && t.kind !== 'campeones'), at = l.findLastIndex((t) => t.n < h.n); l.splice(Math.max(i, at) + 1, 0, { n: h.n, kind: 'copa', label }); }
    const out = l.map((t) => (t.kind === 'campeones' ? { ...t, label: all.find((h) => h.n === t.n)?.extra ?? t.label } : t.label === 'Copa Nacional' ? { ...t, label: cupName(c) } : t));
    // Las que ganó camino a la última van antes que ella.
    for (const h of all) for (const label of h.cups ?? []) { const i = out.findIndex((t) => t.n === h.n && t.kind === 'campeones' && t.label === h.extra), k = out.findIndex((t) => t.n > h.n); out.splice(i >= 0 ? i : k >= 0 ? k : out.length, 0, { n: h.n, kind: 'campeones', label }); }
    return out;
}

/* ---------- la capacidad que pide cada división, en Mi Club ---------- */
/** El escalón de la división `div`, de 0 en la última a 4 en Primera, tenga las divisiones que tenga la región. */
const stepAt = (c: Career, div: number) => { const n = (c.reg ?? c.dev ?? c.divs.length) - 1; return n < 1 ? 0 : clamp(Math.round(((n - Math.max(0, div)) / n) * 4), 0, 4); };
/** Cuánta gente tiene que entrar en el estadio para jugar en `div`. En el Modo carrera no se pide nada. */
export const seatsAsked = (c: Career, div = c.div) => (c.real ? 0 : ASKED[stepAt(c, div)]);
/** Hasta qué tamaño deja agrandar la división: siempre alcanza para lo que pide esa y la de arriba. */
const sizeAllowed = (c: Career, div: number) => (c.real ? MAX_LEVEL : Math.max(PERMIT[stepAt(c, div)], sizeHolding(seatsAsked(c, div)), sizeHolding(seatsAsked(c, Math.max(0, div - 1)))));
const moreOf = (c: Career): Ground['more'] => ({ n: c.works.platea, s: c.works.lateral, w: c.works.popular, e: c.works.cabecera });
export const seatsOf = (c: Career) => capacity(c.fac.estadio, moreOf(c));
/** Cuántos lugares le faltan al estadio para cumplir. */
export const seatsShort = (c: Career) => Math.max(0, seatsAsked(c) - seatsOf(c));
/** Pasó el año de gracia y el estadio no llega: se juega de local en una cancha prestada y no entra recaudación. */
export const lentOut = (c: Career) => c.due !== undefined && c.season > c.due && seatsShort(c) > 0;
/** Al empezar el año se mira si el estadio alcanza. El primero en que no alcanza es de gracia. */
function inspect(prev: Career, c: Career, news: string[]) {
    if (!seatsShort(c) || !seatsShort(prev)) delete c.due;
    if (!seatsShort(c)) return;
    const at = divisionName(c.div, c), need = people(seatsAsked(c)), now = people(seatsOf(c));
    if (c.due === undefined) { c.due = c.season; news.push(`${at} pide un estadio para ${need} personas y en el tuyo entran ${now}. Tenés esta temporada para llegar.`); }
    else news.push(`${at} pide un estadio para ${need} personas y en el tuyo entran ${now}. Hasta que llegues, jugás de local en una cancha prestada y no entra recaudación.`);
}
const LENT = '#7c858e';
/** Dónde se juega de local: en el propio o, si no cumple, en uno prestado. */
const playedOn = (c: Career): Ground => (lentOut(c) ? { name: 'Cancha prestada', size: sizeHolding(seatsAsked(c)), seats: LENT, roof: LENT, fill: 0.3 } : groundOf(c));
/** El estadio propio: el tamaño y las tribunas salen de las obras, y la gente, de la hinchada. */
export const groundOf = (c: Career): Ground => ({ ...c.you.ground, size: c.fac.estadio, more: moreOf(c), turf: Math.max(GRADE[c.works.cesped ?? 0], topFlight(c, c.div) ? LAWN : 0), lights: GRADE[c.works.luces ?? 0], fill: Math.min(0.97, turnout(c.fans) + 0.02 * (c.works.luces ?? 0)),
    club: { sede: c.works.sede, cancha: c.works.cancha, entrenamiento: c.fac.entrenamiento, inferiores: c.fac.inferiores, medico: c.fac.medico }, ...(c.site && { site: { at: placeOf(c.site.id), done: 1 - c.site.left / (buildDays(c.site.id, stageOf(c, c.site.id)) || 1) } }) });
/** Tu club de Mi Club para jugar una copa suelta: el plantel de hoy, descansado y sin lesionados, en la escala mundial. Lo que pase ahí no vuelve a la carrera. */
export function clubEnCopa(c: Career): Club {
    const squad = c.squad.slice(0, STARTERS[c.sport] + BENCH[c.sport]).map((p) => { const q = { ...p, energy: 100, inj: 0, sk: { ...p.sk } }; return amateurs(c) ? worldly(q) : q; });
    return { ...c.you, id: 'propio-mi-club', group: 'propio', squad, tactics: { ...c.tactics }, ground: groundOf(c), level: Math.round(teamLevel(c.sport, squad, c.tactics.formation)) };
}
/** Los que dejaron ese club. En Mi Club nadie se va: tener su carta, la de siempre o una especial, no lo saca de su plantel. */
const idos = (c: Career, id: string) => (c.ut ? undefined : c.gone?.[id]);
/** Cuántos arrancan: once, quince o los de la modalidad del club. */
export const once = (c: Pick<Career, 'sport' | 'tactics'>) => slotsOf(c.sport, c.tactics.formation).length;
/** Con cuántos se juega desde la próxima fecha. Es para todo el torneo: los rivales entran con los mismos. */
export const setModalidad = (c: Career, formation: string): Career => (c.sport === 'rugby' && c.real && MODALIDADES.some((q) => q.id === formation) ? setTactics(c, { ...c.tactics, formation }) : c);
export function teamFor(c: Career, id: string, level = id === ME ? 0 : levelOf(c, id), plain = false): MatchTeam {
    const t = enQuince(c, id, level, plain), formation = c.tactics.formation;
    return id === ME || !esCorta(formation) ? t : { ...t, tactics: { ...t.tactics, formation }, players: rearrange(c.sport, t.players, formation) };
}
function enQuince(c: Career, id: string, level: number, /** Todos en su versión de siempre, como salen en los sobres. */ plain: boolean): MatchTeam {
    const ground = id === ME ? playedOn(c) : undefined;
    if (ground) return { id: ME, name: c.you.name, short: c.you.short, kit: c.you.kit, players: c.squad.map((p) => { const up = loyalty(c.files[p.id]), sk = { ...p.sk }; if (up) for (const k of Object.keys(sk).sort() as SkillKey[]) sk[k] = clamp(sk[k] + up, 12, roof(c)); return { ...p, sk }; }), tactics: c.tactics, stadium: ground.size!, ground };
    const club = clubOf(c, id), men = c.sport === 'rugby' && c.gender === 'm' && !club.squad, off = men && c.real && !amateurs(c) ? awayFrom(id) : undefined;
    const t = crossed(c, id) ? teamAs(c.sport, club, amateurs(c), level, off) : rawTeam(c.sport, club, level, undefined, off), slots = slotsOf(c.sport, t.tactics.formation), left = idos(c, id);
    // El Super Rugby Américas es del Modo carrera: en Mi Club, su gente juega en su club. En la carrera de un club de la región también es suya, y falta mientras se juega (`lent`); en las demás está siempre en la franquicia.
    if (men && !off) t.players = withPros(id, t.players, slots.length, c.even ? logrosDe(id).map((q) => `${q.first} ${q.last}`) : []);
    if (topFlight(c, c.divs.findIndex((d) => d.includes(id)))) t.ground = { ...t.ground, turf: Math.max(LAWN, t.ground?.turf ?? t.stadium) };
    // Los planteles se arman hasta 99, y el handicap de una liga amateur puede pedir más: lo que falta se suma parejo. El que juega con lo suyo no se toca.
    const short = amateurs(c) && level > 90 && level > levelOf(c, id) ? Math.round(level - teamLevel(c.sport, t.players, t.tactics.formation)) : 0;
    if (short > 0) t.players = t.players.map((p) => ({ ...p, sk: Object.fromEntries(Object.entries(p.sk).map(([k, v]) => [k, Math.min(roof(c), v + (k === 'pie' ? short * footOf(p.pos) : short))])) as Player['sk'] }));
    if (left) t.players = without(t.players, men && !off ? left.map((n) => prosOf(id).find((q) => q.was === n)?.key ?? n) : left, id, c.gender, countryOf(id, club.group));
    // En Mi Club, los que se destacaron en el año juegan en su versión especial, aunque vos tengas la otra.
    if (c.even && !plain && logrosDe(id).length) t.players = t.players.map((p) => { const q = logroOf(id, p); return q ? lograda(p, q) : p; });
    // El que se fue juega ahí de verdad, si le da para ser titular.
    const old = c.ex.filter((q) => q.club === id && !q.pr), volvio = c.ex.filter((q) => q.club === id && q.pr);
    // El que volvió de un préstamo juega si es mejor que el que está; si no, queda en la reserva.
    if (volvio.length) {
        t.players = t.players.slice();
        for (const { p } of volvio) { const same = t.players.map((q, k) => k).filter((k) => t.players[k].pos === p.pos && !volvio.some((q) => q.p.id === t.players[k].id)), first = same.find((k) => k < slots.length && slots[k].pos === p.pos && ovr(p) > ovr(t.players[k])), i = first ?? same.filter((k) => k >= slots.length).at(-1) ?? t.players.length - 1; t.players[i] = { ...p, sk: { ...p.sk }, energy: 100, inj: 0 }; }
    }
    if (old.length) {
        t.players = t.players.slice();
        for (const { p } of old) { const i = slots.findIndex((s, k) => s.pos === p.pos && !old.some((q) => q.p.id === t.players[k].id) && !volvio.some((q) => q.p.id === t.players[k].id)); if (i >= 0) t.players[i] = { ...p, sk: { ...p.sk }, energy: 100, inj: 0 }; }
    }
    return t;
}

/* ---------- jugar la fecha ---------- */
/** Lo que deja el partido propio: quién jugó y quién anotó. */
export interface Played { result: Result; ids: string[]; /** Qué parte del partido jugó cada uno, de 0 a 1. Sin el dato, los titulares lo jugaron entero. */ mins?: Record<string, number>; goals: Record<string, number>; /** Lo que hizo cada uno, por id. Solo de lo que se jugó en la cancha: simulado, no va. */ planilla?: Record<string, Planilla>; /** El puntaje de cada uno, por id. */ notas?: Record<string, number>; /** Simulado: quién entró por quién. */ relevos?: Relevo[]; /** Los que se lastimaron en la cancha. */ injured?: string[]; /** Fechas de suspensión por las rojas del partido, por id. */ bans?: Record<string, number>; /** A qué dificultad se jugó. Simulado, no va. */ difficulty?: Difficulty; /** Lo que duró en la cancha, en segundos: el puntaje se mide contra eso. */ seg?: number; /** Se empezó a mano y se simuló lo que faltaba. */ cut?: boolean; /** No se presentó o lo abandonó: ni recaudación ni puntos. */ forfeit?: boolean; /** La semana en que se jugó, para el desafío. */ week?: number; /** Algo para contar del partido. */ note?: string }
/** Cuánto pagan los partidos jugados a mano según la dificultad. Lo simulado paga como lo normal. */
export const DIFFICULTY_PAY: Record<Difficulty, number> = { facil: 0.85, aficionado: 0.9, casual: 0.95, normal: 1, dificil: 1.15, leyenda: 1.3, extremo: 1.45 };
/** Lo que deja un partido según cómo termina, en lo que mueve una fecha. */
const WIN = 1.5, DRAW = 1.25, LOSS = 1.05;
/** En Mi Club no hay sueldos ni mantenimiento: lo que entra es lo que queda. */
const UT_PAY = { win: 1.2, draw: 0.95, loss: 0.7 };
const paga = (c: Pick<Career, 'ut'>) => (c.ut ? UT_PAY : { win: WIN, draw: DRAW, loss: LOSS });
/** Lo que mueve una fecha en la división `div`: de acá salen la recaudación y los sueldos. */
export const purse = (c: Career) => Math.round((80 + rung(c) * 40) * mueve(c));
/** La liga del ranking a la que responde la división del club. En Mi Club y en hockey no hay. */
export const ligaMia = (c: Career) => (c.sport === 'rugby' && c.real && !c.ut ? raizDe(c.sport, c.real.tiers[c.div]?.id ?? '') : null);
/** La plata de la división, según cómo viene su liga en el ranking. */
function mueve(c: Career): number { const l = ligaMia(c), id = ligaSal(c); return (l ? plataDe(puntos(c.sport, c.rk, l), conContrato(c) && enSerio(c), cambio(c.rk, l.id)) : 1) * (id ? patroEn(c.rk, id) : 1); }
/** La liga que le marca los sueldos y el tope al club: la de más arriba de su pirámide. Null donde no se pagan sueldos de verdad. */
export function ligaSal(c: Career): string | null {
    if (!c.rk?.sal && !c.real) return null; if (c.sport !== 'rugby' || !c.real || c.ut || !conContrato(c) || !enSerio(c)) return null;
    const l = ligaMia(c); if (l) return l.id;
    let i = c.div; for (let n = 0; n < 12 && (c.real.tiers[i]?.up ?? -1) >= 0; n++) i = c.real.tiers[i].up; return c.real.tiers[i]?.id ?? null;
}
/** Cuánto cambiaron los sueldos de la liga del club desde el primer año. */
export const alzaDe = (c: Career): number => { const id = ligaSal(c); return id ? sueldoEn(c.rk, id) : 1; };
/** Los rankings se pueden mirar en todo el Modo carrera de rugby, también con una liga armada a mano. */
export const hayRanking = (c: Career) => c.sport === 'rugby' && !!c.real && !c.ut;
/** El ranking de ligas de esta carrera. */
export const rankingDe = (c: Career): Puesto[] => (hayRanking(c) ? ranking(c.sport, c.gender, c.rk, STARTERS[c.sport] + BENCH[c.sport]) : []);
/** Qué tan alta es la división, de 1 a 6. */
/** Las regionales dejan algo menos que la División 5, y las de arriba lo mismo que siempre. */
const rung = (c: Career) => (c.real ? c.real.tiers[c.div].rank : isReg(c, c.div) ? 1 - 0.2 * (c.div - c.reg! + 1) : Math.max(0.5, (c.reg ?? c.dev ?? c.divs.length) - c.div));
/** Las últimas cuatro de liga ganadas con comodidad: es hora de subir la dificultad. */
export function cruising(c: Career): boolean {
    const l = c.results.filter((r) => r.h === ME || r.a === ME).slice(-4), gap = c.sport === 'rugby' ? 15 : 2;
    return l.length === 4 && l.every((r) => (r.h === ME ? r.hs - r.as : r.as - r.hs) >= gap);
}
/** A la altura de quién sale la gente de la casa: la del equipo. En rugby, el que se armó con figuras de afuera no saca pibes de ese nivel. */
const homeLevel = (c: Career) => (c.sport === 'rugby' ? Math.min(levelOf(c, ME), rivalLevel(c) + 2) : Math.min(levelOf(c, ME), rivalLevel(c) + 6));
/** El nivel medio de los rivales de la división. */
export function rivalLevel(c: Career): number {
    const l = leagueOf(c).filter((id) => id !== ME);
    return l.reduce((v, id) => v + levelOf(c, id), 0) / l.length;
}
/** Lo que cobra cada uno por fecha. Una figura de otra liga cobra mucho, pero no todo lo que entra. La reserva cobra la cuarta parte. */
function payer(c: Career) {
    const base = rivalLevel(c), sal = ligaSal(c), alza = sal ? sueldoEn(c.rk, sal) : 1, unit = (purse(c) * 0.45 * (sal ? alza / patroEn(c.rk, sal) : 1)) / minSquad(c.sport), by = (gap: number) => (gap > 16 ? 1.12 ** 16 * (1 + (gap - 16) * 0.06) : (gap > 0 ? 1.12 : 1.068) ** gap);
    const real = !!c.real && c.sport === 'rugby' && conContrato(c), k = real ? porCredito(c) : 0, sra = real && enSra(c), tope = real && !enSerio(c) && c.real!.land === 'ARG' ? (TOPE_ARG * 12) / FECHAS / k : Infinity, l = sra ? c.squad.map(ovr).sort((a, b) => b - a) : [];
    return (p: Player, plays: boolean, t: { x?: number; mes?: number } | undefined = c.files[p.id]) => {
        // En el Super Rugby Américas hay tres contratos y se cobran jugando o no: el tercio de arriba del plantel, el más alto.
        if (sra) { const at = l.filter((v) => v > ovr(p)).length / Math.max(1, l.length); return ((t?.mes ?? redondo((at < 1 / 3 ? CONTRATOS_SRA[2] : at < 2 / 3 ? CONTRATOS_SRA[1] : CONTRATOS_SRA[0]) * alza)) * 12) / FECHAS / k; }
        return Math.min(tope, unit * (tope < Infinity ? 0.4 : 1) * by(p.esp === 'navidad' ? 0 : ovr(p) - base) * (t?.x ?? 1)) * (plays ? 1 : 0.25);
    };
}
/** Si juega en el Super Rugby Américas, con sus tres contratos. */
export const enSra = (c: Career): boolean => !!c.real && c.real.tiers[c.div]?.id === 'sra' && conContrato(c);
/** A cuántos dólares equivale un crédito en la liga del club: así el sueldo promedio es el de la realidad. Lo que una liga crece con los años se nota aparte. */
export function porCredito(c: Career): number {
    if (c.sport !== 'rugby' || !c.real || c.ut) return 100;
    if (!conContrato(c) || !enSerio(c)) return AMATEUR;
    const id = c.real.tiers[c.div]?.id ?? '', l = ligaMia(c), q = leagueById(c.sport, id), nivel = q ? baseDe(c.sport, q) : 70;
    return (mediaDe(id, nivel) * minSquad(c.sport)) / (0.45 * FECHAS * (80 + rung(c) * 40) * (l ? plataDe(baseDe(c.sport, l), true) : 1));
}
/** Lo que puede gastar el club en sueldos por año, en dólares. Null donde no hay tope. */
export function topeDe(c: Career): number | null {
    const sal = ligaSal(c); if (!sal || !c.real) return null;
    const id = c.real.tiers[c.div]?.id ?? '', q = leagueById(c.sport, id); return topeAnual(mediaDe(id, q ? baseDe(c.sport, q) : 70), minSquad(c.sport), c.rk, sal);
}
/** Lo que cuesta el plantel por año, en dólares. Los prestados y los de la reserva también cuentan. */
export function planillaDe(c: Career): number { const pay = payer(c), n = minSquad(c.sport) + 3; return Math.round(c.squad.reduce((v, p, i) => v + pay(p, i < n), 0) * FECHAS * porCredito(c)); }
/** El sueldo promedio de la liga, por mes: por menos de eso se puede fichar aunque el plantel ya pase el tope. */
export function promedioDe(c: Career): number { const id = c.real?.tiers[c.div]?.id ?? '', q = leagueById(c.sport, id); return redondo((mediaDe(id, q ? baseDe(c.sport, q) : 70) * alzaDe(c)) / 12); }
/** Lo que cobra por mes, en dólares. */
export const sueldoMes = (c: Career, p: Player, plays = true, t?: { x?: number; mes?: number }): number => redondo((payer(c)(p, plays, t) * FECHAS * porCredito(c)) / 12);
/** Si lo lleva una de las selecciones que les pagan un extra a los del Super Rugby Américas: cuántos partidos, cuántos de titular y lo que cobra por mes. */
export function citado(c: Career, p: Player): { nombre: string; pj: number; tit: number; usd: number } | null {
    const land = p.from ?? c.real?.land ?? '', nombre = SELECCION[land]; if (!nombre || !c.real || c.gender !== 'm') return null;
    const by = nivelSeleccion(p, land); if (by < -2 || !puedeIr(p, land, c.real.land, c.real.reglas)) return null;
    const rng = createRng(hashSeed(`seleccion:${openSeed(c)}:${c.season}:${nameOf(p)}`)), pj = clamp(Math.round(4 + by + rng.float(-2, 2)), 2, 10), tit = clamp(Math.round(pj * (0.25 + by * 0.12) + rng.float(-1, 1)), 0, pj), [lo, hi] = PAGA_SELECCION;
    return { nombre, pj, tit, usd: Math.round((lo + (hi - lo) * ((pj + tit) / 20)) / 50) * 50 };
}
/** Lo que cobra, como se lee. */
export function cobra(c: Career, p: Player): string {
    if (!c.real || c.sport !== 'rugby' || !conContrato(c)) return wageText(salaryOf(c, p));
    const v = sueldoMes(c, p); return enSra(c) ? `Cobra ${v} dólares por mes.` : `Cobra ${v} dólares por mes si juega y ${sueldoMes(c, p, false)} dólares en la reserva.`;
}
/** Lo fijo que pone el patrocinador en cada fecha, adentro de lo que entra. */
export function fijoSponsor(c: Career): number {
    if (!c.sponsor || !c.real || !conContrato(c) || !enSerio(c)) return 0;
    return Math.round(purse(c) * ((SPONSORS[c.real.tiers[c.div]?.id ?? ''] ?? 0.35) * 1.65 - 0.3));
}
/** Los sueldos nunca pasan de esta parte de lo que mueve una fecha: que toque una figura no puede fundir al club. */
export const WAGE_CAP = 0.8;
/** Los sueldos del plantel por fecha jugada: un plantel mejor que la división cuesta cada vez más, hasta el tope. En Mi Club nadie cobra. */
export function wages(c: Career): number {
    if (c.ut) return 0;
    const pay = payer(c), n = minSquad(c.sport) + 3;
    return Math.min(Math.round(purse(c) * WAGE_CAP), Math.round(c.squad.reduce((v, p, i) => v + pay(p, i < n), 0)));
}
/** Lo que cobra uno por partido, si juega y si queda en la reserva. */
export const salaryOf = (c: Career, p: Player): { plays: number; rests: number } => { const pay = payer(c), n = (v: number) => Math.max(1, Math.round(v)); return { plays: n(pay(p, true)), rests: n(pay(p, false)) }; };
/** Mantener las instalaciones: lo básico es gratis, lo de elite se paga en cada fecha. */
export const upkeep = (c: Career) => (c.ut ? 0 : 1) * Math.round(purse(c) * (0.04 * Math.max(0, Object.values(c.fac).reduce((a, b) => a + b, 0) - 9) + 0.01 * kept(c.works)));
/** Todo lo que se va por partido. */
export const bills = (c: Career) => wages(c) + upkeep(c) + staffCost(c.staff, purse(c));
/** Lo que deja la gente en un partido de local. En una cancha prestada, nada. */
const gate = (c: Career) => (lentOut(c) ? 0 : (c.fac.estadio * (24 + rung(c) * 6) + stands(c.works) * purse(c) * 0.05) * crowd(c.fans));
const duesOf = (c: Career) => Math.round(purse(c) * 0.06 * c.works.sede);
/** Más o menos lo que entra por partido: a mitad de camino entre ganar y perder, y entre local y visitante. */
/** En Mi Club el dueño es el usuario: no hay jefatura que lo evalúe, le recorte ni lo eche. */
const presupuesto = (c: Career) => (c.ut ? 1 : budgetOf(c.trust));
export const takings = (c: Career) => Math.round((purse(c) * ((paga(c).win + paga(c).loss) / 2) + gate(c) / 2) * presupuesto(c) + (c.sponsor?.kind === 'fijo' ? c.sponsor.pay : c.sponsor?.kind === 'victoria' ? c.sponsor.pay / 2 : 0)) + duesOf(c);
/** El nivel con el que el equipo llega a jugar: los cansados rinden menos, igual que en la cancha. */
export function freshLevel(c: Career): number {
    const slots = slotsOf(c.sport, c.tactics.formation);
    return slots.reduce((v, s, i) => v + (ovrAt(c.squad[i], s.pos) + loyalty(c.files[c.squad[i].id])) * (1 - (100 - c.squad[i].energy) * 0.0016), 0) / slots.length;
}
/** El marcador de un partido abandonado. En rugby son cuatro tries: perder por poco no puede dar bonus. */
export const FORFEIT: Record<Sport, number> = { hockey: 3, rugby: 28 };
/** Anota que empezó el partido, antes de entrar a la cancha. */
export const begin = (c: Career): Career => (nextMatch(c) ? { ...c, live: true } : c);
/** Cierra como perdido el partido que se empezó y no se terminó. */
export function forfeit(c: Career): Career {
    const n = nextMatch(c);
    if (!c.live || !n) return { ...c, live: false };
    const home = n.h === ME, pts = FORFEIT[c.sport], t = c.sport === 'rugby' ? 4 : 0;
    const result: Result = { h: n.h, a: n.a, hs: home ? 0 : pts, as: home ? pts : 0, ht: home ? 0 : t, at: home ? t : 0 };
    if (n.knockout) result.w = home ? 1 : 0;
    const o = advance(c, { result, ids: [], goals: {}, forfeit: true });
    o.news.unshift(`Dejaste el partido sin terminar: derrota 0-${pts}.`);
    return o;
}
/** Los cambios de un partido simulado: salen los más cansados, pero no siempre los mismos, y entra el de su puesto. No mira los puntajes: esos informan y no cambian lo que pasa. */
function rotate(c: Career, relevos: Relevo[]): Record<string, number> {
    const S = once(c), slots = slotsOf(c.sport, c.tactics.formation), mins: Record<string, number> = Object.fromEntries(c.squad.slice(0, S).map((p) => [p.id, 1]));
    const bench = c.squad.slice(S, S + (c.sport === 'rugby' ? 8 : 5)).filter((p) => !p.inj), queda = (i: number) => { const p = c.squad[i]; return p.energy + p.sk.res * 0.3 - (c.sport === 'rugby' && ['PI', 'HO'].includes(slots[i].pos) ? 3 : 0) + hashSeed(`cambio:${c.season}:${c.day}:${p.id}`) % 13; };
    for (const i of slots.map((_, k) => k).filter((k) => slots[k].pos !== 'AR').sort((a, b) => queda(a) - queda(b) || a - b)) {
        const own = bench.findIndex((p) => p.pos === slots[i].pos), k = own >= 0 ? own : bench.findIndex((p) => juegaDe(p, slots[i].pos)); if (k < 0) continue;
        const entra = bench.splice(k, 1)[0].id; mins[c.squad[i].id] = 1 - ENTRA; mins[entra] = ENTRA; relevos.push([c.squad[i].id, entra]);
    }
    return mins;
}
/** Las puntuaciones de un partido propio simulado, de los dos clubes. `c`: la carrera antes de jugarlo. */
export const puntosSimulados = (c: Career, r: Result, relevos: Relevo[] = []) => puntosDe(c.sport, r, [teamFor(c, r.h), teamFor(c, r.a)], c.open?.seed ?? 0, r.h === ME ? [relevos, []] : [[], relevos]);
export function simulateMine(c: Career): { played: Played; rng: number } {
    const n = nextMatch(c)!, plus = derbyOf(c) === n.rival ? CLASICO_PLUS / (amateurs(c) ? LOCAL_STEP : 1) : 0;
    const at = (id: string) => (id === ME ? freshLevel(c) : facing(c, id) + plus);
    const rng = rngFromState(c.rng), result = quick(c.sport, n.h, n.a, at(n.h), at(n.a), rng, n.knockout);
    const goals: Record<string, number> = {};
    const mine = n.h === ME, k = c.sport === 'rugby' ? (mine ? result.ht : result.at) : mine ? result.hs : result.as;
    const slots = slotsOf(c.sport, c.tactics.formation), idx = slots.map((_, i) => i);
    for (let i = 0; i < k; i++) { const id = c.squad[rng.weighted(idx, (q) => SCORES[slots[q].pos] ?? 0.8)].id; goals[id] = (goals[id] ?? 0) + 1; }
    const sheet = shareOut(c.sport, teamFor(c, ME), mine ? result.hs : result.as, k, rng, goals); result.sc = mine ? [sheet, null] : [null, sheet];
    const relevos: Relevo[] = [], mins = rotate(c, relevos), his = mine ? result.as : result.hs, old = c.ex.find((q) => q.club === n.rival), note = old && his > 0 && rng.chance(0.3) ? `${nameOf(old.p)} le anotó a su ex club.` : undefined;
    // Qué hizo cada uno y su puntaje: no gasta los sorteos de la carrera ni cambia el resultado.
    const suyos = puntosSimulados(c, result, relevos)[mine ? 0 : 1], notas = Object.fromEntries(suyos.flatMap((q) => (q.nota === null ? [] : [[q.id, q.nota] as const])));
    result.nu = tallySide(Object.fromEntries(suyos.map((q) => [q.id, q.q])), mine ? 0 : 1);
    return { played: { result, ids: Object.keys(mins).sort(), mins, goals, notas, relevos, ...(note ? { note } : {}) }, rng: rng.state };
}

/** Hasta cuándo esperan los patrocinadores. */
export const SPONSOR_DAYS = 3;
/* ---------- el cansancio ---------- */
/** Lo que gasta un partido entero: el que tiene resistencia lo siente menos. */
const effort = (c: Career, p: Player) => 28 - p.sk.res * 0.12 - c.staff.fisico * 1.5;
/** Lo que recupera entre fechas. Los partidos del año pesan: después de diez enteros, cada vez vuelve menos. */
const recover = (c: Career, p: Player, year = p.min ?? 0) => 16 + (c.fac.medico - 1) * 1.2 + c.works.cancha + (c.works.cesped ?? 0) * 0.6 - Math.min(5, Math.max(0, year - 10) * 0.35) * (1 - p.sk.res / 130);
/** Cuántos partidos enteros seguidos aguanta con más del 80% de energía, descansado y al ritmo que lleva este año. Doce es todo el año. */
export function stamina(c: Career, p: Player): number {
    let e = 100, n = 0;
    while (e > 80 && n < 12) { n++; e = Math.min(100, Math.round(e - effort(c, p) + recover(c, p, (p.min ?? 0) + n))); }
    return n;
}

/* ---------- las dos etapas del NOA ---------- */
/** El orden final de los torneos de la etapa que se juega. */
function noaOrders(c: Career, from: number): string[][] {
    const rest = others(c, true);
    return [0, 1, 2, 3].map((i) => (i + from === c.div ? standings(c) : rest.find((t) => t.group === 'tuya' && t.tier === i + from)?.rows ?? []).map((r) => r.id));
}
/** Terminan el Anual, la Liga Norte Grande y el Desarrollo: se arma el Regional. */
function nextStage(c: Career) {
    const n = c.real!.noa!, o = noaOrders(c, 4), pos = o[c.div - 4].indexOf(ME) + 1, was = divisionName(c.div, c);
    if (pos === 1 && !hasPlayoffs(c)) { const prize = prizeFor(c, 1); crown(c, 'liga', was, prize); c.credits += prize; c.news.push(`Ganaste el título. ${was}: ${prize} créditos.`); }
    const end = leagueRec(c); c.done = [...(c.done ?? []), end]; if (!hasPlayoffs(c)) tell(c, end);
    n.first = { divs: c.divs.slice(4), div: c.div, pos, cup: c.cup.out ?? 'No jugó', results: c.results, ko: c.cup.ko ?? [], cal: c.cal };
    const lot = createRng(hashSeed(`regional:${openSeed(c)}`)); n.stage = 2; c.divs = [...regional(n, o).map((d) => shuffle(d, lot)), [], [], [], []]; c.div = c.divs.findIndex((d) => d.includes(ME)); c.results = []; c.day = 0;
    c.cup = { size: titleCut(c), pairs: [], results: [], out: null };
    c.cal = [...rounds(c).map((_, i) => ({ k: 'liga' as const, n: i })), ...Array.from({ length: Math.ceil(Math.log2(Math.max(1, titleCut(c)))) }, (_, i) => ({ k: 'copa' as const, n: i })), ...[0, 1, 2].map((i) => ({ k: 'reclas' as const, n: i }))];
    // Entre un torneo y otro hay un par de semanas para descansar.
    for (const p of c.squad) p.energy = clamp(p.energy + 20, 0, 100);
    const goal = c.goals.find((g) => g.kind === 'puesto'); if (c.dt) { const [, ...l] = c.goals; pedir(c); c.goals = [c.goals[0], ...l]; } else if (goal) goal.n = clamp(strength(c) - 1, 1, 8);
    c.news.push(`Ahora empieza el ${divisionName(c.div, c)}: terminaste ${pos}º en ${/^Liga/.test(was) ? 'la' : 'el'} ${was}.`);
}
/** Arma la reclasificación. Si el club no está, se juega sola y el año termina. */
function openRe(c: Career, rng: Rng) {
    const n = c.real!.noa!, o = noaOrders(c, 0); n.re = { ids: reIds(o[0], o[1]), results: [] };
    if (n.re.ids.includes(ME)) { c.news.push('Jugás la reclasificación: cuatro clubes, todos contra todos. Los dos primeros le dan a su zona un lugar en el Regional A.'); return; }
    for (const [h, a] of fixture(n.re.ids, false).flat()) n.re.results.push(quick(c.sport, h, a, levelOf(c, h), levelOf(c, a), rng));
    c.cal = c.cal.slice(0, c.day);
}
/** Quién juega qué el año que viene. */
function noaNext(c: Career) {
    const cup = c.div === 2 ? c.cup.ko?.at(-1)?.[0] : undefined;
    return following(c.real!.noa!, noaOrders(c, 0), cup ? winnerOf(cup) : others(c, true).find((t) => t.group === 'tuya' && t.tier === 2)?.champion ?? undefined);
}

/** Avanza una fecha. Con `played` null, el club no jugaba. */
export function advance(prev: Career, played: Played | null): Career {
    const noPueden = new Set(prev.squad.filter((p) => p.inj > 0 || p.sel).map((p) => p.id));
    const c = copy(prev), rng = rngFromState(c.rng), d = c.cal[c.day], S = once(c), league = d?.k === 'liga' || d?.k === 'reclas' || (d?.k === 'conti' && d.n < GROUP_DAYS) || (esTurno(d?.k) && !!c[d.k] && d.n < groupDays(c[d.k]!)), noa = c.real?.noa;
    if (!d) return prev;
    c.news = []; c.live = false; delete c.cierre; if (c.am) delete c.am.aviso;
    // Una copa empezada antes de que tuviera el cuadro entero.
    if (c.champs && !c.champs.ramas) c.champs.ramas = ramasDe(c, extraLeague(c), campeonesDe(c));
    const rival = nextMatch(prev)?.rival, derby = derbyOf(c);
    if (c.bid) { const b = c.bid; c.bid = null; refuse(c, b, rng); }
    stepEyes(c);
    const list = d.k === 'liga' ? rounds(c)[d.n] : d.k === 'copa' ? c.cup.pairs : esTurno(d.k) ? (c[d.k] ? comunGames(c[d.k]!, d.n) : []) : d.k === 'ascenso' ? c.asc?.pairs ?? [] : d.k === 'conti' ? contiGames(c.conti!, d.n) : d.k === 'reclas' ? fixture(noa?.re?.ids ?? [], false)[d.n] ?? [] : [];
    const day = list.map(([h, a]) => (played && (h === ME || a === ME) ? played.result : quick(c.sport, h, a, levelOf(c, h) - thin(c, h), levelOf(c, a) - thin(c, a), rng, !league)));
    if (d.k === 'copa') c.cup.ko = [...(c.cup.ko ?? (c.cup.results.length ? [c.cup.results] : [])), day];
    if (d.k === 'liga') sieteFecha(c, d.n);
    if (d.k === 'liga') {
        const held = shieldOf(c)?.now;
        c.results.push(...day);
        if (played) onShield(c, held, played.result);
        // La Copa Continental se juega igual, aunque el club no esté.
        if (c.conti && !inConti(c.conti, ME)) for (let n = 0; n < CONTI_DAYS; n++) if (contiAt(n, rounds(c).length) === d.n) {
            const q = c.conti, lot = createRng(hashSeed(`continental:${openSeed(c)}:${n}`)), lv = (id: string) => levelOf(c, id);
            afterConti(c, n, contiGames(q, n).map(([h, a]) => quick(c.sport, h, a, lv(h), lv(a), lot, n >= GROUP_DAYS)), null);
        }
        // Sin lugar en la segunda rueda, lo que queda se juega sin el club.
        if (siguenEn(c) && d.n === fixture(leagueOf(c), false).length - 1) {
            const l = rounds(c).slice(d.n + 1);
            if (!l.flat().some((p) => p.includes(ME))) { for (const [h, a] of l.flat()) c.results.push(quick(c.sport, h, a, levelOf(c, h), levelOf(c, a), rng)); c.cal = c.cal.filter((q, i) => i <= c.day || q.k !== 'liga'); c.news.push(`No entraste entre los ${HOW_MANY[siguenEn(c)] ?? siguenEn(c)} que siguen jugando.`); }
        }
        // Terminó la fase regular: se arma el cuadro.
        if (c.real && (!c.cal.slice(c.day + 1).some((q) => q.k === 'liga') || (!c.ape && d.n === aperturaDe(c) - 1)) && hasPlayoffs(c)) openTitle(c);
        if ((isReg(c, c.div) || porMundial(c)) && !c.cal.slice(c.day + 1).some((q) => q.k === 'liga')) openAscenso(c);
    }
    else if (d.k === 'reclas') {
        if (noa?.re) { noa.re.results.push(...day); if (d.n === 2) c.news.push(reTable(noa).slice(0, 2).includes(ME) ? 'Ganaste un lugar en el Regional A para tu zona.' : 'Tu zona no se quedó con el lugar en el Regional A.'); }
    }
    else if (d.k === 'campeones') {
        if (played && c.champs) {
            const win = winnerOf(played.result) === ME; c.champs.log = [...(c.champs.log ?? []), cupStep(played.result, ME, extraRound(c, d.n), (id) => who(c, id))];
            const day = groupDay(c.champs, d.n), g = c.champs.grp;
            if (c.real && [...Object.values(SIDE_NAME), ...Object.values(EURO_NAME)].includes(c.champs.name ?? '')) { const q = c.real.copas ?? { won: 0, lost: 0 }, v = c.champs.laps && day >= 0 ? 0.5 : 1; c.real.copas = { won: q.won + Number(win) * v, lost: q.lost + Number(!win) * v }; }
            if (g && day >= 0) {
                for (const [h, a] of grupoFechas(c.champs)[day]) g.results.push(h === ME || a === ME ? played.result : quick(c.sport, h, a, levelOf(c, h), levelOf(c, a), rng));
                const rows = table(c.sport, g.ids, g.results), at = rows.findIndex((r) => r.id === ME) + 1, even = played.result.hs === played.result.as;
                if (win || even) c.credits += purse(c) * (win ? 1 : 0.5);
                if (day < grupoDias(c.champs) - 1) c.news.push(`${win ? 'Ganaste' : even ? 'Empataste' : 'Perdiste'} en el grupo. ${extraName(c)}: vas ${at}.º.`);
                else if (at <= 2) c.news.push(`Pasaste el grupo: ${at}.º. ${extraName(c)}: siguen los octavos de final.`);
                else { c.champs.out = GROUP; c.news.push(`Terminaste ${at}.º en el grupo. ${extraName(c)}: quedaste afuera.`); endExtra(c, d.n, played.result, finalDay(c), rows[0].id); }
            }
            else if (!win) { c.champs.out = extraRound(c, d.n); c.news.push(`Quedaste afuera. ${extraName(c)}: ${extraRound(c, d.n).toLowerCase()}.`); endExtra(c, d.n, played.result, finalDay(c)); onward(c, false, rng); }
            else if (d.n === c.champs.rivals.length - 1) { const prize = c.real ? purse(c) * 12 : 4000; crown(c, 'campeones', extraName(c), prize, played); endExtra(c, d.n, played.result); c.champs.out = 'Campeón'; c.credits += prize; c.fans = clamp(c.fans + 20, 0, 100); c.news.push(c.real ? `Ganaste el título. ${extraName(c)}: ${prize} créditos.` : 'Campeón de campeones: 4000 créditos.');
                onward(c, true, rng);
            }
            else { const prize = c.real ? purse(c) * 2 : 800; c.credits += prize; c.news.push(`Pasaste de ronda. ${extraName(c)}: ${prize} créditos.`); }
        }
    }
    else if (d.k === 'conti') afterConti(c, d.n, day, played);
    else if (d.k === 'ascenso') afterAscenso(c, day, played);
    else if (esTurno(d.k)) {
        const l = c[d.k], title = sharedName(c, d.k), pay = c.real ? purse(c) : 80, prize = c.real ? purse(c) * (d.k === 'inter' ? 6 : 5) : 800, days = l ? groupDays(l) : 0;
        if (l && d.n < days) {
            stepComun(c.sport, l, d.n, day);
            if (d.n === days - 1) {
                if (l.pairs.flat().includes(ME)) { c.run.cup++; c.credits += pay; c.news.push(`Pasaste de ronda. ${title}: ${pay} créditos.`); }
                else { l.out = IN_GROUPS; c.news.push(`Quedaste afuera de la ${title}: ${IN_GROUPS.toLowerCase()}.`); }
            }
        }
        else if (l?.pairs.length) {
            const name = localRound(c, d.k), next = l; stepComun(c.sport, l, d.n, day);
            if (played && winnerOf(played.result) !== ME) { l.out = name; c.news.push(`Quedaste afuera de la ${title}: ${name.toLowerCase()}.`); }
            else if (played && next.pairs.length) { c.run.cup++; c.credits += pay; c.news.push(`Pasaste de ronda. ${title}: ${pay} créditos.`); }
            else if (played) { crown(c, 'copa', title, prize, played); l.out = 'Campeón'; c.run.cup++; c.credits += prize; c.fans = clamp(c.fans + 8, 0, 100); c.news.push(`Ganaste la ${title}: ${prize} créditos.`); }
            tell(c, sharedRec(c, d.k));
        }
    }
    else if (c.real) {
        const name = cupRound(c), won = day.map(winnerOf), left = c.cup.byes?.length ? c.cup.byes.flatMap((id, i) => [id, won[i]]) : won;
        c.cup.results = day; delete c.cup.byes; c.cup.pairs = left.length > 1 ? pair(left) : [];
        if (played && !left.includes(ME)) { c.cup.out = name; c.news.push(`Quedaste afuera del título: ${name.toLowerCase()}.`); }
        else if (played && left.length > 1) c.news.push(left.length === 2 ? 'Estás en la final.' : left.length === 4 ? 'Estás en la semifinal.' : 'Estás en los cuartos de final.');
        if (left.length === 1) {
            // Donde el primero ya era campeón, estos playoffs dan el otro lugar para subir y no el título.
            if (desdeDe(c)) { if (left[0] === ME) { const pay = purse(c) * 2; c.cup.out = 'Ascenso'; c.credits += pay; c.fans = clamp(c.fans + 10, 0, 100); } c.news.push(`${clubOf(c, left[0]).name} ganó los playoffs y asciende a ${divisionName(c.real.tiers[c.div].up, c)}.`); }
            else { const torneo = torneoHoy(c), titulo = torneo ? `${divisionName(c.div, c)}: ${torneo}` : divisionName(c.div, c); if (left[0] === ME) { c.cup.out = 'Campeón'; const prize = prizeFor(c, 1); crown(c, 'liga', titulo, prize, played!); c.credits += prize; c.fans = clamp(c.fans + 12, 0, 100); } c.news.push(`${clubOf(c, left[0]).name} es el campeón. ${titulo}.`); }
            if (torneoHoy(c) === 'Apertura') cierraApertura(c, left[0]); else tell(c, leagueRec(c), true);
        }
    }
    else {
        const name = roundName(c.cup.pairs.length * 2), left = day.map(winnerOf);
        c.cup.results = day;
        if (played && !left.includes(ME)) { c.cup.out = name; c.news.push(`Quedaste afuera de la ${cupName(c)}: ${name.toLowerCase()}.`); }
        if (left.length === 1) {
            if (left[0] === ME) { crown(c, 'copa', cupName(c), 1200, played!); c.fans = clamp(c.fans + 12, 0, 100); c.run.cup++; c.cup.out = 'Campeón'; c.credits += 1200; c.news.push(`Ganaste la ${cupName(c)}: 1200 créditos.`); }
            c.cup.pairs = []; tell(c, openCupRec(c));
        } else {
            c.cup.pairs = pair(left);
            if (played && left.includes(ME)) { c.run.cup++; c.credits += 120; c.news.push(`Pasaste de ronda en la ${cupName(c)}: 120 créditos.`); }
        }
    }
    if (played) {
        const r = played.result, home = r.h === ME, my = home ? r.hs : r.as, his = home ? r.as : r.hs;
        const won = my > his || (!league && winnerOf(r) === ME);
        const k = DIFFICULTY_PAY[played.difficulty ?? 'normal'], cost = bills(c);
        const pay = played.forfeit ? 0 : Math.round((purse(c) * (won ? paga(c).win : my === his ? paga(c).draw : paga(c).loss) + (home ? gate(c) : 0)) * k * presupuesto(c)), fijo = played.forfeit ? 0 : Math.min(pay, fijoSponsor(c));
        const ad = !c.sponsor || played.forfeit || c.sponsor.kind === 'meta' || (c.sponsor.kind === 'victoria' && !won) ? 0 : c.sponsor.pay;
        const pts = played.forfeit || c.ut ? 0 : 4 + c.fac.entrenamiento * 2 + c.works.cancha + (won ? 2 : 0), dues = duesOf(c);
        c.credits += pay + ad + dues - cost; c.points += pts;
        c.news.push(`${c.ut ? `Entraron ${pay} créditos${cost ? ` y se fueron ${cost} en el cuerpo técnico` : ''}.` : `Entraron ${pay - fijo} créditos y se fueron ${cost} créditos en ${c.am ? 'gastos del plantel' : 'sueldos'} y mantenimiento.`}${ad + fijo ? ` ${c.sponsor!.name} puso ${ad + fijo} créditos.` : ''}${dues ? ` Los socios dejaron ${dues} créditos.` : ''}${pts ? ` Sumaste ${pts} puntos de entrenamiento.` : ''}`);
        if (c.credits < 0) c.news.push(`El club debe ${-c.credits} créditos. Hasta que no los cubras, no podés ${c.am ? 'hacer obras' : 'fichar'}.`);
        if (played.note) c.news.push(played.note);
        if (rival && !isForeign(rival)) {
            const h = c.h2h[rival] ?? [0, 0, 0]; h[won ? 0 : my === his ? 1 : 2]++; c.h2h[rival] = h; if (!played.forfeit) saldar(c, prev, rival, my - his, won);
            if (rival === derby && my !== his) { c.fans = clamp(c.fans + (won ? 6 : -6), 0, 100); c.news.push(`${won ? 'Ganaste' : 'Perdiste'} el clásico. En el historial van ${h[0]} a ${h[2]}${h[1] ? `, con ${h[1]} ${h[1] === 1 ? 'empate' : 'empates'}` : ''}.`); }
        }
        // Cuanto más contenta, más pide: llenar la cancha cuesta y perder ahí se paga doble.
        const spoilt = c.fans >= 70;
        c.fans = clamp(c.fans + (played.forfeit ? -8 : won ? (c.fans >= 85 ? 1 : (home ? 3 : 2) - (spoilt ? 1 : 0)) : my === his ? (spoilt ? -1 : 0) : (home ? -3 : -1) * (spoilt ? 2 : 1)), 0, 100);
        // La relación también se mueve de a poco: ganarle a uno mejor suma y perder con uno bastante peor resta.
        if (c.dt && c.dt.modo !== 'libre' && !c.dt.fuera && conContrato(c) && rival && my !== his) { const by = levelOf(c, rival) - levelOf(c, ME); c.trust = clamp(c.trust + (won ? (by > 0 ? 1 : 0) : by < -3 ? -1 : 0), 0, 100); }
        c.run.wins += won ? 1 : 0; c.run.streak = won ? c.run.streak + 1 : 0; c.run.best = Math.max(c.run.best, c.run.streak);
        c.run.scored += c.sport === 'rugby' ? (home ? r.ht : r.at) : my;
        const young = c.squad.filter((p, i) => i < S && p.age <= 21 && played.ids.includes(p.id)).length;
        c.run.young += young;
        // El desafío de la semana: solo lo que se juega a mano. Una semana vieja no cuenta: el reloj no vuelve atrás.
        if (played.week !== undefined && played.difficulty && !played.forfeit && played.week >= c.week.id) {
            if (played.week > c.week.id) c.week = { id: played.week, n: 0, done: false, paid: c.week.paid ?? 0 };
            const w = weeklyOf(c.sport, played.week), hecho = { won, my, his, scored: c.sport === 'rugby' ? (home ? r.ht : r.at) : my, young, hard: played.difficulty === 'dificil' || played.difficulty === 'leyenda' || played.difficulty === 'extremo' };
            // En Mi Club son tres, y cada uno que se cumple deja una mejora.
            if (c.ut) {
                const van = llevan(c.week); let gana = 0;
                objetivosOf(c.sport, played.week).forEach((q, k) => { const n = Math.min(q.n, van[k] + stepOf(q, c.sport, hecho)); if (van[k] < q.n && n >= q.n && !(k === 0 && c.week.done)) { gana++; c.ut!.mej = [...(c.ut!.mej ?? []), sortear(`${openSeed(c)}:semana:${played.week}:${k}`, c.fac.entrenamiento)]; } if (k === 1) c.week.n2 = n; if (k === 2) c.week.n3 = n; });
                if (gana) c.news.push(gana === 1 ? 'Objetivo de la semana cumplido: ganaste una mejora.' : `Objetivos de la semana cumplidos: ganaste ${gana} mejoras.`);
            }
            if (!c.week.done) {
                c.week.n = Math.min(w.n, c.week.n + stepOf(w, c.sport, hecho));
                if (c.week.n >= w.n) {
                    const prize = weekPrize(c, w.pay), full = (c.week.paid ?? 0) >= WEEK_PRIZES; c.week.done = true; c.weeks++; if (!c.ut) c.points += w.points;
                    // En Mi Club no hay puntos de entrenamiento: después de los primeros, un sobre de bronce.
                    if (full && c.ut) { gift(c, 'base', 'por el desafío'); c.news.push('Desafío de la semana cumplido.'); }
                    else if (full) c.news.push(`Desafío de la semana cumplido: ${w.points} puntos de entrenamiento.`);
                    else { c.week.paid = (c.week.paid ?? 0) + 1; c.credits += prize; gift(c, 'desafio', 'por el desafío'); c.news.push(`Desafío de la semana cumplido: ${prize} créditos${c.ut ? '' : ` y ${w.points} puntos de entrenamiento`}.`); }
                }
            }
        }
        const hojas = played.planilla && Object.keys(played.planilla).length ? played.planilla : null;
        if (hojas && !r.nu) r.nu = tallyOf(hojas, r, ME);
        stepFigura(c, played, won);
        const antes = suyos(c); let mejor: { n: number; name: string; g: number } | null = null;
        for (const p of c.squad) {
            p.goals += played.goals[p.id] ?? 0;
            if (!played.ids.includes(p.id)) continue;
            p.pj++;
            const b = c.files[p.id]; if (hojas && b) { b.yr = sumar(b.yr, hojas[p.id]); b.st = sumar(b.st, hojas[p.id]); }
            const g = played.goals[p.id] ?? 0, nota = b ? played.notas?.[p.id] ?? null : null;
            if (nota !== null) { b.ul = anotarPuntaje(b.ul, nota); if (hojas && nota > (mejor?.n ?? 0)) mejor = { n: nota, name: nameOf(p), g }; }
            if (played.injured?.includes(p.id) || rng.chance((0.012 + (100 - p.energy) * 0.0006) * (played.mins?.[p.id] ?? 1))) {
                const golpe = rng.int(1, 6), largo = golpe === 6 && !c.ut ? createRng(hashSeed(`lesion:${c.season}:${c.day}:${p.id}`)).int(7, 14) : golpe, out = Math.max(1, Math.round(largo * (1 - 0.13 * (c.fac.medico - 1))));
                p.inj = out + 1; delete p.ban; if (b) b.les = out;
                c.news.push(`${nameOf(p)} se lesionó: ${out} ${out === 1 ? 'fecha' : 'fechas'} afuera.`);
            }
            const ban = played.bans?.[p.id] ?? 0;
            if (ban >= p.inj && ban > 0) {
                p.inj = ban + 1; p.ban = true;
                c.news.push(`${nameOf(p)} vio la roja: ${ban} ${ban === 1 ? 'fecha' : 'fechas'} de suspensión.`);
            }
            const share = played.mins?.[p.id] ?? 1; p.min = Math.round(((p.min ?? 0) + share) * 100) / 100;
            p.energy = clamp(p.energy - share * effort(c, p), 20, 100);
            if (c.staff.formador && !c.ut && p.age <= 21 && ovrIn(p.sk, p.pos) < p.pot && rng.chance(c.staff.formador * 0.04)) { grow(p, 1, roof(c)); c.news.push(`${nameOf(p)} dio un paso adelante: ${shownIn(c)(ovr(p))} de valoración.`); }
        }
        // Lo que se rompió hoy va primero entre las noticias.
        if (!played.forfeit) c.news.unshift(...pasaron(c.sport, antes, suyos(c)), ...anotarRecords((c.rec ??= {}), c.sport, { season: c.season, racha: c.run.streak, my, his, rival: rival ? clubOf(c, rival).name : 'el rival', squad: c.squad, mejor }));
        else if (c.rec) delete c.rec.van;
    }
    for (const p of c.squad) { p.energy = clamp(Math.round(p.energy + recover(c, p)), 0, 100); if (p.inj > 0 && p.sel !== SRA && p.sel !== SIETE && --p.inj === 0) { delete p.ban; if (p.sel) home(c, p, rng); } }
    cierraJokers(c);
    if (c.cal[c.day + 1]) release(c, rng);
    bench(c);
    if (c.site && --c.site.left <= 0) {
        const { id } = c.site; c.site = null; c.fans = clamp(c.fans + 4, 0, 100);
        if (id === 'estadio') { c.news.push(`Terminó la obra. Estadio: ${SIZES[c.fac.estadio].toLowerCase()}.`); c.fac.estadio = Math.min(MAX_LEVEL, c.fac.estadio + 1); }
        else { const w = WORKS.find((q) => q.id === id)!, n = c.works[id]; c.works[id] = Math.min(MAX_STAGE, n + 1); c.news.push(`Terminó la obra. ${w.label}: ${w.stages[n].toLowerCase()}.`); }
    }
    if (played && c.promete) cobrar(c, played);
    estudian(c, prev, !!played && !played.forfeit); c.day++; c.ask = null; ripe(c); c.inf ??= youthOf(prev); if (c.day % BET_EVERY === 0) push(c.inf);
    jornada(prev, c, played?.ids ?? []); ritmo(c); ventana(c); if (played && c.inf.auto && c.cal[c.day]) mover(c);
    if (played && !played.forfeit && !c.am && !c.ut) cuentaMinutos(c, Object.fromEntries(played.ids.map((id) => [id, played.mins?.[id] ?? 1])), noPueden);
    if (c.am && played) despues(c, played.forfeit ? {} : Object.fromEntries(played.ids.map((id) => [id, played.mins?.[id] ?? 1])), noPueden, noa?.stage === 1);
    if (c.am && c.day % BET_EVERY === 0) estiron(c);
    if (c.offers.length && c.day >= SPONSOR_DAYS) { c.offers = []; c.news.push('Los patrocinadores se cansaron de esperar. Este año jugás sin ninguno.'); }
    if (c.day % 3 === 0 && !c.am) refreshMarket(c, rng);
    if (c.cal[c.day]?.k === 'reclas' && noa && !noa.re) openRe(c, rng);
    if (c.cal[c.day]?.k === 'ascenso' && c.real && !c.asc) openPlayout(c);
    if (c.day >= c.cal.length && noa?.stage === 1) nextStage(c);
    sraTurn(c, rng); if (c.day < c.cal.length) { ponerSietes(c); bench(c); }
    if (played && c.cal[c.day]) vigilar(c);
    if (c.day >= c.cal.length) { vuelven(c); close(c, rng); }
    else if (played && c.am && c.am.vida === c.am.pj && seIria(c)) c.ask = { id: cualVida(c), pid: seIria(c)!.id };
    else if (played && llamaSiete(c)) { /* Uno pide el seven: lo demás espera. */ }
    else if (played && !played.forfeit && hablar(c, rng, played.result)) { /* Hoy hay conferencia: lo demás espera. */ }
    else if (played && !played.forfeit) {
        const sc = scene(c), open = c.threads.filter((t) => ripeNow(t, sc) && alive(t, sc)), due = open.length > 0;
        if (rng.chance(open.some((t) => t.day) ? 1 : due ? 0.5 : sc.when.includes('clasico') ? 0.5 : 0.34)) {
            c.ask = drawDilemma(rng, sc);
            if (c.ask) { const id = c.ask.id; c.asked.push(id); c.recent = [...c.recent, id].slice(-20); c.threads = c.threads.filter((t) => t.id !== id); }
        } else if (rng.chance(0.09) && !c.am && !c.ut) { const b = tempt(c, rng); if (pases(c).abierta) c.bid = b; }
    }
    const pase = avisoPases(prev, c); if (pase) c.news.push(pase);
    c.rng = rng.state;
    return c;
}
/** Abre la decisión del que quiere jugar al seven, si toca hoy. */
function llamaSiete(c: Career): boolean { const q = pideSiete(c, !!sieteEn(c)); if (!q) return false; c.ask = q; c.asked.push(q.id); return true; }
/** Pasa a uno al seven propio, o lo trae de vuelta al quince. */
export function cambiarCodigo(prev: Career, id: string): Career {
    const c = copy(prev), p = c.squad.find((q) => q.id === id), b = c.files[id]; if (!p || !b || !sieteEn(c) || sieteBlock(c, p)) return prev;
    if (b.s7?.k === 'mio') { delete b.s7; delete p.sel; p.inj = 0; b.s7n = c.season; } else if (codigoBlock(c, p)) return prev; else alSiete(c, p, 'mio');
    bench(c); return c;
}
/** Por qué no puede cambiar hoy, o null. */
export const codigoBlock = (c: Career, p: Player): string | null => sieteBlock(c, p) ?? (c.files[p.id]?.s7?.k !== 'mio' && c.squad.filter((q) => q.pos === p.pos && !q.inj && !q.sel).length <= needs(c, p.pos) ? 'Hace falta en su puesto' : null);
/** Fija la regla de convocatoria de una unión. Vale desde la próxima ventana. */
export const setRegla = (c: Career, land: string, r: Regla): Career => (c.real ? { ...c, real: { ...c.real, reglas: { ...c.real.reglas, [land]: { r, mia: 1 } } } } : c);
/** De vez en cuando una unión cambia su regla, salvo que la haya fijado el usuario. */
function cambiaRegla(c: Career) {
    const r = c.real; if (!r || c.sport !== 'rugby' || c.gender !== 'm') return; const rng = createRng(hashSeed(`reglas:${openSeed(c)}:${c.season}`));
    if (!rng.chance(0.18)) return; const u = rng.pick(UNIONES), hoy = REGLA_ORDEN.indexOf(reglaDe(r.reglas, u.land)), va = REGLA_ORDEN[clamp(hoy + (hoy === 0 ? 1 : hoy === REGLA_ORDEN.length - 1 ? -1 : rng.chance(0.5) ? 1 : -1), 0, REGLA_ORDEN.length - 1)]; if (r.reglas?.[u.land]?.mia) return;
    r.reglas = { ...r.reglas, [u.land]: { r: va } }; c.news.push(va === 'libre' ? `${u.name} cambió su regla: cita a cualquiera, juegue donde juegue.` : va === 'tres' ? `${u.name} cambió su regla: cita hasta tres que jueguen afuera.` : va === 'caps' ? `${u.name} cambió su regla: de afuera, cita a los que tengan 25 partidos.` : `${u.name} cambió su regla: cita solo a los que jueguen en su país.`);
}
const full = (p: Player) => `${p.first} ${p.last}`; // para no repetir gente; en pantalla va nameOf
export const weekPrize = (c: Career, pay: number) => Math.round((purse(c) * pay) / 10) * 10;
/** Lo que miran las decisiones para saber cuál toca. */
/** Lo que en Mi Club no se pregunta: lo que da puntos de entrenamiento, hace crecer a alguien o habla de su contrato. */
const HABLA_DE_JEFES = /dirigencia|jefatura/i;
const SIN_UT = ((): string[] => {
    const no = new Set(DILEMMAS.filter((d) => d.options.some((o) => o.out.some(({ fx }) => fx.points || (fx.own?.skills ?? 0) > 0 || (fx.own?.pot ?? 0) > 0 || fx.own?.years || fx.own?.sour || fx.own?.leave)) || HABLA_DE_JEFES.test(JSON.stringify(d))).map((d) => d.id));
    // Y lo que lleva a una de esas, como el llamado del representante.
    for (const d of DILEMMAS) if (d.options.some((o) => o.out.some(({ fx }) => fx.later && no.has(fx.later.id)))) no.add(d.id);
    return [...no].sort();
})();
function scene(c: Career) {
    const last = c.results.filter((r) => r.h === ME || r.a === ME).slice(-3), derby = derbyOf(c) ?? undefined, when: When[] = [];
    const lost = last.filter((r) => (r.h === ME ? r.hs < r.as : r.as < r.hs)).length;
    if (derby && nextMatch(c)?.rival === derby) when.push('clasico');
    if (last.length === 3 && lost === 3) when.push('mal');
    if (c.run.streak >= 3) when.push('bien');
    if (c.credits < 0) when.push('deuda');
    return { sport: c.sport, season: c.season, day: c.day, squad: c.squad, ajenos: c.squad.filter((p) => c.files[p.id]?.pr).map((p) => p.id), starters: once(c), ex: c.ex.map((q) => ({ id: q.p.id, club: q.club })), seen: [...c.asked, ...c.recent, ...(conContrato(c) ? [] : ['mejora', 'of-llamado']), ...(c.am ? ['se-va-joven', 'dt-oferta'] : []), ...(c.ut ? SIN_UT : [])], when, threads: c.am ? c.threads.filter((t) => t.id !== 'vuelve' && t.id !== 'of-oferta') : c.ut ? c.threads.filter((t) => !SIN_UT.includes(t.id)) : c.threads, derby };
}
/** De qué le pueden preguntar hoy, con lo que acaba de pasar y lo que viene. */
function momentos(c: Career, r: Result | undefined): Momento[] {
    const l: Momento[] = [], m = nextMatch(c), derby = derbyOf(c), sc = scene(c), rows = c.div >= 0 ? standings(c) : [], at = rows.findIndex((q) => q.id === ME), liga = c.cal[c.day]?.k === 'liga';
    if (m?.knockout) l.push(c.cal[c.day].k === 'copa' && c.cup.pairs.length === 1 ? 'final' : 'playoff');
    if (c.dt?.aviso && !c.dt.fuera) l.push('reto');
    if (derby && m?.rival === derby) l.push('clasico'); else if (m) { const q = cuenta(c, m.rival); if (q) l.push(q.tuya ? 'revancha' : 'espina'); }
    if (r) {
        const mio = r.h === ME ? r.hs - r.as : r.as - r.hs, vs = r.h === ME ? r.a : r.h, rugby = c.sport === 'rugby';
        if (derby && vs === derby && mio) l.push(mio > 0 ? 'clasico-si' : 'clasico-no');
        if (mio <= (rugby ? -25 : -4)) l.push('paliza'); else if (mio < 0 && mio >= (rugby ? -3 : -1)) l.push('por-poco');
    }
    if (sc.when.includes('mal')) l.push('mal'); if (sc.when.includes('bien')) l.push('bien');
    if (liga && at >= 0 && rows[at].pj >= 5) { if (!at) l.push('punta'); else if (at === rows.length - 1) l.push('fondo'); }
    return l;
}
/** La conferencia de prensa de hoy, si hay. Lo que ya estaba abierto y toca hoy va primero. */
function hablar(c: Career, rng: Rng, r: Result | undefined): boolean {
    if (c.ut) return false; // las preguntas son sobre la jefatura, y en Mi Club no hay
    const sc = scene(c); if (c.threads.some((t) => t.day && ripeNow(t, sc) && alive(t, sc))) return false;
    const l = momentos(c, r), antes = l.some((m) => m === 'final' || m === 'playoff' || m === 'clasico' || m === 'revancha' || m === 'espina'), rival = antes ? nextMatch(c)?.rival : r && (r.h === ME ? r.a : r.h);
    // La que habla del próximo rival y la que habla del que pasó no se mezclan: si las dos valen, va la del próximo.
    const ask = conferencia(rng, sc, antes ? l.filter((m) => m !== 'clasico-si' && m !== 'clasico-no') : l, rival, c.prensa); if (!ask) return false;
    c.ask = ask; c.prensa = c.day; c.asked.push(ask.id); c.recent = [...c.recent, ask.id].slice(-20);
    return true;
}
/** Prometió ganar: el partido lo confirma o se lo cobra. */
function cobrar(c: Career, played: Played) {
    delete c.promete; const r = played.result, dif = !r || played.forfeit ? -1 : r.h === ME ? r.hs - r.as : r.as - r.hs, si = dif > 0 || (!dif && !!r && !!nextMatch(c)?.knockout && winnerOf(r) === ME), q = si ? PROMESA.si : PROMESA.no;
    c.fans = clamp(c.fans + q.fans, 0, 100); c.trust = clamp(c.trust + q.trust, 0, 100);
    c.news.push(si ? 'Prometiste ganar y ganaste. La gente lo cantó hasta tarde.' : 'Prometiste ganar y no se pudo. La frase volvió a salir, ahora en contra.');
}
/** El rival se acuerda de este partido, y si había una cuenta pendiente, se salda. */
function saldar(c: Career, prev: Career, rival: string, dif: number, won: boolean) {
    const q = cuenta(prev, rival), gano = won ? 1 : dif < 0 || nextMatch(prev)?.knockout ? -1 : 0, name = clubOf(c, rival).name;
    if (q?.tuya && gano > 0) { c.fans = clamp(c.fans + REVANCHA.si.fans, 0, 100); c.trust = clamp(c.trust + REVANCHA.si.trust, 0, 100); c.news.push(`Te sacaste la espina con ${name}. La gente lo esperaba.`); }
    else if (q && !q.tuya && gano < 0) { c.fans = clamp(c.fans + REVANCHA.no.fans, 0, 100); c.news.push(`${name} se tomó revancha.`); }
    c.memo = recordar(c.memo, rival, { n: c.season, dif, gano, ko: !nextMatch(prev)?.knockout ? 0 : prev.cal[prev.day].k === 'copa' && prev.cup.pairs.length === 1 ? 2 : 1 }, prev.tactics);
}
/** Deja un título para festejar. */
function crown(c: Career, kind: Party['kind'], title: string, prize: number, played?: Played) {
    const r = played?.result, home = r?.h === ME, nth = 1 + trophies(c).filter((t) => t.kind === kind && t.label === title && t.n < c.season).length;
    const names = played ? Object.keys(played.goals).sort((a, b) => played.goals[b] - played.goals[a] || a.localeCompare(b)).slice(0, 4).flatMap((id) => { const p = c.squad.find((q) => q.id === id); return p ? [`${nameOf(p)}${played.goals[id] > 1 ? ` (${played.goals[id]})` : ''}`] : []; }) : [];
    c.party.push({ kind, title, n: c.season, prize, nth, names, ...(r ? { rival: clubOf(c, home ? r.a : r.h).name, score: home ? `${r.hs}-${r.as}` : `${r.as}-${r.hs}` } : {}) });
}
/** Suma a la vitrina un título que ya tuvo su festejo. */
export function crownless(c: Career, title: string) { if (c.closed) c.closed.cups = [...(c.closed.cups ?? []), title]; }
/* ---------- lo que queda del año ---------- */
const who = (c: Career, id: string): Who => [id, clubOf(c, id).name];
/** Anota un campeón para avisarlo. Si fue el propio club, ya tiene su pantalla. `said`: la noticia ya está escrita. */
function tell(c: Career, q: CupRec | null, said = false) {
    if (!q || q.won) return;
    c.tell = [...(c.tell ?? []), { t: q.t, w: q.w, ...(q.r ? { r: q.r, s: q.s } : {}) }]; if (!said) c.news.push(`${q.w[1]} es el campeón. ${q.t}.`);
}
const sharedRec = (c: Career, k: Turno) => { const l = c[k]; return l && !l.pairs.length ? cupRec(sharedName(c, k), l.ko, ME, (id) => who(c, id), firstName(l)) : null; };
/** Cómo se llama la primera ronda, si no entran justos en el cuadro. */
export const firstName = (l: Comun) => (!l.grp && ((l.ko.length > 3 && l.ko[0].length !== 32) || l.ko[0]?.length === 2) ? 'Primera ronda' : undefined);
const openCupRec = (c: Career) => (c.real || c.cup.pairs.length ? null : cupRec(cupName(c), c.cup.ko ?? [], ME, (id) => who(c, id)));
/** La liga que se juega: con playoffs, campeón es el que ganó la final. */
function leagueRec(c: Career): LeagueRec {
    const rows = standings(c), at = rows.findIndex((r) => r.id === ME), t = divisionName(c.div, c), row = (r: Row, i: number): LeagueRec['top'][number] => [i + 1, ...who(c, r.id), r.pts];
    const end = hasPlayoffs(c) && !desdeDe(c) ? cupRec(aperturaDe(c) ? `${t}: Clausura` : t, c.cup.ko ?? [], ME, (id) => who(c, id), titleCut(c) === 6 ? 'Cuartos de final' : undefined) : c.asc?.ko.length && !c.real && !porMundial(c) ? cupRec(c.div === c.reg ? t : leagueName(c), c.asc.ko, ME, (id) => who(c, id)) : null;
    return { ...(end ?? { t, w: who(c, rows[0].id), ...(at === 0 ? { won: 1 as const } : {}) }), top: rows.map(row).filter((_, i) => i < 5 || i === at) };
}
/** El Apertura ya tiene campeón: queda anotado y el Clausura arranca con la tabla en cero. */
function cierraApertura(c: Career, champion: string) {
    const { me: _, ...rec } = cupRec(`${divisionName(c.div, c)}: Apertura`, c.cup.ko ?? [], ME, (id) => who(c, id), titleCut(c) === 6 ? 'Cuartos de final' : undefined)!; void _;
    c.ape = { champion, out: c.cup.out, ko: c.cup.ko ?? [] }; c.done = [...(c.done ?? []), rec]; tell(c, rec, true);
    c.cup = { size: titleCut(c), pairs: [], results: [], out: null }; c.news.push('Arranca el Clausura, con la tabla en cero. La anual sigue sumando.');
}
/** Terminó la copa internacional del club. Si quedó afuera, el que lo eliminó sigue contra los rivales que faltaban, con azar propio: la carrera no se entera. */
function endExtra(c: Career, n: number, r: Result, at?: number, /** El que sigue, si no es el que ganó ese partido. */ heir?: string) {
    const q = c.champs!, rng = createRng(hashSeed(`${c.open?.seed ?? c.season}:${extraName(c)}:final`));
    let w = heir ?? winnerOf(r), end = r;
    if (w !== ME) { q.fin = []; for (const id of q.rivals.slice(n + 1)) { end = quick(c.sport, w, id, levelOf(c, w), levelOf(c, id), rng, true); q.fin.push(end); w = winnerOf(end); } }
    const rec: CupRec = { t: extraName(c), w: who(c, w), r: who(c, end.h === w ? end.a : end.h), s: scoreOf(end, w), ...(q.log ? { me: q.log } : {}), ...(w === ME ? { won: 1 } : {}) };
    c.done = [...(c.done ?? []), at === undefined ? rec : { ...rec, at }]; if (at === undefined) tell(c, rec);
}
const leagueDays = (c: Career, to: number) => c.cal.slice(0, to).filter((d) => d.k === 'liga').length;
/** Cuántas fechas de liga van a haber pasado cuando se juegue la final de la copa internacional. */
const finalDay = (c: Career) => leagueDays(c, c.cal.findLastIndex((d) => d.k === 'campeones'));
/** Llegó la fecha de la final de una copa de la que el club ya estaba afuera: recién ahora hay campeón. */
function ripe(c: Career, all = false) {
    for (const q of c.done ?? []) if (q.at !== undefined && (all || leagueDays(c, c.day) >= q.at)) { delete q.at; tell(c, q); }
}
/** Las copas de este año que ya tienen campeón. */
export const doneCups = (c: Career): CupRec[] => (c.done ?? []).filter((q) => q.at === undefined);
/** El resumen del año que terminó. */
/** Las tablas y los cuadros de la liga propia, para guardarlos. */
function fotoDe(c: Career): Foto {
    const ko = c.cup.ko ?? [], anual = standings(c);
    return sacar(aperturaDe(c) ? [...(c.ape ? [{ n: 'Apertura', rows: torneoRows(c, 'Apertura'), ko: c.ape.ko }] : []), { n: 'Clausura', rows: torneoRows(c, 'Clausura'), ko }, { n: 'Anual', rows: anual }]
        : [{ rows: anual, ...(c.real && hasPlayoffs(c) ? { ko } : {}) }, ...(!c.real && c.asc?.ko.length ? [{ n: 'Ascenso', ko: c.asc.ko }] : []), ...(!c.real && ko.length ? [{ n: cupName(c), ko }] : [])], conferences(c));
}
const yearRec = (c: Career): YearRec => ({ liga: leagueRec(c), copas: [...(c.done ?? []), porMundial(c) ? subeRec(c) : null, openCupRec(c), ...TURNOS.map((k) => sharedRec(c, k)), c.conti && inConti(c.conti, ME) ? contiRec(c) : null].filter((q) => q !== null), otros: [...(c.conti?.champion && !inConti(c.conti, ME) ? [[contiName(c), clubOf(c, c.conti.champion).name] as [string, string]] : []), ...others(c, true).flatMap((t): [string, string][] => (t.champion ? [[t.name, clubOf(c, t.champion).name]] : []))] });
/** Cómo terminó la temporada que se cerró. Las partidas de antes no lo tienen anotado, pero todavía se puede armar. */
export const closedYear = (c: Career): YearRec | null => (c.closed ? c.closed.rec ?? yearRec(c) : null);
/** Ya se avisó quiénes salieron campeones. */
export const heard = (c: Career): Career => { const o = { ...c }; delete o.tell; return o; };
/** El cambio de temporada que falta mostrar: el final del año o el comienzo del que sigue. Sale del estado: recargar no lo saltea. */
export const turnOf = (c: Career): 'fin' | 'inicio' | null => (c.closed ? (c.seen === `fin-${c.season}` ? null : 'fin') : !c.day && !c.live && (c.history.length > 0 || !!c.dt) && !c.real?.noa?.first && c.seen !== `inicio-${c.season}` ? 'inicio' : null);
export const seeTurn = (c: Career): Career => { const t = turnOf(c); return t ? { ...c, seen: `${t}-${c.season}` } : c; };
/** Vuelve a mostrar el resumen del año. */
export const reopenTurn = (c: Career): Career => { const o = { ...c }; delete o.seen; return o; };
/** Dónde se juega el año que viene. Sale de pasar de temporada de verdad: lo que se anuncia es lo que pasa. */
export function ahead(c: Career): { div: string; cup?: string } | null {
    if (!c.closed || c.dt?.fuera) return null;
    const n = nextSeason(c); return { div: leagueName(n), ...(n.champs ? { cup: extraName(n) } : {}) };
}
/** Cierra el festejo que está en pantalla. */
export const cheer = (c: Career): Career => ({ ...c, party: c.party.slice(1) });
/** Cierra las despedidas. */
export const farewell = (c: Career): Career => ({ ...c, byes: [] });
/** Los lesionados no pueden seguir de titulares. */
/** Empieza una ventana: los convocados se van y el club no se puede negar. */
function release(c: Career, rng: Rng) {
    const d = c.cal[c.day + 1], w = c.real && c.sport === 'rugby' && c.gender === 'm' && d.k === 'liga' ? windowsOf(c.real.tiers[c.div].id, rounds(c).length).find((q) => q.at === d.n) : undefined;
    if (!w) return;
    // Antes de que se vayan, el plantel se completa con los de la reserva: con menos de cuarenta no se aguanta una ventana.
    const came = fill(c, rng, homeLevel(c), PLANTEL); if (came) c.news.push(`Para completar el plantel ${came === 1 ? 'subió un jugador' : `subieron ${came} jugadores`} de la reserva.`);
    const l = calledAway(c.squad, c.real!.land, c.tactics.formation, w, c.real!.reglas);
    for (const { p, land } of l) { p.inj = WINDOW; p.sel = land; delete p.ban; }
    if (l.length) c.news.push(`Empieza ${w.name}. ${l.length === 1 ? 'Se va con su selección' : 'Se van con su selección'} por ${WINDOW} fechas: ${l.map((q) => `${nameOf(q.p)} (${q.land})`).join(', ')}.`);
}
/** Vuelve de la selección: con partidos encima, más cansado y a veces golpeado. */
function home(c: Career, p: Player, rng: Rng) {
    const n = rng.int(1, WINDOW); p.caps = (p.caps ?? 0) + n; delete p.sel; p.energy = clamp(p.energy - 22, 35, 100);
    const out = rng.chance(0.07) ? rng.int(1, 3) : 0; p.inj = out;
    c.news.push(`${nameOf(p)} volvió de su selección con ${n} ${n === 1 ? 'partido' : 'partidos'}${out ? ` y una lesión: ${out} ${out === 1 ? 'fecha' : 'fechas'} afuera` : ''}.`);
}
/** Cuántas fechas tiene una liga en el formato de siempre, antes de que le agreguen clubes o ruedas. */
function usual(id: string): number {
    const n = leagueById('rugby', id)?.clubs.length ?? 0; return n < 2 ? Infinity : (n - 1 + (n % 2)) * (ONE_ROUND.includes(id) ? 1 : n <= 5 ? 4 : 2);
}
/** Las fechas del Super Rugby Américas, con los playoffs. */
const sraLength = (r: Real) => { const l = leagueById('rugby', 'sra'), n = l?.clubs.length ?? 0; return n ? (n - 1 + (n % 2)) * laps(r, n, 'sra') + Math.ceil(Math.log2(l?.fmt?.cut || 4)) : 0; };
/** Hasta qué fecha del calendario dura el Super Rugby Américas, o cero si en esta carrera no cuenta. En el NOA el año son dos torneos y ocupa el primero. */
function sraEnd(c: Career): number {
    const n = c.real?.noa; if (!c.real || c.closed || c.gender !== 'm' || !amateurs(c) || n?.stage === 2) return 0;
    const l = c.cal.flatMap((d, i) => (d.k === 'liga' ? [i] : []));
    const sra = sraLength(c.real), k = n ? Math.min(l.length, sraRounds(sra, l.length * 2, l.length * 2)) : sraRounds(sra, l.length, usual(c.real.tiers[c.div].id));
    return k ? l[k - 1] + 1 : 0;
}
/** Lo que se avisa cuando se van: si la temporada se vuelve a armar, no se repite. */
const AWAY_NEWS = /^Están? en el Super Rugby Américas/;
/** Cuántas fechas propias faltan para que termine. */
export const sraLeft = (c: Career) => Math.max(0, sraEnd(c) - c.day);
/** El torneo termina cuando la gente vuelve, no a fin de año. */
const sraPace = (c: Career, year: number) => { const end = sraEnd(c); return end ? Math.min(1, c.day / end) : amateurs(c) && c.real && c.gender === 'm' ? 1 : year; };
/** Se van los que tienen lugar en una franquicia y, cuando termina, vuelven todos juntos: el que jugaba recupera el puesto. */
function sraTurn(c: Career, rng: Rng) {
    const left = sraLeft(c), S = once(c), names = (l: Player[]) => l.map(nameOf).join(', ');
    if (left) {
        const go = c.squad.filter((p) => !p.inj && !p.sel && suFranquicia(c, p));
        for (const p of c.squad) if (go.includes(p) || p.sel === SRA) { p.sel = SRA; p.inj = left; delete p.ban; }
        if (!go.length) return;
        const at = c.cal.slice(0, c.day + left).filter((d) => d.k === 'liga').length;
        c.news.push(go.length === 1 ? `Está en el Super Rugby Américas hasta la fecha ${at}: ${names(go)}.` : `Están en el Super Rugby Américas hasta la fecha ${at}: ${names(go)}.`);
        const came = fill(c, rng, homeLevel(c)); if (came) c.news.push(`Para completar el plantel ${came === 1 ? 'subió un jugador' : `subieron ${came} jugadores`} de la intermedia.`);
        bench(c); return;
    }
    const back = c.squad.filter((p) => p.sel === SRA).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id)); if (!back.length) return;
    for (const p of back) { delete p.sel; p.inj = 0; p.energy = Math.min(p.energy, 80); }
    const slots = slotsOf(c.sport, c.tactics.formation);
    for (const p of back) {
        const i = c.squad.indexOf(p); if (i < S) continue;
        const k = slots.map((_, j) => j).filter((j) => slots[j].pos === p.pos && ovr(c.squad[j]) < ovr(p)).sort((a, b) => ovr(c.squad[a]) - ovr(c.squad[b]) || a - b)[0];
        if (k !== undefined) [c.squad[i], c.squad[k]] = [c.squad[k], c.squad[i]];
    }
    c.news.push(back.length === 1 ? `Terminó el Super Rugby Américas. Ya está disponible: ${names(back)}.` : `Terminó el Super Rugby Américas. Ya están disponibles: ${names(back)}.`);
}
function bench(c: Career) {
    const S = once(c);
    for (let i = 0; i < S; i++) if (c.squad[i].inj > 0) {
        const k = bestFor(c.squad, slotsOf(c.sport, c.tactics.formation)[i].pos, S);
        if (k > 0) { c.news.push(`${nameOf(c.squad[k])} entra por ${nameOf(c.squad[i])}.`); [c.squad[i], c.squad[k]] = [c.squad[k], c.squad[i]]; }
    }
}
function bestFor(l: Player[], pos: Player['pos'], from: number) {
    let k = -1, v = -1;
    for (let i = from; i < l.length; i++) if (!l[i].inj) { const q = ovrAt(l[i], pos) + (l[i].pos === pos ? 40 : juegaDe(l[i], pos) ? 34 : 0) - (l[i].energy < 50 ? 8 : 0); if (q > v) { v = q; k = i; } }
    return k;
}

/** Cuántas fechas de ingresos puede guardar el club sin que la dirigencia toque nada. */
export const RESERVE = 25;
/** El premio por terminar en el puesto `pos`. */
const prizeFor = (c: Career, pos: number) => Math.round((pos === 1 ? 1100 : pos === 2 ? 700 : pos <= 5 ? 400 : 300) * (1 + (rung(c) - 1) * 0.35));
function close(c: Career, rng: Rng) {
    const rows = standings(c), pos = rows.findIndex((r) => r.id === ME) + 1, last = c.divs.length - 1, way = moves(c), noa = c.real?.noa, pre = preOf(c), zonal = isReg(c, c.div), won = pos === 1 && (!hasPlayoffs(c) || !!desdeDe(c)) && !zonal;
    const level = (l: string[][]) => (l.findIndex((d) => d.includes(ME)) < 2 ? 0 : 1);
    // El partido de acceso propio, si lo jugó: el que viene de abajo sube si lo gana y el de arriba baja si lo pierde.
    const po = lados(c), jugo = po ? c.asc?.ko[0]?.find((r) => r.h === ME || r.a === ME) : undefined, arriba = !!jugo && accesosDe(c).some((q) => q.up === c.div && c.divs[q.kid].includes(jugo.h === ME ? jugo.a : jugo.h)), gano = !!jugo && winnerOf(jugo) === ME;
    const move = noa?.first ? clamp(level(noaNext(c).first) - level(noa.first.divs), -1, 1) as -1 | 0 | 1 : c.real ? ((jugo && !arriba ? gano : upByKo(c) || c.real.tiers[c.div].propio ? goesUp(c) : pos <= way.up - (po?.sube ?? 0)) ? -1 : (jugo && arriba ? !gano : bajanHoy(c)?.includes(ME) ?? pos > rows.length - way.down + (po?.baja ?? 0)) ? 1 : 0) : c.div < 0 ? (dropZone(c, rows).includes(ME) ? 1 : 0) : zonal ? clamp(turnReg(c, others(c, true)).findIndex((d) => d.includes(ME)) - c.div, -1, 1) as -1 | 0 | 1 : porMundial(c) && c.asc?.out === 'Campeón' ? -1 : c.div > 0 && pos <= 2 ? -1 : pos > rows.length - 2 && c.div < last && !spared(c) ? 1 : 0;
    // El goleador y la figura del año, entre los que siguen en el club.
    const top = c.squad.slice().sort((a, b) => b.goals - a.goals || a.pj - b.pj || a.id.localeCompare(b.id))[0];
    const shine = (p: Player) => (p.pj < c.day / 3 ? -99 : ovr(p) + p.pj * 0.4 + p.goals * 0.8), star = c.squad.slice().sort((a, b) => shine(b) - shine(a) || a.id.localeCompare(b.id))[0];
    if (won) crown(c, c.div < 0 ? 'continental' : 'liga', divisionName(c.div, c), prizeFor(c, 1));
    c.closed = { n: c.season, ...(pre ? { pre } : {}), div: c.div, pos, cup: c.cup.out ?? 'No jugó', move, ...(zonal ? { asc: c.asc?.out ?? 'No jugó' } : {}), ...(porMundial(c) && c.asc?.out ? { sube: c.asc.out } : {}), ...comoLeFue(c), ...(c.conti?.out ? { conti: c.conti.out } : {}), ...(c.champs?.out ? { champs: c.champs.out, ...(c.champs.name ? { extra: c.champs.name } : {}) } : {}), ...(c.champs?.before ? { cups: c.champs.before } : {}), ...(top?.goals ? { top: { name: nameOf(top), g: top.goals } } : {}), ...(star ? { star: nameOf(star) } : {}) };
    const spot = finalOrder(c).indexOf(ME) + 1; if (spot !== pos) c.closed.place = spot;
    if (c.ape?.out === 'Campeón') { c.closed.ape = 1; c.closed.cups = [...(c.closed.cups ?? []), `${divisionName(c.div, c)}: Apertura`]; }
    if (shieldOf(c)?.now === ME) c.closed.cups = [...(c.closed.cups ?? []), SHIELD];
    ripe(c, true); c.closed.rec = yearRec(c); c.closed.foto = fotoDe(c); delete c.tell;
    const aw = awardsOf(c); if (aw) { c.closed.aw = aw; const mio = propios(aw, ME); for (const k of mio.ganados) c.news.push(`${NOMBRE[c.sport][k]}: ${aw[k]![1]}.`); if (mio.xv) c.news.push(`${IDEAL[c.sport]} de la liga: pusiste ${mio.xv} ${mio.xv === 1 ? 'jugador' : 'jugadores'}.`); }
    if (won) c.party.at(-1)!.names = [...(top?.goals ? [`Goleador: ${nameOf(top)}, ${top.goals}`] : []), ...(star ? [`Figura: ${nameOf(star)}`] : [])];
    for (const p of c.squad) { const b = c.files[p.id]; if (b) { b.yrs++; b.pj += p.pj; b.g += p.goals; } }
    if (!c.am && !c.ut) cobraMultas(c);
    const prize = prizeFor(c, pos);
    c.credits += prize;
    c.news.push(`Terminaste ${pos}º: ${prize} créditos de premio.`);
    if (pos === 1) c.fans = clamp(c.fans + 12, 0, 100);
    if (move < 0) gift(c, 'oro', 'por el ascenso'); else if ((spot === 1 && !mixOf(c)) || campeon(c)) gift(c, 'oro', zonal ? 'por ganar el grupo' : 'por el título'); else if (spot <= 3) gift(c, 'plata', (spot === 2 && c.closed.place) || (spot === 1 && c.cup.out === 'Final') ? 'por llegar a la final' : `por el ${spot}º puesto`); else if (spot <= 5) gift(c, 'base', `por el ${spot}º puesto`);
    // El mejor premio es de los que ganan arriba de todo.
    if (packable(c) && c.div <= 0 && !zonal && (hasPlayoffs(c) ? campeon(c) : spot === 1)) gift(c, 'tots', 'por salir campeón');
    c.closed.goals = 0; const run = marcha(c), nota = c.trust;
    // Donde hay final, campeón es el que la gana: terminar primero en la tabla no alcanza.
    const place = zonal ? (c.asc?.out === 'Campeón' ? 1 : Math.max(2, pos)) : !hasPlayoffs(c) || desdeDe(c) ? pos : campeon(c) ? 1 : Math.max(2, pos);
    for (const g of c.goals) {
        const ok = goalDone(g, run, place), name = goalText(g, c.sport);
        if (ok) { c.closed.goals++; c.credits += g.pay; c.fans = clamp(c.fans + 5, 0, 100); } else if (enTabla(g)) c.fans = clamp(c.fans - 8, 0, 100);
        c.news.push(ok ? `Objetivo cumplido: ${name.toLowerCase()}. ${g.pay} créditos.` : `Objetivo pendiente: ${name.toLowerCase()}.`);
    }
    if (c.sponsor?.kind === 'meta') { const ok = place <= c.sponsor.top!; if (ok) c.credits += c.sponsor.pay; c.news.push(ok ? `${c.sponsor.name} pagó ${c.sponsor.pay} por el puesto.` : `${c.sponsor.name} no paga: pedía terminar entre los ${c.sponsor.top} primeros.`); }
    let cumplio = true;
    if (c.goals.length) {
        const was = presupuesto(c); if (c.dt) cumplio = rendir(c, place, move); else c.trust = clamp(c.trust + verdict(c.closed.goals, move), 0, 100); const now = presupuesto(c);
        if (now < was) c.news.push('La dirigencia recorta el presupuesto: la próxima temporada cada partido deja menos.');
        else if (now > was) c.news.push('La dirigencia amplía el presupuesto para la próxima temporada.');
    }
    // La plata que sobra no se acumula para siempre: una parte va a los demás equipos del club.
    const spare = c.ut ? 0 : c.credits - purse(c) * RESERVE;
    if (spare > 0) { const cut = Math.round(spare * 0.5); c.credits -= cut; if (cut) c.news.push(`La dirigencia usó ${cut} créditos de lo que sobraba en las divisiones inferiores.`); }
    // El club nunca se funde: la deuda la cubren los dirigentes y se paga con confianza.
    // Si es grande, antes venden a los más caros: así también bajan los sueldos.
    for (let i = 0; i < 2 && !c.am && !c.ut && -c.credits > purse(c) * 6 && c.squad.length > minSquad(c.sport); i++) {
        // Al que acaba de salir de un sobre no lo tocan: por él darían monedas.
        const p = c.squad.filter((q) => !c.files[q.id]?.pr && capOf(q, c.files[q.id]) === Infinity).sort((a, b) => price(b) - price(a) || a.id.localeCompare(b.id))[0]; if (!p) break;
        c.credits += price(p); leave(c, p, 'venta', rng); c.news.push(`La dirigencia vendió a ${nameOf(p)} por ${price(p)} para tapar la deuda.`);
    }
    startDraft(c, rng); if (c.am) { c.market = []; c.am.who = {}; }
    if (c.credits < 0) { c.news.push(c.ut ? `El club saldó una deuda de ${-c.credits} créditos.` : `La dirigencia cubrió una deuda de ${-c.credits} créditos. No le gustó.`); c.credits = 0; c.trust = clamp(c.trust - 12, 0, 100); }
    // Si cambia la cantidad de clubes, el año que viene puede tocar otra división que la que decía la tabla.
    if (c.real && mueveClubes(c)) conPasa(c, move);
    if (c.dt) { c.dt.ult = c.trust - nota; if (!c.dt.fuera && despide(c.dt, c.trust, cumplio)) { c.dt.fuera = 1; c.dt.fama = clamp(c.dt.fama - 8, 0, 100); c.news.push(`La jefatura despidió a ${c.dt.name}.`); } }
}

/* ---------- oficina ---------- */
export function sign(prev: Career, i: number): Career {
    if (prev.sponsor || !prev.offers[i]) return prev;
    const c = copy(prev); c.sponsor = c.offers[i]; c.offers = [];
    return c;
}
/** Contrata, asciende o despide: lo que cambia es el sueldo por partido. */
export function hire(prev: Career, r: Role, lv: number): Career {
    if (lv < 0 || lv > MAX_STAFF || (lv > prev.staff[r] && prev.credits < 0) || (lv > 0 && !staffIn(prev).some((q) => q.id === r))) return prev;
    // El ojeador nuevo trabaja desde la próxima renovación del mercado: contratarlo y despedirlo no lo cambia.
    const c = copy(prev); c.staff[r] = lv;
    return c;
}
/** El texto de una decisión con los nombres puestos. */
export function askText(c: Career, text: string): string {
    const q = c.ex.find((e) => e.p.id === c.ask?.pid), p = c.squad.find((e) => e.id === c.ask?.pid) ?? q?.p, club = q?.club ?? c.ask?.club;
    return text.replaceAll('{j}', p ? nameOf(p) : 'El jugador').replaceAll('{r}', club ? clubOf(c, club).name : 'el rival');
}
/** Lo que no se puede pagar no se puede elegir. Siempre queda una salida que no cuesta plata. */
export function canChoose(c: Career, i: number): boolean {
    const o = DILEMMAS.find((q) => q.id === c.ask?.id)?.options[i], cost = o ? costOf(o, purse(c)) : 0;
    return !!o && (cost === 0 || cost <= c.credits);
}
/** Resuelve la decisión pendiente. */
export function decide(prev: Career, i: number): Career {
    const d = DILEMMAS.find((q) => q.id === prev.ask?.id), o = d?.options[i];
    if (!o || !canChoose(prev, i)) return prev;
    const c = copy(prev), rng = rngFromState(c.rng), out = rng.weighted(o.out, (q) => q.w), fx: Effect = out.fx, ask = c.ask!, p = c.squad.find((q) => q.id === ask.pid), text = askText(c, out.text);
    const cash = cashOf(fx, purse(c));
    c.credits += cash; if (!c.ut) c.points = Math.max(0, c.points + (fx.points ?? 0)); c.fans = clamp(c.fans + (fx.fans ?? 0), 0, 100); c.trust = clamp(c.trust + (fx.trust ?? 0), 0, 100);
    if (fx.energy) for (const q of c.squad) q.energy = clamp(q.energy + fx.energy, 20, 100);
    if (p && fx.own) {
        p.energy = clamp(p.energy + (fx.own.energy ?? 0), 20, 100);
        // El regalo de Navidad ya llegó hecho: no pasa de lo que vale.
        if (fx.own.skills && p.esp !== 'navidad' && !c.ut) grow(p, fx.own.skills, roof(c));
        if (p.esp !== 'navidad' && !c.ut) p.pot = clamp(Math.max(p.pot, ovr(p)) + (fx.own.pot ?? 0), 0, roof(c) - 1);
        const b = c.files[p.id];
        if (b && fx.own.years) { b.end = Math.max(b.end, c.season) + fx.own.years; delete b.sour; }
        if (b && fx.own.sour) b.sour = true;
        if (fx.own.leave) leave(c, p, 'venta', rng);
        if (fx.own.chau) { if (c.am) c.am.rec = nameOf(p); seVa(c, p); if (!c.closed) fill(c, rng, homeLevel(c)); }
        if (b && fx.own.fin) b.fin = true;
        if (fx.own.heal && p.inj) p.inj = Math.max(0, p.inj - fx.own.heal);
        if (!fx.own.leave && fx.own.inj) { if (fx.own.inj >= p.inj) { p.inj = fx.own.inj; if (fx.own.ban) p.ban = true; else delete p.ban; } bench(c); }
    }
    if (p && fx.siete) { alSiete(c, p, fx.siete); bench(c); }
    if (fx.promesa) c.promete = 1;
    if (fx.back) {
        const k = c.ex.findIndex((q) => q.p.id === ask.pid);
        if (k >= 0) { const [q] = c.ex.splice(k, 1); if (c.squad.length >= squadMax(c)) { delete c.files[c.squad[c.squad.length - 1].id]; drop(c, c.squad.length - 1); } c.squad.push({ ...q.p, energy: 100, inj: 0, pj: 0, goals: 0 }); c.files[q.p.id] = { ...(q.bio ?? { yrs: 0, pj: 0, g: 0 }), since: c.season, end: c.season + 2 }; c.legends = c.legends.filter((l) => l.id !== q.p.id); }
    }
    if (fx.later) { const club = c.ex.find((q) => q.p.id === ask.pid)?.club ?? ask.club; c.threads.push({ id: fx.later.id, at: c.season + fx.later.in, ...(fx.later.days ? { day: c.day + fx.later.days } : {}), ...(ask.pid ? { pid: ask.pid } : {}), ...(club ? { club } : {}) }); }
    c.news = [text + (cash ? ` ${cash > 0 ? 'Entraron' : 'Se fueron'} ${Math.abs(cash)} créditos.` : ''), ...c.news];
    c.ask = null; c.rng = rng.state;
    return c;
}

/** Cierra la temporada: ascensos y descensos en todas las divisiones, un año más para todos y suben los juveniles. */
/* ---------- draft ---------- */
/** Si en el torneo que se juega se puede hacer un draft. */
export const canDraft = (c: Career) => c.sport === 'rugby' && c.gender === 'm' && !!c.real && DRAFT_LEAGUES.includes(torneoDe(c.real.tiers[c.div]?.id));
export const setDraft = (prev: Career, on: boolean): Career => { const c = copy(prev); c.draft = { ...c.draft, on }; if (!on) delete c.draft.now; return c; };
const lotOf = (c: Career) => hashSeed(`draft:${openSeed(c)}:${c.season}`);
function startDraft(c: Career, rng: Rng) {
    if (!c.draft?.on || !canDraft(c)) return;
    const order = finalOrder(c), gone = new Set([...(c.draft.gone ?? []), ...c.squad.map(fullName)]);
    c.draft.now = runDraft(openDraft(rng.int(1, 2 ** 30), torneoDe(c.real!.tiers[c.div].id), c.season, order, gone), ME, lotOf(c));
    c.news.push('Terminó la temporada: empieza el draft.');
}
/** Por qué no podés elegir ahora, o null. */
export const draftBlock = (c: Career): string | null => (!c.draft?.now || onClock(c.draft.now) !== ME ? 'No es tu turno' : c.squad.length >= squadMax(c) ? 'El plantel está completo' : null);
/** Tu turno: elegís a uno, o lo dejás pasar con null. Después eligen los demás hasta que te vuelve a tocar. */
export function draftPick(prev: Career, id: string | null): Career {
    const d = prev.draft?.now, q = d?.pool.find((x) => x.p.id === id && !x.by);
    if (!d || onClock(d) !== ME || (id && (!q || draftBlock(prev)))) return prev;
    const c = copy(prev);
    if (q) { const p = { ...q.p, id: `yo-${c.nextId++}` }; c.squad.push(p); c.files[p.id] = { since: c.season + 1, yrs: 0, pj: 0, g: 0, end: c.season + 3, was: ovr(p) }; c.news = [`${nameOf(p)} es tu elección número ${d.at + 1} del draft.`]; }
    c.draft!.now = runDraft(take(d, id), ME, lotOf(c));
    return c;
}
/** Se termina el draft: los demás se refuerzan y tus turnos que faltan se pierden. */
function endDraft(c: Career) {
    let d = c.draft?.now; if (!d) return;
    while (!draftOver(d)) d = runDraft(onClock(d) === ME ? take(d, null) : d, ME, lotOf(c));
    for (const id of new Set(d.order)) if (id !== ME) c.adj[id] = (c.adj[id] ?? 0) + boost(d, id);
    c.draft = { on: c.draft!.on, gone: [...(c.draft!.gone ?? []), ...d.pool.filter((q) => q.by).map((q) => fullName(q.p))] };
}
/* ---------- una partida de antes, a la escala nueva ---------- */
/** Se puede solo con el año recién empezado: a mitad de temporada ya hay tablas y copas jugadas con los niveles de antes. */
export const canEven = (c: Career): boolean => c.sport === 'rugby' && !c.real && !c.even && !!c.ut && !c.ut.open && !c.tr?.buy && !c.closed && !c.live && c.day === 0 && !c.results.length && c.div >= 0 && !c.cont.length
    && (c.dev ?? c.divs.length) === (shapeOf(c.sport, c.gender, c.region ?? 'ar')?.at.length ?? 0) + (c.reg === undefined ? 0 : LEVELS) && !!shapeOf(c.sport, c.gender, c.region ?? 'ar')?.grupos === (c.reg !== undefined);
/** Pasa Mi Club a la escala con las regiones a la par. Ningún jugador vale menos de lo que se veía, y los créditos no se tocan. */
export function toEven(prev: Career): Career {
    if (!canEven(prev)) return prev;
    const c = copy(prev), see = shownIn(prev), region = c.region ?? 'ar', rng = rngFromState(c.rng);
    const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length), others = (d: string[]) => d.filter((id) => id !== ME);
    const now = c.divs.map((d, i) => evenSteps(c.gender, region, i, others(groupsIn(c, region, i, d)[0]).length)), to = evenMap(c.divs.map((d) => mean(others(d).map((id) => levelOf(prev, id)))), now.map(mean), roof(prev)), most = Math.min(90, now[c.div][0] + 2);
    // Las figuras de afuera quedan a la altura del mejor de la división, no a mitad de tabla.
    const worth = (v: number) => Math.max(see(v), Math.round(Math.min(most, to(v))));
    const into = <T extends Player>(p: T): T => { const q = exact(p, worth(ovr(p)), Math.round, 99); return { ...q, pot: Math.round(clamp(Math.max(ovr(q), see(p.pot), Math.min(95, to(p.pot))), 1, 99)) } as T; };
    c.even = true; c.vara = 2; c.v = EVEN_VERSION; delete c.par;
    c.squad = c.squad.map(into); c.market = c.market.map(into); c.ex = c.ex.map((q) => ({ ...q, p: into(q.p) }));
    if (c.tr) c.tr.list = c.tr.list.map((q) => ({ ...q, p: into(q.p) }));
    if (c.inf) c.inf.kids = c.inf.kids.map((k) => ({ ...into(k), was: worth(k.was) }));
    if (c.riv?.p) c.riv.p = c.riv.p.map(into);
    if (c.riv?.pack === 'basico') c.riv.pack = 'bronce';
    for (const b of Object.values(c.files)) if (b.was !== undefined) b.was = worth(b.was);
    const own = c.ut!.own; if (own.basico) own.bronce = (own.bronce ?? 0) + own.basico; delete own.basico;
    // Cada club ocupa el lugar que tenía en su división.
    const set = (r: Region, divs: string[][]) => divs.forEach((d, i) => groupsIn(c, r, i, d).forEach((g) => { const l = others(g).sort((a, b) => levelOf(prev, b) - levelOf(prev, a) || a.localeCompare(b)), v = evenSteps(c.gender, r, i, l.length); l.forEach((id, k) => { c.adj[id] = Math.round((v[k] - baseLevel(c, id)) * 100) / 100; }); }));
    c.adj = {}; set(region, c.divs); for (const [r, divs] of Object.entries(c.mundo ?? {}).sort(([a], [b]) => a.localeCompare(b))) set(r as Region, divs!);
    const { bought } = c.ut!, { sponsor, offers, signed } = c;
    setTop(c); openSeason(c, rng); drawNear(c, undefined); c.ut!.bought = bought; c.signed = signed; if (sponsor) { c.sponsor = sponsor; c.offers = offers; }
    c.news = ['Todas las regiones quedaron a la par. Tu plantel, tus créditos y tus sobres siguen con vos.']; c.rng = rng.state;
    return c;
}
/** Las cartas que valen lo que valen, sea cual sea la vara: leyendas, equipos de la temporada, lo mejor del año y los regalos de las fiestas. */
const fija = (p: Player) => !!p.leg || p.esp === 'tots' || p.esp === 'navidad' || p.esp === 'anio' || (p.esp === 'mejor' && !logroOf(p.club, p));
/** Un jugador de la vara de antes, en la de hoy. */
export function enLaVara<T extends Player>(p: T): T { if (fija(p)) return p; const q = exact(p, Math.round(bajo(ovr(p))), Math.round, 99); return { ...q, pot: Math.max(ovr(q), Math.round(bajo(p.pot))) } as T; }
/** Mi Club pasa a la vara de hoy al empezar el año: bajan los clubes y los jugadores en la misma medida, así que nadie pierde ni gana terreno. A mitad de temporada no, que cambiarían las tablas de las otras ligas. */
export function aLaVara(prev: Career): Career {
    if (!prev.even || prev.vara || prev.closed || prev.live || prev.day || prev.results.length) return prev;
    const c = copy(prev); c.vara = 2;
    c.squad = c.squad.map(enLaVara); c.ex = c.ex.map((q) => ({ ...q, p: enLaVara(q.p) }));
    if (c.tr) c.tr.list = c.tr.list.map((q) => ({ ...q, p: enLaVara(q.p) }));
    if (c.ut?.open) c.ut.open.cards = c.ut.open.cards.map(enLaVara);
    if (c.inf) { c.inf.kids = c.inf.kids.map((k) => ({ ...enLaVara(k), was: Math.round(bajo(k.was)) })); if (c.inf.abajo) c.inf.abajo = c.inf.abajo.map((q) => ({ ...q, p: enLaVara(q.p) })); if (c.inf.base !== undefined) c.inf.base = Math.round(bajo(c.inf.base)); }
    if (c.riv?.p) c.riv.p = c.riv.p.map(enLaVara);
    for (const b of Object.values(c.files)) if (b.was !== undefined) b.was = Math.round(bajo(b.was));
    // Cada club, en el mismo lugar de antes.
    const ids = [...new Set([...c.divs.flat(), ...c.cont, ...Object.values(c.mundo ?? {}).flat(2), ...Object.keys(c.adj)])].filter((id) => id !== ME && !isForeign(id)), pasar = (adj: Record<string, number>) => { const at = { ...prev, adj }; return Object.fromEntries(ids.map((id) => [id, Math.round((bajo(levelOf(at, id)) - baseLevel(c, id)) * 100) / 100]).filter(([, v]) => v)) as Record<string, number>; };
    if (c.open?.adj) c.open = { ...c.open, adj: pasar(prev.open!.adj!) };
    c.adj = pasar(prev.adj);
    c.news = [...c.news, 'Bajaron las valoraciones de todos, clubes y jugadores, en la misma medida: los mejores estaban demasiado altos. Las cartas especiales quedan como estaban.'];
    return c;
}
/** Las épocas de un club, como las camadas: cada uno sube y baja `amp` puntos en ciclos de `years` a `years + more - 1` temporadas. `wear`: lo que gasta cada título seguido. `amateur`: hasta dónde llega persiguiéndote un club que no paga. */
const CICLO = { years: 7, more: 6, amp: 7, pull: 0.4, wear: 2, most: 6, amateur: 13, /** Lo que crece la liga entera por año, y hasta dónde. Apenas: si todos crecen, en diez años no queda nadie por debajo de noventa. */ crece: 0.1, tope: 1, /** Lo que pesa haber terminado mejor o peor de lo que se esperaba. */ mesa: 3, /** Con lo que se refuerza el que asciende, y lo que pierde el que baja. */ sube: 2, baja: 1.5 };
/** Cómo le toca estar a ese club en esa temporada, contra su nivel de siempre. Cada uno va con su paso. */
const moment = (id: string, season: number) => { const h = hashSeed(`epoca:${id}`), years = CICLO.years + (h % CICLO.more); return CICLO.amp * Math.sin((2 * Math.PI * (season + ((h >>> 8) % years))) / years); };
/** Cuántas ligas seguidas viene ganando, contando la que termina. */
function titles(c: Career, id: string): number {
    const l = [...c.history, ...(c.closed ? [c.closed] : [])]; let n = 0;
    while (n < l.length && l[l.length - 1 - n].rec?.liga.w[0] === id) n++;
    return n;
}
export function nextSeason(prev: Career): Career {
    const c = pasaElAnio(prev), a = porCredito(prev), b = porCredito(c); if (c === prev) return c;
    if (c.sport === 'rugby' && c.real) { otroAnioSiete(c, !!sieteEn(c)); cambiaRegla(c); if (!c.am) fill(c, rngFromState(c.rng), homeLevel(c), windowsOf(c.real.tiers[c.div].id, 20).length ? PLANTEL : 0); ponerSietes(c); bench(c); }
    if ( Math.abs(a / b - 1) < 0.01) return c;
    // Cambió de liga y el crédito vale otra cosa: la caja y las multas siguen siendo la misma plata.
    c.credits = Math.round((c.credits * a) / b); for (const q of Object.values(c.files)) if (q.cl) q.cl.m = Math.max(5, Math.round((q.cl.m * a) / b));
    return c;
}
function pasaElAnio(prev: Career): Career {
    if (!prev.closed || prev.dt?.fuera) return prev;
    let c = copy(prev); endDraft(c); const rng = rngFromState(c.rng), news: string[] = []; let ended: string[][] | undefined;
    // Suben y bajan los de las tablas que se vieron durante el año.
    const noa = c.real?.noa ? noaNext(c) : null, rest = noa || isNoa(c.real) ? [] : others(c, true), order = (rows?: Row[]) => (rows ?? []).map((r) => r.id);
    const orders = c.divs.map((_, i) => order(i === c.div ? standings(c) : rest.find((t) => t.group === 'tuya' && t.tier === i)?.rows)), cont = order(c.div < 0 ? standings(c) : rest.find((t) => t.id === 'continental')?.rows);
    // Se decide con las divisiones como estaban: nadie sube o baja dos veces.
    if (noa) { c.divs = opening(noa.first); c.real!.noa = { stage: 1, q: noa.q, b: noa.b }; if (noa.q !== prev.real!.noa!.q) news.push(`El Regional A del año que viene tiene ${noa.q} lugares para el Anual Tucumano y ${10 - noa.q} para la Liga Norte Grande.`); }
    // Las partidas de antes tenían el NOA en una sola pirámide: pasan al año en dos etapas.
    else if (c.real && isNoa(c.real)) { const q = convertNoa(c.real, c.divs, ME); c.real = q.real; c.divs = q.divs; }
    else if (c.real) { const e = endOrders(prev, rest); ended = e.orders;
        // Quiénes entran a las copas de unos pocos sale de cómo terminó cada liga.
        if (pendientes(c.real).some((e) => e.fmt.cups) || c.real.cups?.some((q) => q.top || q.por) || cuposOf(prev)?.own) c.real.order = Object.fromEntries(c.real.tiers.map((t, i) => [t.id, i === prev.div ? finalOrder(prev) : byRun(orders[i], rest.find((x) => x.group === 'tuya' && x.tier === i)?.ko)])); else delete c.real.order;
        c.divs = reshuffle(c.real, c.divs, e.orders, ME, (id) => levelOf(c, id), e.mixed, pasan(prev, e.orders)); formatoAlDia(c.sport, c.real);
        // Los descuentos de puntos son de una temporada.
        for (const f of Object.values(c.real.fmt ?? {})) delete f.menos; }
    else if (c.reg !== undefined) c.divs = turnReg(prev, rest);
    else for (let i = 0; i < orders.length - 1; i++) {
        const down = orders[i].slice(-2), up = orders[i + 1].slice(0, 2);
        c.divs[i] = [...c.divs[i].filter((id) => !down.includes(id)), ...up];
        c.divs[i + 1] = [...c.divs[i + 1].filter((id) => !up.includes(id)), ...down];
    }
    // La Liga Continental de antes ahora es una copa: los de la región vuelven a Primera y las divisiones se corren.
    if (!c.real && c.cont.length && !c.mun) {
        let push = cont.filter((id) => !away(c, id)); const was = prev.div < 0;
        c.divs = c.divs.map((d, i) => { const at = (id: string) => { const k = orders.flat().indexOf(id); return k < 0 ? 999 : k; }, size = d.length, l = [...push, ...d.slice().sort((a, b) => at(a) - at(b))]; let keep = l.slice(0, size), out = l.slice(size); if (out.includes(ME)) { out = [keep.at(-1)!, ...out.filter((id) => id !== ME)]; keep = [...keep.slice(0, -1), ME]; } push = i < c.divs.length - 1 ? out : []; return keep; });
        c.cont = []; news.push(`La Liga Continental ahora es una copa: ${was ? 'volvés a Primera y la jugás' : 'la juegan'} con los ocho primeros, en cuatro grupos.`);
    }
    if (!c.real) c.mundo = turnWorld(prev, rest);
    // Un lugar en la Liga Mundial: se va el último y entra el que ganó la copa de los campeones.
    let vuelve: string | undefined;
    if (c.mun) {
        const f = (prev.asc && porMundial(prev) ? prev.asc.ko : rest.find((t) => t.id === 'sube-mundial')?.ko)?.at(-1), sube = f?.length === 1 ? winnerOf(f[0]) : undefined;
        if (sube) {
            vuelve = cont.at(-1)!; c.cont = [...cont.slice(0, -1), sube]; const de = casaDe(c, sube), a = casaDe(c, vuelve), home = c.region ?? 'ar';
            for (const r of [...new Set([de, a])]) {
                const o = r === home ? orders : worldOf(prev)[r]!.map((ids, k) => order(rest.find((t) => t.id === `mundo-${r}-${k}`)?.rows).concat(ids).filter((id, i, l) => l.indexOf(id) === i)), at = new Map(o.flat().map((id, i) => [id, i]));
                const baja = moverRegion(c, r, r === home ? prev.divs : worldOf(prev)[r]!, (id) => at.get(id) ?? 9999, r === de ? sube : undefined, r === a ? vuelve : undefined);
                if (r === home && baja) news.push(vuelve === ME ? `Volvés a la Primera de tu región. ${clubOf(c, baja).name} baja para hacerte lugar.` : `${clubOf(c, vuelve).name} vuelve de la ${LIGA_MUNDIAL} a tu Primera. ${clubOf(c, baja).name} baja para hacerle lugar.`);
            }
            if (sube !== ME && vuelve !== ME) news.push(`${clubOf(c, sube).name} subió a la ${LIGA_MUNDIAL}. Bajó ${clubOf(c, vuelve).name}.`);
        }
    }
    // Una temporada cerrada antes de que existiera el lugar por la final: todavía se puede saber.
    const spot = finalOrder(prev).indexOf(ME) + 1; if (spot > 0 && spot !== c.closed!.pos) c.closed!.place = spot;
    // El reparto es el que se vio en el año: con los clubes que había, no con los que acaban de subir.
    const cupos = cuposOf(prev), pais = paisCopas(prev);
    if (cupos) {
        let q = rollYear(cupos, c.season, copaKey(c), cupos.own?.land ?? c.real!.land, c.real!.copas ?? { won: 0, lost: 0 }, c.from); delete c.real!.copas;
        // El que ganó una copa con premio tiene su lugar en la Libertadores.
        const van = (prev.real!.cups ?? []).flatMap((x, i) => { if (!x.lib) return []; const k = turnoEn(x), mia = x === commonOf(prev, prev.div, k) && prev[k], id = mia ? (mia.pairs.length ? undefined : mia.byes[0]) : rest.find((t) => t.id === `copa-${i}`)?.champion; return id && id !== ME && !q.keep.includes(id) ? [id] : []; });
        q = { ...q, keep: [...q.keep, ...van] };
        if (c.real!.fijos && pais) q = { ...guardable(conFijos({ ...q, own: cupos.own }, pais, c.real!.fijos)), news: q.news.filter((t) => !t.includes(LAND_NAME[pais])) };
        c.real!.cupos = q; news.push(...q.news.filter((t) => t.includes('suma')));
    }
    const euro = euroOf(c), home = c.real?.tiers.find((t) => t.id in EURO_LAND)?.id;
    if (euro && home) { c.real!.euro = rollEuro(euro, c.season, copaKey(c), home, c.real!.copas ?? { won: 0, lost: 0 }, c.from); delete c.real!.copas; news.push(...c.real!.euro.news.filter((q) => q.includes('suma'))); }
    c.closed!.foto ??= fotoDe(prev);
    const rec = c.closed!.rec ??= yearRec(prev), year = c.real?.cupos?.champs[0], crowned = euro && c.real!.euro!.champs[0];
    // La Libertadores y la Sudamericana que el club no jugó también tienen campeón; la que jugó, el que se vio.
    if (cupos && year) for (const side of ['lib', 'sud'] as const) { const mine = rec.copas.find((q) => q.t === SIDE_NAME[side]); if (mine) year[side] = mine.w[1]; else rec.otros.unshift([SIDE_NAME[side], year[side]]); }
    if (crowned) for (const side of EURO_SIDES.slice().reverse()) { const mine = rec.copas.find((q) => q.t === EURO_NAME[side]); if (mine) crowned[side] = mine.w[1]; else rec.otros.unshift([EURO_NAME[side], crowned[side]]); }
    c.div = c.divs.findIndex((d) => d.includes(ME));
    if (!c.real && !c.region && strangers(c, 'ar').length) { c = reshape(c); news.push(`Desde esta temporada tu liga es solo de ${homeName(c)}: son ${c.divs.length} divisiones. Los rivales tienen el mismo nivel que los de antes.`); }
    delete c.regIn; if (canReg(c)) { c = addReg(c, false); news.push(`Desde esta temporada hay más categorías: debajo de la ${divisionName(c.reg! - 1, c)} se juega en grupos por región.`); }
    if (!c.mun && conMundial(c) && !c.cont.length) { fundarMundial(c, rng); news.push(`Desde esta temporada hay una división arriba de Primera: la ${LIGA_MUNDIAL}. Baja uno y sube el que gana la copa entre los campeones de cada región.`); }
    if (handicapped(c) && c.div === 0 && prev.div > 0 && !prev.history.some((h) => h.div <= 0)) news.push(c.even ? 'Estás en Primera. Cada año, los clubes que ya pasaste se acercan un poco a tu nivel. Se puede sacar en los ajustes del club.' : 'Desde esta temporada podés sacar el handicap en los ajustes del club: los rivales pasan a jugarte con su valoración.');
    // Los rivales también trabajan: todos crecen un poco y los de tu división te salen a buscar. Con las regiones a la par, viven su vida.
    const mine = levelOf(c, ME), antesRk = c.rk; girarLigas(prev, c, news);
    if (c.even) {
        turnLadder(c, c.region ?? 'ar', prev.divs.map((_, i) => [...(i === prev.div ? [order(standings(prev))] : []), ...rest.filter((t) => t.group === 'tuya' && t.tier === i && !t.knockout).map((t) => order(t.rows))]), c.divs, rng, vuelve);
        for (const [r, now] of Object.entries(c.mundo!).sort(([a], [b]) => a.localeCompare(b))) turnLadder(c, r as Region, worldOf(prev)[r as Region]!.map((ids, k) => [rest.find((t) => t.id === `mundo-${r}-${k}`)?.rows.map((q) => q.id) ?? ids]), now!, rng, vuelve);
        if (c.mun && prev.mun) turnMundial(c, cont, rng);
    } else for (const id of [...c.divs.flat(), ...c.cont]) if (id !== ME) {
        const top = c.cont.includes(id), am = !!c.real && isAmateur(c.sport, id), base = baseLevel(c, id), was = c.adj[id] ?? 0;
        // Un club amateur no sale a comprar: te persigue con lo que le dan las juveniles, la mitad y hasta un techo.
        const chase = leagueOf(c).includes(id) && !(am && was >= CICLO.amateur) ? clamp((mine - levelOf(c, id)) * (top ? 0.3 : 0.25), 0, 3) * (am ? 0.5 : 1) : 0;
        // Mi Club sigue como estaba: lo de las épocas y el desgaste es del Modo carrera, con las ligas reales.
        if (!c.real) { c.adj[id] = clamp(was + rng.normal(0.1, 1.3) + chase, -6, Math.max(-6, Math.min(Math.max(26, was), (top ? 99 : 97) - base))); continue; }
        // Todo club tiene épocas: tira hacia el momento que le toca, y repetir título lo gasta. Si te está persiguiendo, afloja mucho menos.
        const liga = ligaDe(c.sport, c.gender, id), crece = liga ? (cambio(c.rk, liga) - cambio(antesRk, liga)) * 0.6 : 0, extra = liga ? Math.max(0, cambio(c.rk, liga)) * 0.6 : 0;
        const target = moment(id, c.season + 1) + Math.min(CICLO.tope, c.season * CICLO.crece) + (liga ? cambio(c.rk, liga) * 0.6 : 0), pull = (target - was) * CICLO.pull, from = prev.divs.findIndex((d) => d.includes(id)), to = c.divs.findIndex((d) => d.includes(id));
        // Un buen año trae juveniles y socios, y uno malo los espanta: cuenta contra lo que se esperaba de su plantel.
        const end = orders[from] ?? [], at = end.indexOf(id), hoped = at < 0 ? 0 : end.filter((q) => levelOf(prev, q) > levelOf(prev, id)).length, table = at < 0 ? 0 : (CICLO.mesa * (hoped - at)) / end.length, move = to < from ? CICLO.sube : to > from ? -CICLO.baja : 0;
        const next = was + (chase > 0 && pull < 0 ? pull * 0.3 : pull) + rng.normal(0, 1.2) + chase + table + move + crece - Math.min(CICLO.most, titles(prev, id) * CICLO.wear);
        c.adj[id] = clamp(next, -8, Math.max(-8, Math.min(Math.max(am ? CICLO.amateur + extra : 26, was), (top ? 99 : 97) - base)));
    }
    // Las armadas a mano se miden recién acá, con sus clubes ya cambiados.
    if (hayRanking(prev)) { crecenArmadas(prev, c, `${openSeed(prev)}:${prev.season}`); if (!ligaMia(prev)) cuentaPuesto(rankingLigas(prev).find((q) => q.mia)?.pos, rankingLigas(c).find((q) => q.mia)?.pos, news); }
    // Quién pegó el salto y quién se cayó, entre los de tu liga.
    if (c.real) { const l = leagueOf(c).filter((id) => id !== ME).map((id) => ({ id, by: levelOf(c, id) - levelOf(prev, id) })).sort((a, b) => b.by - a.by || a.id.localeCompare(b.id)), up = l[0], down = l.at(-1); if (up && up.by >= 2) news.push(`El que más creció en tu liga: ${clubOf(c, up.id).name}.`); if (down && down.by <= -2) news.push(`El que más bajó en tu liga: ${clubOf(c, down.id).name}.`); }
    if (c.closed!.aw) delete c.closed!.aw.xv;
    c.history.push(c.closed!); c.history.slice(0, -KEEP_YEARS).forEach((h) => { delete h.rec; }); c.history.slice(0, -KEEP_FOTOS).forEach((h) => { delete h.foto; });
    c.season++; if (c.week.paid) c.week = { ...c.week, paid: 0 };
    // En una liga corta alcanza con haber jugado la mitad.
    const games = c.cal.filter((d) => d.k === 'liga').length, need = Math.min(12, Math.ceil(c.real ? games / 2 : (games * 2) / 3));
    const level = homeLevel(c), base = rivalLevel(c), S = once(c), first = c.squad.slice(0, S).map((p) => p.id);
    // Los que jugaron afuera también cumplen años.
    // En Mi Club, no: cada uno es una carta y vale lo que dice. Nadie crece solo, nadie envejece y nadie se retira.
    if (!c.ut) for (const q of c.ex) older(q.p, rng, 0, 12, roof(c));
    c.ex = c.ex.filter((q) => q.p.age < 35 && isAny(c, q.club)); if (c.ut) c.ex = c.ex.slice(-60);
    // Sin contrato, se van.
    const sale = prev.am ? salidas(prev, c) : null; if (sale) alProfesionalismo(prev, c, sale, news); const nuevo = !prev.am, antes = c.news; fijarModo(c);
    c.news = news; vuelvenPrestados(c); c.news = antes;
    // Al que pasa a una liga amateur no se le vence nada.
    const firman = conContrato(prev) && (!c.real || conContrato(c)), free = firman ? c.squad.filter((p) => !c.files[p.id]?.pr && (c.files[p.id]?.end ?? c.season) < c.season) : [];
    // Donde no se firma siguen todos. Quedan escalonados: si el club asciende al profesionalismo, no se le vencen todos juntos.
    if (!firman) c.squad.forEach((p, i) => { const b = c.files[p.id]; if (b) b.end = Math.max(b.end, c.season + (i % 3)); });
    for (const p of free) leave(c, p, 'libre', rng);
    if (free.length) news.push(`${free.length === 1 ? 'Se fue' : 'Se fueron'} sin contrato: ${free.map(nameOf).join(', ')}.`);
    const names = taken(c), turn = turnYouth(prev, c, level, news, names);
    const join = (p: Player, end: number) => { rename(rng, p, c.gender, names.lasts, names.fulls); c.files[p.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end }; return p; };
    const lejos = new Set<string>();
    c.squad = c.squad.map((p) => {
        if (c.files[p.id]) c.files[p.id].was = ovr(p);
        if (c.ut) return p;
        // El techo de cada uno se corre con el nivel de la liga, pero de a poco: un club chico no se pone a la par en dos años.
        older(p, rng, Math.min(base, level + 2), need, roof(c));
        if (p.age < 35 || !rng.chance(0.3 + (p.age - 35) * 0.25)) return p;
        news.push(`${nameOf(p)} se retiró a los ${p.age}.`);
        const l = legendOf(c, p, 'retiro'); if (l.idol) alAlbum(c, p, 'idolo'); if (l.yrs >= 2) c.byes.push(l);
        if (worth(l)) c.legends = remember(c.legends, l);
        delete c.files[p.id];
        // En un club amateur no lo reemplaza un inventado: hay lugar para uno de la casa.
        if (sale) { lejos.add(p.id); return p; }
        const at = born(c, rng);
        return join(local(at, makePlayer(rng, `yo-${c.nextId++}`, p.pos, level - 7 + c.fac.inferiores, c.gender, rng.int(18, 20), at)), c.season + 2);
    });
    if (lejos.size) c.squad = c.squad.filter((p) => !lejos.has(p.id));
    for (const p of turn) { c.squad.push(p); c.files[p.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season + 2, ...(sale ? gratis(p) : {}) }; if (sale) sale.suben.push(nameOf(p)); else news.push(`${nameOf(p)} sube de juveniles.`); }
    const came = fill(c, rng, level); if (came) news.push(`Para completar el plantel ${came === 1 ? 'subió un jugador' : `subieron ${came} jugadores`} de la intermedia.`);
    // Si se fue un titular, se rearma: si no, se respeta el equipo como estaba.
    if (c.squad.slice(0, S).some((p, i) => p.id !== first[i])) c.squad = autoLineup({ ...c, squad: c.squad.map((p) => ({ ...p, inj: 0, energy: 100 })) }).squad;
    if (!sale && c.squad.length >= squadMax(c)) news.push('El plantel está completo: no hay lugar para todos los juveniles. Vendé a alguien antes de cerrar la próxima.');
    if (!c.ut) c.points += 5;
    if (c.devIn) { const was = c.dev; applyDev(c); news.push(was === undefined ? 'Se sumó la División de Desarrollo, debajo de la última.' : 'Entraron clubes nuevos a la División de Desarrollo.'); }
    turnAjenos(c);
    const era = prev.divs; if (c.real?.plan) { applyPlan(c); news.push('Cambiaron las divisiones de tu liga.'); }
    for (const q of c.real?.cups ?? []) delete q.nueva;
    if (c.real && pendientes(c.real).length) { applyEdit(c, ended); news.push('El torneo cambió como lo pediste.'); }
    if (c.real?.destinos) { aDestino(c, era, ended ?? []); news.push('Los clubes que elegiste juegan donde los pusiste.'); }
    if (c.real && !c.real.noa) { const nueva = (c.real.cups ?? []).filter((q) => q.nueva).map((q) => `${q.by}:${turnoEn(q)}`), cups = commonCups(c.sport, c.real.tiers, c.real.fmt).map((q) => (nueva.includes(`${q.by}:${turnoEn(q)}`) ? { ...q, nueva: true as const } : q)); if (cups.length) c.real.cups = cups; else delete c.real.cups; }
    inspect(prev, c, news);
    const held = shieldOf(prev)?.now; if (held) c.shield = held;
    c.news = []; openSeason(c, rng, campeonesDelAnio(prev)); if (c.am) { abrir(c, nuevo); if (nuevo) news.unshift('Tu liga es amateur: ahora se acercan jugadores al club. Si preferís fichar, cambialo en los ajustes.'); }
    if (sale) c.cierre = sale; else delete c.cierre;
    drawNear(c, prev.div <= 0 ? prev.near : undefined); c.news = [...news, ...c.news]; c.rng = rng.state;
    return aLaVara(c);
}
/** Un año más en el ranking de ligas: la propia cuenta por cómo están sus clubes, y las que ganaron una copa entre países suman. */
function girarLigas(prev: Career, c: Career, news: string[]): void {
    if (!hayRanking(prev)) return;
    const l = ligaMia(prev), i = l ? c.real!.tiers.findIndex((t) => t.id === l.id) : -1, ids = i < 0 ? [] : c.divs[i], by = ids.length ? ids.reduce((v, id) => v + (id === ME ? levelOf(c, ME) - rivalLevel(prev) : c.adj[id] ?? 0), 0) / ids.length : 0, fue = prev.closed?.rec;
    // Una copa cuenta si jugaron clubes de más de una liga: ganar la de acá no dice nada de las demás.
    const suya = (id: string) => (id === ME ? l?.id : ligaDe(c.sport, c.gender, id)), ganan = (fue?.copas ?? []).filter((q) => new Set([q.w, ...(q.r ? [q.r] : []), ...(q.me ?? []).map((x) => x.vs)].map(([id]) => suya(id)).filter((x) => !!x)).size > 1).flatMap((q) => (q.w[0] !== ME ? [q.w[0]] : l ? [l.clubs[0]] : [])), was = l && rankingDe(prev).find((q) => q.id === l.id)?.pos;
    c.rk = otroAnio(c.sport, c.gender, prev.rk, `${openSeed(prev)}:${prev.season}`, l && { id: l.id, by: by * 0.08 }, ganan, STARTERS[c.sport] + BENCH[c.sport]);
    sueldosDelAnio(prev, c, news);
    c.rkc = puestosDeHoy(prev);
    const now = l && rankingDe(c).find((q) => q.id === l.id)?.pos; cuentaPuesto(was, now, news);
}
/** Los sueldos y el tope de cada liga, un año después. Las que pagan mejor que el resto crecen un poco más. */
function sueldosDelAnio(prev: Career, c: Career, news: string[]): void {
    const rk = c.rk!, antes = prev.rk, mia = ligaSal(prev), l = enRanking(c.sport, c.gender).filter((q) => ligaConContrato(c.sport, q.id, q.clubs)).map((q) => ({ id: q.id, pts: puntos(c.sport, rk, q), d: cambio(rk, q.id) - cambio(antes, q.id) }));
    if (mia && !l.some((q) => q.id === mia)) l.push({ id: mia, pts: rivalLevel(prev), d: 0 });
    const { sal, sube } = crecenSueldos(antes, l, `${openSeed(prev)}:${prev.season}`, prev.season, mia ? { id: mia, calor: calorDe(prev) } : null); rk.sal = { ...antes?.sal, ...sal };
    for (const q of l) if (rk.d[q.id] !== undefined) rk.d[q.id] = Math.round(clamp(rk.d[q.id] + atrae(sal, q.id), PISO_LIGA, MEJORA) * 100) / 100 || 0;
    if (!mia) return;
    const by = Math.round((sueldoEn(rk, mia) / sueldoEn(antes, mia) - 1) * 100); if (by >= 3) news.push(`Los sueldos de tu liga subieron un ${by}%.`);
    if (sube[mia]) news.push(`Tu liga revisó el tope salarial: sube un ${sube[mia]}%.`);
}
function cuentaPuesto(was: number | null | undefined, now: number | null | undefined, news: string[]): void { if (was && now && now !== was) news.push(now < was ? `Tu liga subió al puesto ${now} del ranking mundial.` : `Tu liga bajó al puesto ${now} del ranking mundial.`); }
/** En un club amateur no se vende a nadie: al que la rompe lo viene a buscar una liga profesional, y el club cobra por haberlo formado. Uno por año, y no todos los años. */
function alProfesionalismo(prev: Career, c: Career, sale: Cierre, news: string[]): void {
    const l = ligaMia(prev); if (!l) return;
    const rng = createRng(hashSeed(`al-pro:${openSeed(prev)}:${prev.season}`)), base = rivalLevel(prev), at = puntos(c.sport, c.rk, l); if (!rng.chance(clamp(0.45 + (at - 55) / 60, 0.3, 0.75))) return;
    const p = c.squad.filter((q) => { const b = c.files[q.id]; return !!b && !b.pr && !b.prom && !q.esp && !q.leg && q.age >= 19 && q.age <= 27 && ovr(q) >= base + 1; }).sort((a, b) => ovr(b) + b.pot - ovr(a) - a.pot || a.id.localeCompare(b.id))[0]; if (!p) return;
    // El Súper Rugby Américas no se lo lleva: el que juega ahí vuelve a su club.
    let a = null as ReturnType<typeof destino>; for (let i = 0; i < 6 && (!a || a.id === 'sra'); i++) a = destino(c.sport, c.rk, l, rng);
    if (!a || a.id === 'sra') return;
    // Si toda esa liga es parte de esta misma carrera, se va a un club de ahí.
    const otros = a.clubs.filter((id) => id !== ME && id !== c.from), lejos = otros.filter((id) => !isAny(c, id)), van = lejos.length ? lejos : otros; if (!van.length) return;
    const club = rng.pick(van), pay = Math.round((purse(prev) * formacion(c.files[p.id].yrs, puntos(c.sport, c.rk, a))) / 5) * 5, name = nameOf(p);
    seVa(c, p); c.credits += pay; (sale.pro ??= []).push(`${name} (${a.name})`);
    news.push(`${name} se fue a ${clubOf(c, club).name}. El club cobró ${pay} créditos por haberlo formado.`);
}
/** Un año más: los jóvenes crecen, más si jugaron; de los 31 en adelante se pierde algo. `against`: el nivel de los
    rivales. El que juega seguido contra gente mejor aprende y le sube el techo: así un juvenil puede acompañar al club. */
function older(p: Player, rng: Rng, against: number, need: number, top: number) {
    p.age++;
    const played = p.pj >= need;
    if (played && p.esp !== 'navidad' && p.age <= 24 && p.pot < against) p.pot = clamp(p.pot + rng.int(0, 1), 0, top - 1);
    if (p.age <= 28 && ovrIn(p.sk, p.pos) < p.pot && (played || p.age <= 22)) {
        // De a poco: un pibe que juega suma uno o dos puntos por año, y desde los veinticinco casi nada. Se sortea a entero, porque subir medio punto cada habilidad las sube todas.
        const by = (p.age <= 21 ? rng.float(0.5, 1.6) : p.age <= 24 ? rng.float(0.2, 1) : rng.float(0, 0.3)) + (played ? 0.4 : 0), n = Math.min(p.pot - ovr(p), Math.floor(by + rng.next()));
        if (n > 0) grow(p, n, top);
    } else if (p.age >= 31) for (const k of ['vel', 'res', 'fue'] as SkillKey[]) p.sk[k] = clamp(p.sk[k] - rng.int(0, p.age - 29), 12, top);
}
function grow(p: Player, by: number, top: number) { for (const k of Object.keys(p.sk).sort() as SkillKey[]) p.sk[k] = Math.round(clamp(p.sk[k] + by * (k === 'pie' ? footOf(p.pos) : 1), 12, top)); }

/** Los de un club de afuera llevan anotado su país: de ahí salen los nombres. */
const local = (at: string | undefined, p: Player): Player => (at && at !== 'ARG' ? { ...p, from: at } : p);
/** De qué país es un jugador nuevo de la zona. En Mi Club, de cualquiera de la región. */
const born = (c: Career, rng: Rng): string | undefined => (c.real ? c.real.land : c.region ? rng.pick(regionInfo(c.region).folk) : undefined);

/* ---------- inferiores ---------- */
const nursery = (c: Career, fac = c.fac.inferiores): Nursery => ({ sport: c.sport, gender: c.gender, fac, born: (rng) => born(c, rng), mas: cantera(cambio(c.rk, ligaMia(c)?.id ?? '')) });
export const semilla = (c: Career) => openSeed(c);
const openSeed = (c: Career) => c.open?.seed ?? yearSeed(c);
/** Contra quiénes juegan las inferiores: los clubes de la liga. En la Liga Continental siguen jugando en casa, contra los más parejos. */
function youthRivals(c: Career, level: (id: string) => number, mine: number): string[] {
    if (igualQuePrimera(c)) return leagueOf(c).slice();
    const l = (c.div < 0 ? c.divs[0] : leagueOf(c)).filter((id) => id !== ME), near = l.slice().sort((a, b) => Math.abs(level(a) - mine) - Math.abs(level(b) - mine) || a.localeCompare(b)).slice(0, 11);
    return [ME, ...l.filter((id) => near.includes(id))];
}
const startLevel = (c: Career) => { const at = { ...c, adj: c.open?.adj ?? c.adj }; return (id: string) => levelOf(at, id); };
/** Las inferiores de este año. En una partida de antes salen de la semilla de la temporada, siempre iguales: no miran el plantel, que cambia. */
export function youthOf(c: Career): Youth {
    if (c.inf) return c.inf;
    const seed = openSeed(c), level = startLevel(c), l = (c.div < 0 ? c.divs[0] : leagueOf(c)).filter((id) => id !== ME), base = Math.round(l.reduce((v, id) => v + level(id), 0) / Math.max(1, l.length));
    const { kids, n } = openKids(nursery(c), seed, base, c.am && WIDE[c.sport]);
    return { kids, n, bets: [], used: 0, base, ids: youthRivals(c, level, base), lv: openLevels(c.sport, kids, seed, base, c.fac.inferiores, 0), sem: seed };
}
/** Los años que empezaron antes: si la Intermedia puede seguir el fixture de la Primera. Un torneo de una sola etapa, de un tamaño que entre en la tabla. */
const vanJuntas = (c: Career) => !c.real?.noa && c.div >= 0 && leagueOf(c).length > 2 && leagueOf(c).length <= 14;
/** Si las inferiores juegan el mismo torneo que la Primera. En la Liga Continental de las partidas de antes, no: se quedan en casa. */
const igualQuePrimera = (c: Career) => c.div >= 0 && leagueOf(c).length > 2;
/** El torneo de la Primera, para que lo jueguen igual las demás: rivales, fechas, conferencias y playoffs. Un playoff que se cruza con otra liga, o con otros grupos, se juega acá entre los propios. */
function molde(c: Career, whole: boolean): Molde {
    const ids = leagueOf(c), t = c.real?.noa ? noaTour(c, c.div, ids) : null, want = t ? t.cut : isReg(c, c.div) ? LOW_CUT : titleCut(c), cut = [8, 6, 4, 2].find((n) => n <= want && n < ids.length) ?? 0, q = conferences(c), form = koOf(c), l = t?.rounds ?? rounds(c);
    // Los playoffs del Apertura no adelantan a las demás: juegan el año de corrido.
    const past = Math.max(0, c.cal.slice(0, c.day).filter((d) => d.k === 'ascenso' || (!!c.real && d.k === 'copa')).length - (aperturaDe(c) ? cutDays(titleCut(c)) : 0));
    return { rounds: l, ids, cut, n: whole || c.closed ? l.length + 9 : leagueDays(c, c.day) + past, ...(q ? { conf: { names: q.names, of: q.of, ...(q.mode ? { mode: q.mode } : {}) } } : {}), ...(form ? { form } : {}), ...(t?.top ? { top: t.top } : {}), ...(t || bonusDe(c) === 'tres' ? { gap: true } : {}) };
}
/** Empieza el año de las inferiores: los torneos nuevos y las fichas otra vez enteras. */
function openYouth(c: Career) {
    if (!c.inf) { c.inf = youthOf(c); if (igualQuePrimera(c)) c.inf.junto = 2; return; }
    const level = startLevel(c), base = Math.round(homeLevel(c)), ids = youthRivals(c, level, base), l = ids.filter((id) => id !== ME), mean = l.reduce((v, id) => v + level(id), 0) / Math.max(1, l.length);
    delete c.inf.dia; delete c.inf.llamados; delete c.inf.junto; delete c.inf.subio; delete c.inf.sel;
    c.inf = { ...c.inf, ...(igualQuePrimera(c) ? { junto: 2 as const } : {}), bets: [], used: 0, base, ids, lv: openLevels(c.sport, c.inf.kids, openSeed(c), base, c.fac.inferiores, base - mean) };
}
/** Cierra el año de las inferiores, y devuelve a los que suben. `prev` es la temporada que terminó. */
function turnYouth(prev: Career, c: Career, level: number, news: string[], names: { lasts: Set<string>; fulls: Set<string> }): Player[] {
    const y = youthOf(prev), tours = youthTours(prev, true), won = tours.filter((t) => t.champion === ME);
    for (const t of won) news.push(`La ${t.name} salió campeona.`);
    // La M19 campeona de su región juega el Veco Villegas contra las de las otras.
    const liga = prev.real?.tiers[prev.div]?.id, de19 = tours.findIndex((t) => t.id === 'inf-m19');
    if (liga && prev.sport === 'rugby' && prev.gender === 'm' && vaAlVeco(liga) && won.includes(tours[de19])) {
        const lv = startLevel(prev), mio = Math.round(homeLevel(prev)) + (y.lv[de19] ?? 0), of = (id: string) => (id === ME ? mio : lv(id)), v = jugarVeco(zonasVeco(openSeed(prev), { liga, id: ME }), 4, (k, h, a, ko) => quick('rugby', h, a, of(h), of(a), createRng(hashSeed(`${openSeed(prev)}:veco:${k}:${h}:${a}`)), ko));
        news.push(v.campeon === ME ? `La M19 ganó el ${VECO}, contra los campeones de las otras regiones.` : v.final?.includes(ME) ? `La M19 perdió la final del ${VECO}.` : `La M19 jugó el ${VECO} y no pasó de la zona.`);
    }
    const { kids, n, rise, paid } = turnKids(nursery(c), y, openSeed(prev), Math.round(level), Math.max(0, Math.min(prev.am ? cuantosSuben(prev) : 2, squadMax(c) - c.squad.length)), c.staff.formador, won.map((t) => t.id.slice(4)), names, c.am && { ages: WIDE[c.sport], ok: listo(c) });
    c.inf = { ...y, kids, n, sem: y.sem ?? openSeed(prev) };
    // El que ya tendría más de 35 no hace falta recordarlo.
    if (c.inf.fuera) c.inf.fuera = c.inf.fuera.filter((id) => c.season - Number(/^pl-(-?\d+)-/.exec(id)?.[1] ?? c.season) < 36);
    const l = paid.filter((q) => q.by > 0).sort((a, b) => b.by - a.by || a.p.id.localeCompare(b.p.id));
    if (l.length) news.push(`Tus fichas rindieron: ${l.map((q) => `${nameOf(q.p)} creció ${q.by}`).join(', ')}.`);
    return rise;
}
/** Los nombres de las divisiones de este club. */
export const youthNames = (c: Career) => divisionsOf(c.sport, c.real ? ['ARG', 'URU', 'CHI', 'PAR'].includes(c.real.land) : !c.region || c.region === 'sa');
/** Los torneos de las inferiores, a la altura del año en la que está el club. */
export function youthTours(c: Career, whole = false): Around[] {
    const y = youthOf(c), n = c.real?.noa, level = startLevel(c), done = whole || c.closed ? 1 : n ? (n.stage - 1 + paceOf(c, true)) / 2 : paceOf(c);
    const con: Molde | undefined = y.junto === 2 && igualQuePrimera(c) ? molde(c, whole) : y.junto && vanJuntas(c) ? { rounds: rounds(c), ids: leagueOf(c), n: whole || c.closed ? rounds(c).length : leagueDays(c, c.day) } : undefined;
    return youthNames(c).map((d, k) => youthTour(c.sport, y, d, k, ME, openSeed(c), level, done, y.junto === 2 || d.to > 90 ? con : undefined));
}
/** Lo que jugaron hoy la Intermedia y la Preintermedia. El que la rompe da un paso adelante, si es juvenil. */
function jornada(prev: Career, c: Career, ids: string[]) {
    const y = c.inf!; delete y.dia; if (c.closed) return;
    const was = youthTours(prev), l = youthTours(c), dia: Jugo[] = [], up = new Set(ids), free = c.squad.filter((p) => !up.has(p.id) && !p.inj && !p.sel);
    (['int', 'pre'] as const).forEach((d, i) => {
        const mio = (t: Around | undefined) => (t ? [...t.results, ...t.ko.flat()] : []).filter((r) => r.h === ME || r.a === ME), id = `inf-${d}`, now = mio(l.find((t) => t.id === id)), r = now.at(-1); if (!r || now.length <= mio(was.find((t) => t.id === id)).length) return;
        const home = r.h === ME, my = home ? r.hs : r.as, tries = home ? r.ht : r.at, kids = y.kids.filter((p) => p.age >= RISE_AGE && !afuera(y, p.id) && !dia.some((q) => q.fig?.id === p.id) && (i ? divisionOf(c.sport, p, y.base) !== 'int' : divisionOf(c.sport, p, y.base) === 'int'));
        const fig = figuraDe(c.sport, hashSeed(`${openSeed(c)}:${d}:${c.day}`), [my, home ? r.as : r.hs], c.sport === 'hockey' ? my : tries, kids, i ? [] : free);
        dia.push({ d, rival: home ? r.a : r.h, r: [my, home ? r.as : r.hs], ...(fig ? { fig } : {}) });
    });
    for (const q of dia) if (rompio(q)) { const p = y.kids.find((z) => z.id === q.fig!.id); if (p && ovr(p) < p.pot) ovrGrow(p); }
    if (dia.length) y.dia = dia;
}
/** Un juvenil que la rompió en la última fecha y puede subir sin gastar una ficha. */
export const llamado = (c: Career, id: string): boolean => !c.am && !c.closed && !!c.inf?.dia?.some((q) => rompio(q) && q.fig!.id === id) && (c.inf.llamados ?? 0) < LLAMADOS;
/** Cuántas fichas quedan para este año. */
export const betsLeft = (c: Career) => { const y = youthOf(c); return c.closed ? 0 : BETS - y.used - y.bets.length; };
/** Le pone una ficha a uno de inferiores, o se la saca. */
export function bet(prev: Career, id: string): Career {
    const c = copy(prev), y = (c.inf ??= youthOf(prev)), on = y.bets.includes(id);
    if (c.closed || !y.kids.some((p) => p.id === id) || (!on && betsLeft(c) < 1)) return prev;
    y.bets = on ? y.bets.filter((q) => q !== id) : [...y.bets, id];
    return c;
}
/** Por qué no puede subir a Primera todavía, o null. */
export function riseBlock(c: Career, p: Kid): string | null {
    if (p.age < RISE_AGE) return `Sube desde los ${RISE_AGE}`;
    if (c.inf && afuera(c.inf, p.id)) return `Está con la ${juvenil(c.sport)}`;
    if (!c.am && (llamado(c, p.id) || youthOf(c).bets.includes(p.id))) return c.squad.length >= squadMax(c) ? 'El plantel está completo' : null;
    return cupoBlock(c);
}
/** Cuántos más pueden subir este año sin gastar una ficha. */
export const cupoLeft = (c: Career) => (c.closed ? 0 : Math.max(0, SUBEN - (c.am ? c.am.mano : c.inf?.subio ?? 0)));
const cupoBlock = (c: Career): string | null => (c.closed ? 'Terminó la temporada' : cupoLeft(c) < 1 ? `Ya subiste ${SUBIR} este año` : c.squad.length >= squadMax(c) ? 'El plantel está completo' : null);
const gasta = (c: Career, y: Youth) => { if (c.am) c.am.mano++; else y.subio = (y.subio ?? 0) + 1; };
/** Sube a Primera. La ficha se gasta. */
export function raise(prev: Career, id: string): Career {
    const c = copy(prev), y = (c.inf ??= youthOf(prev)), p = y.kids.find((q) => q.id === id);
    if (!p || riseBlock(c, p)) return prev;
    // Si tenía una ficha se gasta la ficha; si no, sube porque lo llamaron.
    if (c.am) c.am.mano++; else if (y.bets.includes(id)) y.used++; else if (llamado(c, id)) y.llamados = (y.llamados ?? 0) + 1; else gasta(c, y);
    y.kids = y.kids.filter((q) => q !== p); y.bets = y.bets.filter((q) => q !== id);
    c.squad.push(toPlayer(p)); c.files[id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season + 2, was: p.was, ...(c.am ? gratis(p) : {}) };
    return c;
}

/* ---------- planteles de las inferiores ---------- */
const afuera = (y: Youth, id: string) => !!y.sel && y.sel.left > 0 && y.sel.ids.includes(id);
/** De dónde es cada uno: un prospecto, alguien que completa el plantel o uno de Primera que bajó. */
export interface Ficha { p: Player; de: 'prospecto' | 'plantel' | 'primera'; /** Está con la selección juvenil. */ sel?: true }
/** Los treinta de cada división, de mejor a peor. */
export function planteles(c: Career): { id: string; l: Ficha[] }[] {
    const y = youthOf(c), at = (p: Player) => divisionOf(c.sport, p, y.base), bajos = y.abajo ?? [], ya: Record<string, Player[]> = { int: bajos.map((q) => q.p) };
    for (const p of y.kids) (ya[at(p)] ??= []).push(p);
    const mas = completar({ ...nursery(c), sem: y.sem ?? openSeed(c), season: c.season, base: y.base, fuera: y.fuera ?? [], club: c.from }, ya);
    return divisionsOf(c.sport).map((d) => ({ id: d.id, l: [
        ...(ya[d.id] ?? []).map((p): Ficha => ({ p, de: bajos.some((q) => q.p === p) ? 'primera' : 'prospecto', ...(afuera(y, p.id) ? { sel: true as const } : {}) })), ...(mas[d.id] ?? []).map((p): Ficha => ({ p, de: 'plantel' })),
    ].sort((a, b) => ovr(b.p) - ovr(a.p) || a.p.id.localeCompare(b.p.id)) }));
}
/** Los planteles de las inferiores de otro club de la liga: gente propia de cada uno, siempre la misma. */
export function plantelesDe(c: Career, id: string): { id: string; l: Player[] }[] {
    if (id === ME) return planteles(c).map((d) => ({ id: d.id, l: d.l.map((q) => q.p) }));
    const l = completar({ ...nursery(c, 1), sem: hashSeed(`inf:${id}`), season: c.season, base: levelOf(c, id), fuera: [], club: id }, {});
    return divisionsOf(c.sport).map((d) => ({ id: d.id, l: (l[d.id] ?? []).slice().sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id)) }));
}
/** Por qué uno de inferiores no puede subir, o null. */
export function subirBlock(c: Career, f: Ficha): string | null {
    if (f.de === 'primera') return c.closed ? 'Terminó la temporada' : c.squad.length >= squadMax(c) ? 'El plantel está completo' : null;
    if (f.de === 'prospecto') return riseBlock(c, f.p as Kid);
    return f.p.age < RISE_AGE ? `Sube desde los ${RISE_AGE}` : cupoBlock(c);
}
/** Sube a Primera a cualquiera de inferiores. */
export function subir(prev: Career, f: Ficha): Career {
    if (subirBlock(prev, f)) return prev;
    if (f.de === 'prospecto') return raise(prev, f.p.id);
    const c = copy(prev), y = (c.inf ??= youthOf(prev));
    if (f.de === 'primera') return vuelve(c, f.p.id) ? c : prev;
    if (y.fuera?.includes(f.p.id)) return prev;
    y.sem ??= openSeed(c); (y.fuera ??= []).push(f.p.id); gasta(c, y);
    const p: Player = { ...f.p, sk: { ...f.p.sk }, look: { ...f.p.look }, id: `inf-${f.p.id}` };
    c.squad.push(p); c.files[p.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season + 1, was: ovr(p), ...(c.am ? gratis(p) : {}) };
    return c;
}
/** El que había bajado vuelve al plantel, con todo lo que tenía. */
function vuelve(c: Career, id: string): boolean {
    const y = c.inf!, q = y.abajo?.find((x) => x.p.id === id); if (!q) return false;
    // En un club amateur, lo que jugó en la Intermedia no cuenta como haber faltado.
    c.squad.push(q.p); c.files[id] = { ...q.b, ...(c.am ? { fuera: (q.b.fuera ?? 0) + q.f } : {}) };
    y.abajo = y.abajo!.filter((x) => x !== q); if (!y.abajo.length) delete y.abajo;
    return true;
}
/** Al terminar el año todos vuelven a Primera: ahí se ven los contratos y quién sigue. */
const vuelven = (c: Career) => { for (const q of [...(c.inf?.abajo ?? [])]) vuelve(c, q.p.id); };
/** Por qué uno de Primera no puede bajar a la Intermedia, o null. */
export function bajarBlock(c: Career, id: string): string | null {
    const i = c.squad.findIndex((p) => p.id === id), p = c.squad[i];
    if (!p || c.closed) return 'Terminó la temporada';
    if (i < once(c)) return 'Es titular';
    if (p.sel) return p.sel === SIETE ? 'Está en el seven' : 'Está con su selección';
    if (p.inj) return p.ban ? 'Está con suspensión' : 'Se está recuperando';
    if (c.files[id]?.pr) return 'Está a préstamo';
    if (c.bid?.pid === id || c.ask?.pid === id) return 'Tiene algo para resolver en Inicio';
    if (c.squad.length <= minSquad(c.sport)) return 'Es el plantel mínimo';
    return c.squad.filter((q) => q.pos === p.pos && !q.inj && !q.sel).length <= needs(c, p.pos) ? 'Hace falta en su puesto' : null;
}
/** Baja a la Intermedia a sumar minutos. Sigue siendo del plantel: el contrato y lo que jugó van con él. */
export function bajar(prev: Career, id: string): Career {
    if (bajarBlock(prev, id)) return prev;
    const c = copy(prev), y = (c.inf ??= youthOf(prev)), b = c.files[id], p = drop(c, c.squad.findIndex((q) => q.id === id));
    delete c.files[id]; y.abajo = [...(y.abajo ?? []), { p, b, f: 0, sube: 0 }];
    return c;
}
/** Deja que suban y bajen solos, o vuelve a decidirlo el técnico. */
export function setAuto(prev: Career, on: boolean): Career { const c = copy(prev), y = (c.inf ??= youthOf(prev)); if (on) y.auto = 1; else delete y.auto; return c; }
/** Una fecha más en la Intermedia: descansan, y los más jóvenes mejoran jugando. */
function ritmo(c: Career) {
    // En Mi Club el que ya subió es una carta: descansa, pero no crece.
    for (const q of c.inf!.abajo ?? []) {
        q.p.energy = clamp(Math.round(q.p.energy + recover(c, q.p)), 0, 100); if (q.p.inj > 0) { q.p.inj--; continue; }
        q.f++; if (!c.ut && q.f % RITMO === 0 && q.sube < 2 && q.p.age <= RITMO_AGE && ovr(q.p) < q.p.pot) { grow(q.p, 1, roof(c)); q.sube++; }
    }
}
/** Las ventanas de la selección juvenil: se van unas fechas y vuelven mejores. */
function ventana(c: Career) {
    const y = c.inf!, s = y.sel, land = c.real?.land ?? 'ARG', name = juvenil(c.sport); if (c.day >= c.cal.length) { if (s) { s.ids = []; s.left = 0; } return; }
    if (s?.left && --s.left === 0) {
        const l = y.kids.filter((p) => s.ids.includes(p.id)); s.ids = [];
        for (const p of l) { p.pot = Math.min(98, p.pot + 1); if (ovr(p) < p.pot) ovrGrow(p); }
        if (l.length) c.news.push(`Volvieron de la ${name}, con más ritmo: ${l.map(nameOf).join(', ')}.`);
    }
    const v = s?.v ?? 0; if (v >= VENTANAS.length || c.day !== Math.floor(c.cal.length * VENTANAS[v])) return;
    const l = convocados(c.sport, c.gender, y.kids, land, (n) => (amateurs(c) ? toWorld(n) : n)), ids = l.map((q) => q.p.id);
    y.sel = { v: v + 1, ids, left: ids.length ? DURA : 0, fue: [...new Set([...(s?.fue ?? []), ...ids])] };
    for (const pais of [...new Set(l.map((q) => q.pais))].sort()) c.news.push(`Convocados a la ${name} de ${pais} por ${DURA} fechas: ${l.filter((q) => q.pais === pais).map((q) => nameOf(q.p)).join(', ')}.`);
}
/** De qué selección juvenil es uno, para mostrarlo. */
export const selDe = (c: Career, p: Player): string => `${juvenil(c.sport)} de ${paisDe(c.sport, c.gender, p.from ?? c.real?.land ?? 'ARG') ?? 'su país'}`;
/** Suben y bajan solos: a lo sumo uno para cada lado por fecha, y nunca toca a los titulares. */
function mover(c: Career) {
    const y = c.inf!, S = STARTERS[c.sport], day = S + BENCH[c.sport], libre = (p: Player) => !p.inj && !p.sel, sano = (pos: Player['pos']) => c.squad.filter((p) => p.pos === pos && libre(p));
    const peor = (pos: Player['pos']) => sano(pos).sort((a, b) => ovr(a) - ovr(b) || a.id.localeCompare(b.id))[0], corto = POSITIONS[c.sport].filter((q) => sano(q).length < needs(c, q));
    const trae = (id: string, why: string) => { const p = c.squad.find((q) => q.id === id)!; c.news.push(why ? `${nameOf(p)} sube a Primera: faltaba gente en su puesto.` : `${nameOf(p)} sube a Primera: se lo ganó en las inferiores.`); };
    const pone = (n: Career) => { Object.assign(c, n); return c.squad[c.squad.length - 1].id; };
    const room = c.squad.length < squadMax(c), back = (y.abajo ?? []).filter((q) => libre(q.p)).sort((a, b) => ovr(b.p) - ovr(a.p) || a.p.id.localeCompare(b.p.id));
    const vino = room && (back.find((q) => corto.includes(q.p.pos)) ?? back.find((q) => q.f >= RITMO && ovr(q.p) > ovr(peor(q.p.pos) ?? q.p) + 1));
    if (vino) { const falta = corto.includes(vino.p.pos); vuelve(c, vino.p.id); trae(vino.p.id, falta ? 'falta' : ''); }
    else if (room && cupoLeft(c) > 0) {
        if (corto.length) {
            const f = planteles(c).flatMap((d) => d.l).filter((q) => q.p.pos === corto[0] && q.de !== 'primera' && !subirBlock(c, q)).sort((a, b) => ovr(b.p) - ovr(a.p) || a.p.id.localeCompare(b.p.id))[0];
            if (f) trae(pone(subir(c, f)), 'falta');
        } else {
            // El que ya es mejor que el último de su puesto.
            const k = y.kids.filter((p) => !riseBlock(c, p) && ovr(p) > ovr(peor(p.pos) ?? p) + 1).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id))[0];
            if (k) trae(pone(raise(c, k.id)), '');
        }
    }
    const baja = c.squad.slice(day).filter((p) => p.age <= RITMO_AGE && p.energy >= 95 && c.squad.length > day + 2 && !bajarBlock(c, p.id) && peor(p.pos) === p && sano(p.pos).length > needs(c, p.pos) + 1).sort((a, b) => ovr(a) - ovr(b) || a.id.localeCompare(b.id))[0];
    if (baja) { Object.assign(c, bajar(c, baja.id)); c.news.push(`${nameOf(baja)} baja a la Intermedia a sumar minutos.`); }
}

/* ---------- sobres ---------- */
/** Los sobres que se venden, y lo que hace falta de la partida para armarlos. */
export const shopOf = (c: Career): Shop => ({ sport: c.sport, gender: c.gender, into: amateurs(c) ? toLocal : (v) => v, see: shownIn(c), even: c.even });
/** Los premios acompañan a la división. En rugby, `bronce` y `plata` son el sobre de la valoración de los rivales, y `oro` el que sigue. */
type Prize = /** El más barato. */ 'base' | 'bronce' | 'plata' | 'oro' | 'desafio' | /** El de los equipos de la temporada. */ 'tots';
function prizePack(c: Career, size: Prize): Pack {
    if (size === 'tots') return packable(c) ? 'tots' : 'oro';
    if (size === 'base') return c.sport === 'rugby' && !c.even ? prizePack(c, 'bronce') : 'bronce';
    if (c.sport !== 'rugby') return size === 'desafio' ? 'plata' : size;
    const l = packsFor(c.sport, c.even), at = l.findIndex((q) => q.id === bandOf(shownIn(c)(rivalLevel(c) + (size === 'bronce' ? -2 : 1)), c.even));
    // Con las regiones a la par, el desafío de la semana no regala oro.
    if (c.even && size === 'desafio') return l[Math.min(at, l.length - 2)].id;
    return l[Math.min(l.length - 1, at + (size === 'oro' ? 1 : 0))].id;
}
export function gift(c: Career, size: Prize, why: string) {
    if (!c.ut) return;
    const id = prizePack(c, size); c.ut.own[id] = (c.ut.own[id] ?? 0) + 1; c.news.push(`Ganaste un sobre ${id === 'tots' ? SEASON.name : packsFor(c.sport).find((q) => q.id === id)!.name} ${why}.`);
}
/** Cuando eran siete franjas: a qué sobre de hoy corresponde cada uno, por la valoración que traía. */
const SEVEN: Record<string, Pack> = { basico: 'basico', bronce: 'bronce', plata: 'bronce', oro: 'plata', platino: 'oro', esmeralda: 'oro', leyenda: 'oro' };
/** En rugby los sobres pasaron a ir por valoración: los que estaban sin abrir se cambian por los de la división, y los de las siete franjas por los que traen esa gente. */
function byRating(c: Career): Career {
    if (!c.ut || c.sport !== 'rugby' || c.ut.abs === 2) return c;
    if (c.ut.abs) {
        const own: Ut['own'] = {}, { open } = c.ut; for (const k of Object.keys(SEVEN)) { const n = c.ut.own[k as Pack] ?? 0; if (n) own[SEVEN[k]] = (own[SEVEN[k]] ?? 0) + n; }
        return { ...c, ut: { ...c.ut, own, open: open && { ...open, pack: SEVEN[open.pack] ?? open.pack }, abs: 2 } };
    }
    const own: Ut['own'] = {}; for (const size of ['bronce', 'plata', 'oro'] as const) { const n = c.ut.own[size] ?? 0, id = prizePack(c, size); if (n) own[id] = (own[id] ?? 0) + n; }
    return { ...c, ut: { ...c.ut, own, abs: 2 } };
}
/** En Mi Club ya no hay Super Rugby Américas: a los que salieron de una de esas franquicias les queda el club del que vienen. Nadie se va del plantel. */
function homeward(c: Career): Career {
    if (c.real || c.sport !== 'rugby' || c.gender !== 'm') return c;
    const from = (p: Player) => !!p.club && isFranchise(p.club), l = [...c.squad, ...(c.tr?.list ?? []).map((q) => q.p), ...(c.ut?.open?.cards ?? [])];
    if (!l.some(from) && !c.ut?.album.some(isFranchise) && !Object.keys(c.gone ?? {}).some(isFranchise)) return c;
    const at = (p: Player): Player => { if (!from(p)) return p; const { club, ...rest } = p, [first, last] = p.aka ?? [p.first, p.last], home = originOf(club!, `${first} ${last}`); return home ? { ...rest, club: home } : rest; };
    const o: Career = { ...c, squad: c.squad.map(at) };
    if (c.tr) o.tr = { ...c.tr, list: c.tr.list.map((q) => ({ ...q, p: at(q.p) })) };
    if (c.ut) {
        // En el álbum, cada franquicia deja su lugar al club de uno de los suyos: la cuenta no baja.
        const album = c.ut.album.filter((id) => !isFranchise(id)), here = new Set([...album, ...o.squad.map((p) => p.club)]);
        for (const id of c.ut.album.filter(isFranchise)) { const homes = [...new Set(proCards(id).map((p) => p.club!))].filter((q) => !album.includes(q)), q = homes.find((x) => here.has(x)) ?? homes[0]; if (q) album.push(q); }
        o.ut = { ...c.ut, album, open: c.ut.open && { ...c.ut.open, cards: c.ut.open.cards.map(at) } };
    }
    if (c.gone) {
        const gone: Record<string, string[]> = {};
        for (const [id, names] of Object.entries(c.gone)) for (const n of names) { const to = isFranchise(id) ? originOf(id, n) : id; if (to) (gone[to] ??= []).push(n); }
        o.gone = gone;
    }
    return o;
}
/** Si el club puede abrir el sobre de los equipos de la temporada. */
export const packable = (c: Career) => !!c.ut && !!c.even && c.sport === 'rugby' && c.gender === 'm';
/** Por qué no se puede abrir, o null. */
export function packBlock(c: Career, pack: Pack): string | null {
    if (!c.ut) return 'Los sobres son de Mi Club';
    if (pack === 'tots' && !packable(c)) return 'Es para clubes con las regiones a la par';
    if (c.ut.open) return 'Primero cerrá el que abriste';
    if ((c.ut.own[pack] ?? 0) > 0) return null;
    const cost = packCost(pack, shopOf(c));
    return cost > c.credits ? `Faltan ${(cost - c.credits).toLocaleString('es-AR')} créditos` : null;
}
/** Abre uno ganado o, si no hay, lo compra. Lo que salió queda guardado hasta elegir. Los repetidos pasan solos a la lista de traspasos. */
/** Los clubes como son para todo el mundo: sin lo que subieron o bajaron en esta partida. De acá salen los sobres: el mismo
    jugador vale lo mismo en cualquier dispositivo, y recién crece cuando ya es tuyo. */
const everywhere = (c: Career): Career => ({ ...c, adj: {}, conti: undefined, champs: null });
/** El nivel y el plantel de cada club como son para todo el mundo: de acá salen los que vende el juego. */
export const paraVender = (c: Career) => { const at = everywhere(c); return { nivel: (id: string) => shownIn(c)(levelOf(at, id)), plantel: (id: string) => cardsFrom(at, id) }; };
export function openPack(prev: Career, pack: Pack): Career {
    if (packBlock(prev, pack)) return prev;
    const c = copy(prev), shop = shopOf(c), ut = c.ut!, own = ut.own[pack] ?? 0, nth = ut.seen?.[pack] ?? 0, at = everywhere(c);
    // Lo que trae cada sobre del año ya está decidido: volver a una copia de la partida no lo cambia.
    const rng = createRng(hashSeed(`sobre:${openSeed(c)}:${pack}:${nth}`)); ut.seen = { ...ut.seen, [pack]: nth + 1 };
    if (own > 0) ut.own[pack] = own - 1; else { ut.bought++; c.credits -= packCost(pack, shop); }
    const lists = new Map<string, Player[]>(), squad = (id: string) => { if (!lists.has(id)) lists.set(id, cardsFrom(at, id)); return lists.get(id)!; }, teamAvg = (l: Player[]) => l.reduce((a, p) => a + ovr(p), 0) / (l.length || 1);
    const out = cards(rng, pack, () => `yo-${c.nextId++}`, { ...taken(c), ...shop, top: roof(c), level: (q) => shop.see(c.even && isFranchise(q.id) ? teamAvg(squad(q.id)) : levelOf(at, q.id)), squad: (q) => squad(q.id), logros: [...logrosFor(c), ...totwFor(c)], mine: c.squad.filter((p) => p.club), legends: legendsFor(c), bests: bestsFor(c), tots: totsFor(c) });
    // Aparte de los jugadores, una mejora: queda guardada hasta que se usa.
    const mej = sortear(`${openSeed(c)}:${pack}:${nth}`, c.fac.entrenamiento); ut.mej = [...(ut.mej ?? []), mej];
    ut.open = { pack, cards: out.cards, ...(out.rep.length ? { rep: out.rep } : {}), mej };
    if (out.rep.length) (c.tr ??= { list: [], buy: null }).list.push(...out.cards.filter((p) => out.rep.includes(p.id)).map((p) => ({ p: { ...p }, rep: true, cap: cardSale(pack, p, shop) })));
    return c;
}
/** Los de una franquicia con las regiones a la par: lo que valen en ella o, si en su club valen más, eso. */
function evenPros(c: Career, id: string): Player[] {
    const at = { ...c, gone: undefined }, teams = new Map<string, Player[]>(), of = (club: string) => { if (!teams.has(club)) teams.set(club, teamFor(at, club, levelOf(at, club), true).players); return teams.get(club)!; };
    return proCards(id).map((p) => { const h = of(p.club!).find((q) => full(q) === full(p) && q.pos === p.pos); return h && ovr(h) > ovr(p) ? { ...p, sk: { ...h.sk }, pot: Math.max(h.pot, p.pot) } : p; });
}
/** Los que pueden salir en una carta de ese club. Los de una franquicia salen con el club del que vienen y lo que valen en ella, así que no se repiten entre los de su club. */
function cardsFrom(c: Career, id: string): Player[] {
    if (c.sport !== 'rugby' || c.gender !== 'm') return teamFor(c, id, levelOf(c, id), true).players;
    if (isFranchise(id) && c.even) return evenPros(c, id).filter((p) => !idos(c, p.club!)?.includes(full(p)));
    if (isFranchise(id)) return proCards(id).filter((p) => !idos(c, p.club!)?.includes(full(p))).map((p) => (amateurs(c) ? locally(p, LOCAL_TOP) : p));
    const pros = new Set(prosOf(id).map((q) => q.key)); return teamFor(c, id, levelOf(c, id), true).players.filter((p) => !pros.has(full(p)));
}
/** Todos los de un club como salen en los sobres, también los que juegan en una franquicia. Del mejor al peor. */
export function genteDe(c: Career, id: string): Player[] {
    const at = everywhere(c), men = c.sport === 'rugby' && c.gender === 'm', pros = men && !isFranchise(id) ? [...new Set(prosOf(id).map((q) => q.from))].sort().flatMap((f) => cardsFrom(at, f).filter((p) => p.club === id)) : [], got = new Set(pros.map(full));
    return [...pros, ...cardsFrom(at, id).filter((p) => !got.has(full(p)))].sort((a, b) => ovr(b) - ovr(a) || full(a).localeCompare(full(b)) || a.id.localeCompare(b.id));
}
/** Las leyendas que todavía no están en el club, como se guardan en esta partida. */
export function legendsFor(c: Career): Player[] {
    if (c.sport !== 'rugby' || c.gender !== 'm') return [];
    const { fulls } = taken(c), up = amateurs(c); return legendsLeft((f, l) => fulls.has(claveOf({ first: f, last: l }))).map((q) => (up ? locally(legendPlayer(q), LOCAL_TOP) : legendPlayer(q)));
}
/** Las versiones especiales que todavía no tiene tu club. */
export function logrosFor(c: Career): Player[] {
    if (!c.even || c.gender !== 'm') return [];
    const at = everywhere(c), got = new Set([...c.squad, ...(c.tr?.list ?? []).map((q) => q.p), ...c.ex.map((q) => q.p)].filter((p) => p.esp).map(claveOf));
    return LOGROS.filter((q) => q.club !== c.you.id && !got.has(claveOf(q))).flatMap((q) => { const is = (x: Player) => x.first === q.first && x.last === q.last, pro = prosOf(q.club).find((x) => x.first === q.first && x.last === q.last), p = (pro ? evenPros(at, pro.from) : teamFor(at, q.club, levelOf(at, q.club), true).players).find(is); return p ? [{ ...fresh(p, `logro-${q.club}-${p.last}`), esp: 'mejor' as const, club: q.club }] : []; }).map((p) => lograda(p, logroOf(p.club, p)!));
}
/** Las del equipo de la semana que todavía no tiene tu club. */
export function totwFor(c: Career): Player[] {
    const got = new Set([...c.squad, ...(c.tr?.list ?? []).map((q) => q.p)].filter((p) => p.esp === 'semana').map((p) => `${p.club}|${claveOf(p)}`));
    return totwCards(c, TOTW.filter((q) => q.club !== c.you.id && !got.has(`${q.club}|${claveOf(q)}`)));
}
/** Las cartas del equipo de la semana, las tengas o no: lo que vale hoy cada uno en su club y un punto más. El que no entra entre los del partido, desde lo que vale en su plantel. */
export function totwCards(c: Career, l: Totw[]): Player[] {
    if (!c.even || c.sport !== 'rugby' || c.gender !== 'm') return [];
    const at = everywhere(c), teams = new Map<string, Player[]>();
    const of = (club: string) => { if (!teams.has(club)) teams.set(club, teamFor(at, club, levelOf(at, club), true).players); return teams.get(club)!; };
    return l.flatMap((q) => {
        const id = `totw-${q.n}-${q.club}-${q.last}`, k = squadOf(q.club)?.[q.pos]?.find((x) => x.first === q.first && x.last === q.last), land = countryOf(q.club, 'pro');
        const p = of(q.club).find((x) => x.first === q.first && x.last === q.last) ?? (k && { ...starPlayer(id, q.pos, k, k.from ?? land), ...(k.from ? { from: k.from } : {}) }); if (!p) return [];
        const from = p.from ?? land; return [{ ...semanal(fresh(p, id), q), ...(from !== 'ARG' ? { from } : {}) }];
    });
}
/** Las del equipo de la temporada que todavía no tiene tu club. Solo con las regiones a la par: ahí valen lo mismo para todos. */
export function totsFor(c: Career): Player[] {
    if (!c.even || c.sport !== 'rugby' || c.gender !== 'm') return [];
    const got = new Set([...c.squad, ...(c.tr?.list ?? []).map((q) => q.p)].filter((p) => p.esp === 'tots').map((p) => `${p.club}|${claveOf(p)}`));
    return TOTS.filter((q) => !got.has(`${q.p.club}|${claveOf(q.p)}`)).map((q) => q.p);
}
/** Los de lo mejor de 2026 que no están en el club, ni con su carta de siempre ni con otro nombre puesto. */
export function bestsFor(c: Career): Player[] {
    if (c.sport !== 'rugby' || c.gender !== 'm') return [];
    const { fulls } = taken(c), up = amateurs(c), was = new Set([...c.squad, ...(c.tr?.list ?? []).map((q) => q.p)].flatMap((p) => (p.aka ? [claveOf({ first: p.aka[0], last: p.aka[1] })] : [])));
    return mejoresLeft((f, l) => { const n = claveOf({ first: f, last: l }); return fulls.has(n) || was.has(n); }).map((q) => (up ? locally(mejorPlayer(q), LOCAL_TOP) : mejorPlayer(q)));
}
/** Los del sobre abierto que todavía son para decidir: los repetidos ya están en la lista de traspasos. */
export const freshCards = (c: Career): Player[] => { const o = c.ut?.open; return o ? o.cards.filter((p) => !o.rep?.includes(p.id)) : []; };
/** Se queda con todos los del sobre: van a la reserva. Cada tantos clubes distintos en el álbum, un sobre de premio. */
export function keepCards(prev: Career): Career {
    if (!prev.ut?.open) return prev;
    const c = copy(prev), ut = c.ut!, l = freshCards(c), pack = ut.open!.pack; ut.open = null; c.news = [];
    for (const p of l) welcome(c, p, pack);
    if (l.length) c.news.unshift(l.length > 1 ? `Se suman ${l.length} jugadores. Están en la reserva.` : `${nameOf(l[0])} se suma al plantel. Está en la reserva.`);
    return c;
}
/** Firma uno del sobre: su club entra en el álbum, y hasta que juegue vale lo del sobre. */
export function welcome(c: Career, p: Player, pack: Pack) {
    // Si ya tenés una versión mejor del mismo jugador, la que llega va a la lista de traspasos.
    const was = peorQue(c, p); if (was) { (c.tr ??= { list: [], buy: null }).list.push({ p: { ...p }, rep: true, cap: cardSale(pack, p, shopOf(c)) }); enElAlbum(c, p); return; }
    const id = join(c, p), b = c.files[id]; Object.assign(b, { cap: cardSale(pack, p, shopOf(c)), hold: b.pj + c.squad.find((q) => q.id === id)!.pj + CAP_GAMES }); enElAlbum(c, p);
}
/** El club de una carta entra en el álbum de clubes. */
export function enElAlbum(c: Career, p: Player) {
    const ut = c.ut!;
    if (p.club && !ut.album.includes(p.club)) { ut.album.push(p.club); if (ut.album.length % ALBUM_STEP === 0) gift(c, 'bronce', `por llegar a ${ut.album.length} clubes en el álbum`); }
}
/** Uno que llega de otro club: firma y, en el Modo carrera, su club pone a otro del mismo puesto y la misma valoración. */
export function join(c: Career, p: Player, bio?: Bio): string {
    // La versión especial ocupa el lugar de la que ya tenías: es el mismo jugador. La de antes pasa a la lista de traspasos.
    const was = c.ut && (p.esp === 'mejor' || p.esp === 'tots' || p.esp === 'semana' || p.esp === 'anio') ? igualDe(c, p) : -1; if (was >= 0) return releva(c, was, p, bio?.cap);
    const now = c.season + (c.closed ? 1 : 0);
    c.squad.push({ ...p }); c.files[p.id] = bio ? { ...bio, end: Math.max(bio.end, now) } : { since: now, yrs: 0, pj: 0, g: 0, end: now + 1 };
    if (bio || !p.club || !CLUBS[c.sport].some((q) => q.id === p.club)) return p.id;
    // En Mi Club se juntan cartas: el jugador sigue en su club, y puede haber uno igual enfrente.
    if (c.ut) return p.id;
    // Puede haber dos con la misma inicial y el mismo apellido: primero el que es, y si no aparece, el que se lee igual.
    const l = teamFor(c, p.club).players, exactly = l.findIndex((q) => full(q) === full(p)), at = exactly >= 0 ? exactly : l.findIndex((q) => claveOf(q) === claveOf(p));
    // El de una franquicia que no entraba entre los del partido también deja su club: no vuelve a salir en un sobre.
    if (at < 0 && prosOf(p.club).some((q) => q.key === full(p)) && !c.gone?.[p.club]?.includes(full(p))) c.gone = { ...c.gone, [p.club]: [...(c.gone?.[p.club] ?? []), full(p)] };
    if (at >= 0) { c.gone = { ...c.gone, [p.club]: [...(c.gone?.[p.club] ?? []), full(teamFor(c, p.club).players[at])] }; c.news.push(`${clubOf(c, p.club).name} pone en su lugar a ${nameOf(teamFor(c, p.club).players[at])}.`); }
    return p.id;
}
/** Si la que llega es otra versión de uno del plantel y no vale más que la que está, sin contar sus mejoras. */
export const peorQue = (c: Career, p: Player): boolean => { const i = c.ut && p.esp ? igualDe(c, p) : -1; return i >= 0 && ovr(p) <= ovr(sinMejoras(c.squad[i])); };
const deNacido = (p: Player) => claveOf(p.aka ? { first: p.aka[0], last: p.aka[1] } : p);
/** Dónde está en el plantel otra versión del mismo jugador, o -1. Vale aunque le hayan cambiado el nombre. */
export const igualDe = (c: Career, p: Player): number => (p.club ? c.squad.findIndex((q) => q.id !== p.id && q.club === p.club && deNacido(q) === deNacido(p)) : -1);
/** Una versión entra por otra del mismo jugador: sigue con su lugar, su historia, su cansancio y su nombre. La que sale va a la lista de
    traspasos y se lleva el número de la que entró, así nada de lo que apunta al del plantel se pierde. `cap`: lo que pagan por la que entra. */
export function releva(c: Career, i: number, p: Player, cap?: number): string {
    const old = c.squad[i], { cap: tope, hold, was: _, ...b } = c.files[old.id], n = b.pj + old.pj, vale = tope !== undefined && n < (hold ?? 5); void _;
    // Las mejoras son del jugador, no de la carta: pasan a la que entra.
    const sale: Player = { ...fresh(old, p.id), club: old.club, ...(old.from ? { from: old.from } : {}) };
    // Y los puestos que aprendió, también.
    const puestos = p.pos === old.pos ? { ...(old.pos2 !== undefined ? { pos2: old.pos2 } : {}), ...(old.pos3 ? { pos3: old.pos3 } : {}), ...(old.ap ? { ap: old.ap } : {}) } : {};
    const entra: Player = { ...conMejoras(sinMejoras(p), old.mej, roof(c)), ...puestos, id: old.id, energy: old.energy, inj: old.inj, pj: old.pj, goals: old.goals, ...(old.aka ? { aka: old.aka, first: old.first, last: old.last } : {}) };
    for (const k of ['min', 'sel', 'caps', 'ban'] as const) if (old[k] !== undefined) Object.assign(entra, { [k]: old[k] });
    c.squad[i] = entra; c.files[old.id] = { ...b, end: Math.max(b.end, c.season + (c.closed ? 2 : 1)), ...(cap === undefined ? {} : { cap, hold: n + CAP_GAMES }) };
    (c.tr ??= { list: [], buy: null }).list.push({ p: sale, rep: true, ...(vale ? { cap: tope } : {}) });
    return old.id;
}
/** Lo que devuelven por los que quedan en el sobre. */
export const saleOf = (c: Career) => freshCards(c).reduce((a, p) => a + cardSale(c.ut!.open!.pack, p, shopOf(c)), 0);
/** Vende a uno solo de los del sobre. */
export function sellCard(prev: Career, id: string): Career {
    const p = freshCards(prev).find((q) => q.id === id); if (!p) return prev;
    const c = copy(prev), o = c.ut!.open!, pay = cardSale(o.pack, p, shopOf(c)); c.credits += pay; o.cards = o.cards.filter((q) => q.id !== id); c.news = [`Vendiste a ${nameOf(p)} por ${pay.toLocaleString('es-AR')} créditos.`];
    if (!freshCards(c).length) c.ut!.open = null;
    return c;
}
/** Vende a todos los que quedan en el sobre. */
export function sellPack(prev: Career): Career {
    if (!prev.ut?.open) return prev;
    const c = copy(prev), pay = saleOf(prev); c.credits += pay; c.ut!.open = null; c.news = [`Vendiste el sobre por ${pay.toLocaleString('es-AR')} créditos.`];
    return c;
}
/** El que salió de un sobre vale lo del sobre hasta que juega estos partidos: si no, comprar sobres para vender sería negocio. */
export const CAP_GAMES = 40;
type Capped = Pick<Bio, 'pj' | 'cap' | 'hold'>;
const capOf = (p: Player, b?: Capped) => (b?.cap !== undefined && b.pj + p.pj < (b.hold ?? 5) ? b.cap : Infinity);
/** Cuánto pagan por uno del plantel. */
export const saleValue = (p: Player, b?: Capped, /** En Mi Club, por la carta. */ ut = false) => Math.min(capOf(p, b), (ut ? cartaSale : salePrice)(p));

/* ---------- historial y salidas ---------- */
/** Lo que lleva un jugador en el club, con la temporada en curso adentro. */
export function careerOf(c: Career, p: Player): { yrs: number; pj: number; g: number } {
    const b = c.files[p.id] ?? { yrs: 0, pj: 0, g: 0 }, now = c.closed ? 0 : 1;
    return { yrs: b.yrs, pj: b.pj + p.pj * now, g: b.g + p.goals * now };
}
/** Todos los que pasaron por el club, con lo que hicieron ahí. */
export const suyos = (c: Career): Suyo[] => [...c.squad.map((p) => { const t = careerOf(c, p); return { id: p.id, name: nameOf(p), pj: t.pj, g: t.g }; }), ...c.legends.map((l) => ({ id: l.id, name: l.name, pj: l.pj, g: l.g }))];
/** Los premios de la liga del año. Null en los grupos por región sin partidos o antes de empezar. */
export const awardsOf = (c: Career): Premios | null => (c.closed?.aw ?? premiosDe(c.sport, partidosLiga(c), (id) => teamFor(c, id), c.open?.seed ?? 0, standings(c).map((r) => r.id)));
export function legendOf(c: Career, p: Player, why: Legend['why']): Legend {
    const t = careerOf(c, p), from = c.files[p.id]?.since ?? c.season, to = c.closed?.n ?? c.season;
    return { id: p.id, name: nameOf(p), pos: p.pos, age: p.age, from, to, ...t, titles: trophies(c).filter((q) => q.n >= from && q.n <= to).length, why, idol: isIdol(t) };
}
/* ---------- el álbum ---------- */
const recuerdo = (c: Career, p: Player, t: Titulo): Recuerdo => ({ p: congelar(amateurs(c) ? worldly(p) : p), k: c.you.kit, t, n: c.closed?.n ?? c.season, ...careerOf(c, p) });
/** Un ídolo que se va queda en el álbum solo. Si ya tenía su carta, no se toca. */
export function alAlbum(c: Career, p: Player, t: Titulo) { if (!enAlbum(c.album, p.id)) c.album = pegar(c.album, recuerdo(c, p, t)); }
/** El título que se le propone, por lo que hizo. */
export function tituloDe(c: Career, p: Player): Titulo {
    if (isIdol(careerOf(c, p))) return 'idolo';
    const top = topes(suyos(c)); if (top.g?.id === p.id || top.pj?.id === p.id) return 'record';
    return p.id.startsWith('inf-') ? 'casa' : 'nada';
}
/** Guarda la carta de uno del plantel, o la pone al día sin cambiarle el título. */
export function guardarCarta(prev: Career, id: string): Career { const p = prev.squad.find((q) => q.id === id); return p ? { ...prev, album: pegar(prev.album, recuerdo(prev, p, enAlbum(prev.album, id)?.t ?? tituloDe(prev, p))) } : prev; }
export const titularCarta = (c: Career, id: string, t: Titulo): Career => ({ ...c, album: c.album?.map((q) => (q.p.id === id ? { ...q, t } : q)) });
export const sacarCarta = (c: Career, id: string): Career => ({ ...c, album: c.album?.filter((q) => q.p.id !== id) });
export const taken = (c: Career) => { const l = [...c.squad, ...c.market, ...(c.inf?.kids ?? []), ...(c.inf?.abajo ?? []).map((q) => q.p), ...(c.tr?.list ?? []).map((q) => q.p)]; return { lasts: new Set(l.map((p) => p.last)), fulls: new Set([...l, ...c.ex.map((q) => q.p)].flatMap((p) => [full(p), claveOf(p)])) }; };
/** Saca a uno del plantel. Si era titular, entra el mejor que haya para el puesto. */
export function drop(c: Career, i: number) {
    const S = once(c);
    if (i < S && c.squad.length > S) { const b = bestFor(c.squad, slotsOf(c.sport, c.tactics.formation)[i].pos, S), k = b < 0 ? S : b; [c.squad[i], c.squad[k]] = [c.squad[k], c.squad[i]]; i = k; }
    return c.squad.splice(i, 1)[0];
}
/** Un jugador deja el club. Si no se retira, sigue en otro y se lo puede volver a cruzar. */
function leave(c: Career, p: Player, why: Legend['why'], rng: Rng, to?: string) {
    const l = legendOf(c, p, why), st = c.files[p.id]?.st, bio = { yrs: l.yrs, pj: l.pj, g: l.g, ...(st ? { st } : {}) };
    if (worth(l)) c.legends = remember(c.legends, l);
    if (l.idol) { alAlbum(c, p, 'idolo'); c.fans = clamp(c.fans - 6, 0, 100); }
    drop(c, c.squad.findIndex((q) => q.id === p.id)); delete c.files[p.id];
    const near = leagueOf(c).filter((id) => id !== ME), club = to ?? rng.pick(near);
    c.ex = [...c.ex, { p: { ...p, energy: 100, inj: 0, pj: 0, goals: 0 }, club, season: l.to, bio }].slice(-10);
    if (!c.even && ovr(p) >= levelOf(c, club) - 2) c.adj[club] = (c.adj[club] ?? 0) + 0.5;
    if (!c.closed) fill(c, rng, homeLevel(c));
}
/** Que siempre haya con quién jugar: suben de la intermedia, gratis, los que falten para cubrir cada puesto. Devuelve cuántos. */
function fill(c: Career, rng: Rng, level: number, least = 0): number {
    const P = POSITIONS[c.sport], need = (q: Player['pos']) => needs(c, q), here = c.squad.filter((p) => p.sel !== SRA && p.sel !== SIETE), have = (q: Player['pos']) => here.filter((p) => p.pos === q).length;
    // El que baja mucho no se hunde: la intermedia nunca queda lejos de la división. Tampoco es mejor que el primer equipo.
    const at = Math.min(Math.max(level, rivalLevel(c) - 5) - 5, level), names = taken(c);
    let n = 0;
    for (; c.squad.length < squadMax(c); n++) {
        const lack = P.find((q) => have(q) < need(q)) ?? (here.length < minSquad(c.sport) || c.squad.length < least ? P.slice().sort((a, b) => have(a) / need(a) - have(b) / need(b) || a.localeCompare(b))[0] : null);
        if (!lack) break;
        // En un club amateur, primero uno de los juveniles.
        const kid = c.am && c.inf?.kids.filter((k) => k.pos === lack && k.age >= RISE_AGE).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id))[0];
        if (kid) { const p = toPlayer(kid); c.inf!.kids = c.inf!.kids.filter((k) => k !== kid); c.inf!.bets = c.inf!.bets.filter((id) => id !== kid.id); c.squad.push(p); here.push(p); c.files[p.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season + 1, ...gratis(p) }; continue; }
        const land = born(c, rng), p = rename(rng, local(land, makePlayer(rng, `yo-${c.nextId++}`, lack, at, c.gender, rng.int(18, 23), land)), c.gender, names.lasts, names.fulls);
        c.squad.push(p); here.push(p); c.files[p.id] = { since: c.season, yrs: 0, pj: 0, g: 0, end: c.season + 1 };
    }
    return n;
}

/* ---------- contratos ---------- */
/** Si en esta división se firma contrato: la lista está en `data/profesional.ts`. En Mi Club no hay contratos: los jugadores son cartas. */
export const conContrato = (c: Career): boolean => !c.ut && (c.real ? (c.modo ? c.modo === 'pro' : enSerio(c)) : c.div <= 0);
/** Lo que es en la realidad la división en la que juega. */
export const enSerio = (c: Career): boolean => !!c.real && ligaConContrato(c.sport, c.real.tiers[c.div]?.id ?? '', leagueOf(c).filter((id) => id !== ME));
/** Deja fijo para todo el año si el club es amateur o profesional. */
function fijarModo(c: Career) {
    if (!c.real) return;
    c.modo = c.pago ?? (enSerio(c) ? 'pro' : 'am');
    if (c.modo === 'am') { c.am ??= vacio(); c.market = []; c.bid = null; } else delete c.am;
}
/** Elige si el club es amateur o profesional; sin nada, como en la realidad. Rige desde la temporada siguiente. */
export function setPago(prev: Career, v: 'am' | 'pro' | undefined): Career { if (!prev.real) return prev; const c = copy(prev); if (v) c.pago = v; else delete c.pago; return c; }
/** Terminó el año y el club cambia a una división en la que nadie firma. */
const bajaAAmateur = (c: Career): boolean => { const v = c.closed!.pasa ?? c.closed!.move, l = c.real?.tiers ?? [], to = v < 0 ? [l[c.div]?.up ?? -1] : v > 0 ? l.flatMap((t, i) => (t.up === c.div ? [i] : [])) : []; return to.length > 0 && to.every((i) => l[i] && !ligaConContrato(c.sport, l[i].id, c.divs[i])); };
/** A los que se les vence el contrato al terminar esta temporada. */
export const expiring = (c: Career): Player[] => !conContrato(c) || c.pago === 'am' || (!!c.closed && !c.pago && bajaAAmateur(c)) ? [] : c.squad.filter((p) => !c.files[p.id]?.pr && (c.files[p.id]?.end ?? c.season) <= c.season).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id));
/** Los veteranos firman de a un año. */
export const maxYears = (p: Player) => (p.age >= 33 ? 1 : 3);
/** La firma, según los años. El que se quiere ir pide más; el ídolo, menos. Hay un tope: a la figura que tocó en un sobre también se la puede renovar. */
export function renewCost(c: Career, p: Player, years: number): number {
    const b = c.files[p.id], k = [0, 0.12, 0.26, 0.42][years] ?? 0;
    return Math.max(5, Math.round((Math.min(price(p), purse(c) * 6) * k * (b?.sour ? 1.7 : b && isIdol(careerOf(c, p)) ? 0.7 : 1)) / 5) * 5);
}
export function renew(prev: Career, id: string, years: number): Career {
    const p = prev.squad.find((q) => q.id === id);
    if (!p || !prev.files[id] || prev.files[id].pr || years < 1 || years > maxYears(p) || prev.files[id].end > prev.season || renewCost(prev, p, years) > prev.credits) return prev;
    const c = copy(prev); c.credits -= renewCost(prev, p, years); c.files[id].end = c.season + years; delete c.files[id].sour;
    return c;
}
/** Renueva a todos los que alcance, de mejor a peor. */
export const renewAll = (prev: Career, years: number): Career => expiring(prev).reduce((c, p) => renew(c, p.id, Math.min(years, maxYears(p))), prev);
export const renewAllCost = (c: Career, years: number) => expiring(c).reduce((v, p) => v + renewCost(c, p, Math.min(years, maxYears(p))), 0);

/* ---------- ofertas de otros clubes ---------- */
/** Alguien del torneo, o de un escalón más arriba, viene por una figura. */
function tempt(c: Career, rng: Rng): Bid | null {
    const base = rivalLevel(c), best = c.squad.filter((p) => p.age <= 31 && ovr(p) >= base - 1 && !tied(c, p) && capOf(p, c.files[p.id]) === Infinity).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id)).slice(0, 6);
    if (!best.length) return null;
    const up = c.real ? c.divs[c.real.tiers[c.div].up] ?? [] : c.div === 0 ? c.cont : c.div > 0 ? c.divs[c.div - 1] : [], p = rng.pick(best), club = rng.pick([...leagueOf(c), ...up].filter((id) => id !== ME));
    // Una de cada tres llega de una liga mejor, que también paga mejor.
    const mia = ligaMia(c), a = mia && rng.chance(1 / 3) ? destino(c.sport, c.rk, mia, rng) : null, lejos = a && a.id !== 'sra' ? a.clubs.filter((id) => !isAny(c, id)) : [];
    return { pid: p.id, club: a && lejos.length ? rng.pick(lejos) : club, pay: Math.round(Math.min(price(p) * rng.float(0.9, 1.4) * (a && lejos.length ? Math.max(1, precioDe(puntos(c.sport, c.rk, a))) : 1), purse(c) * BID_CAP) / 5) * 5 };
}
/** Lo más que paga otro club, en fechas de ingresos. */
const BID_CAP = 12;
export const matchCost = (c: Career, p: Player) => Math.max(10, Math.round((Math.min(price(p), purse(c) * BID_CAP) * 0.35) / 5) * 5);
/** De cada cien veces que se dice que no, cuántas el jugador queda con ganas de irse. */
export const SOUR = 55;
function refuse(c: Career, b: Bid, rng: Rng) {
    const p = c.squad.find((q) => q.id === b.pid); if (!p) return;
    if (rng.chance((tienta(c, p, b.club)?.enojo ?? SOUR) / 100)) { c.files[p.id].sour = true; c.news.push(`${nameOf(p)} quería aceptar la oferta de ${clubOf(c, b.club).name}. Quedó con ganas de irse.`); } else c.news.push(`${nameOf(p)} sigue y no hizo problema.`);
}
export function answer(prev: Career, what: 'vender' | 'igualar' | 'rechazar'): Career {
    const p = prev.squad.find((q) => q.id === prev.bid?.pid);
    if (!prev.bid || !p) return { ...prev, bid: null };
    if (what === 'igualar' && matchCost(prev, p) > prev.credits) return prev;
    const c = copy(prev), rng = rngFromState(c.rng), b = c.bid!, q = c.squad.find((x) => x.id === b.pid)!, name = clubOf(c, b.club).name;
    c.bid = null; c.news = [];
    if (what === 'vender') { c.credits += b.pay; c.signed = Math.max(0, c.signed - 1); c.fans = clamp(c.fans - 4, 0, 100); leave(c, q, 'venta', rng, b.club); c.news = [`${nameOf(q)} se fue a ${name} por ${b.pay} créditos.`]; }
    else if (what === 'igualar') { const f = c.files[q.id]; c.credits -= matchCost(prev, q); f.end = Math.max(f.end, c.season) + 2; delete f.sour; c.news = [`${nameOf(q)} se queda. Tiene contrato hasta la temporada ${f.end}.`]; }
    else refuse(c, b, rng);
    c.rng = rng.state;
    return c;
}

/* ---------- obras ---------- */
export function startWork(prev: Career, id: Work): Career {
    if (workBlock(prev, id)) return prev;
    const c = copy(prev), n = c.works[id]; c.credits -= workCost(id, n, purse(c)); c.site = { id, left: workDays(id, n) };
    return c;
}
const siteText = (c: Career, id: Build) => (c.site!.id === id ? `En obra: ${c.site!.left} ${c.site!.left === 1 ? 'fecha' : 'fechas'}` : 'Hay otra obra en marcha');
/** Por qué no se puede empezar la etapa que sigue, o null. */
export function workBlock(c: Career, id: Work): string | null {
    const w = WORKS.find((q) => q.id === id)!, n = c.works[id], f = FACILITIES.find((q) => q.id === w.need.fac)!;
    if (n >= MAX_STAGE) return 'Terminada';
    if (c.site) return siteText(c, id);
    if (c.fac[w.need.fac] < w.need.lv) return `Pide ${f.label.toLowerCase()} de nivel ${w.need.lv}`;
    const short = workCost(id, n, purse(c)) - c.credits;
    return short > 0 ? `Faltan ${short} créditos` : null;
}

/* ---------- plantel ---------- */
/** Los jugadores que ofrece el juego son de Modo carrera. En Mi Club se ficha con sobres, inferiores y traspasos entre usuarios. */
export const hasMarket = (c: Pick<Career, 'ut'>) => !c.ut;
/** A quién se puede contratar: en Mi Club no hay mercado ni nadie crece solo, así que el ojeador y el de juveniles no tienen qué hacer. */
export const staffIn = (c: Pick<Career, 'ut'>) => STAFF.filter((q) => q.id === 'fisico' || hasMarket(c));
/** Mi Club tenía mercado: en las partidas de antes se vacía, y el ojeador deja de cobrar. */
function noMarket(c: Career): Career { return hasMarket(c) || (!c.market?.length && !c.staff?.ojeador && !c.staff?.formador && !c.bid) ? c : { ...c, market: [], bid: null, staff: { ...c.staff, ojeador: 0, formador: 0 } }; }
/** Lo mejor que se ofrece solo: de acá para arriba cada punto cuesta el triple. A los cracks hay que ir a buscarlos a su club. */
const OFRECEN = 82;
function refreshMarket(c: Career, rng: Rng) {
    if (!hasMarket(c)) { c.market = []; return; }
    // El mercado es el de tu división: para fichar mejor hay que ascender. La mayoría sirve para completar el plantel; los que mejoran a un titular son uno o dos. Al que está muy por debajo no le ofrecen gente que lo cambie de golpe.
    const base = Math.min(rivalLevel(c), levelOf(c, ME) + 6), P = POSITIONS[c.sport], eye = c.staff.ojeador, tope = c.sport === 'rugby' && amateurs(c) ? toLocal(OFRECEN) : OFRECEN, freno = (v: number) => (v > tope ? tope + (v - tope) / 3 : v);
    c.market = []; delete c.tratos; delete c.vienen;
    const names = taken(c);
    c.market = Array.from({ length: 10 + eye * 2 }, (_, i) => {
        const far = i >= 10 || (eye > 0 && rng.chance(0.1 * eye)), from = far ? rng.pick(Object.keys(SCOUTED[c.sport]).sort()) : born(c, rng) ?? 'ARG';
        const p = makePlayer(rng, `yo-${c.nextId++}`, i < 9 ? P[i % P.length] : rng.pick(P), freno(base + rng.float(-9, 1.5) + eye * 0.5), c.gender, undefined, from);
        if (from !== 'ARG') p.from = from;
        const q = rename(rng, p, c.gender, names.lasts, names.fulls); if (ligaMia(c)) { if (i === 2 || i === 5) (c.vienen ??= {})[q.id] = LIBRE; else deLiga(c, q, far ? from : null, i === 7 || i === 8); }
        return q;
    }).sort((a, b) => ovr(b) - ovr(a) || a.id.localeCompare(b.id));
}
/** De qué liga viene uno del mercado. El prospecto sale de una más chica: hoy rinde menos, y cuánto puede crecer depende de dónde se formó. */
function deLiga(c: Career, p: Player, land: string | null, joven: boolean): void {
    const mia = ligaMia(c)!, rng = createRng(hashSeed(`viene:${openSeed(c)}:${p.id}`)), at = puntos(c.sport, c.rk, mia), l = joven || land ? origen(c.sport, c.gender, c.rk, land, joven ? at - 12 : at, rng) : mia; if (!l) return;
    (c.vienen ??= {})[p.id] = l.id;
    if (joven) { p.age = rng.int(18, 21); grow(p, -rng.int(3, 7), roof(c)); p.pot = Math.round(clamp(ovr(p) + 7 + techoDe(puntos(c.sport, c.rk, l)) + cantera(cambio(c.rk, l.id)) + rng.normal(0, 2), ovr(p) + 3, roof(c) - 1)); }
}
/** El azar de una charla: la misma propuesta, el mismo día, contesta siempre igual. */
export const charla = (c: Career, key: string) => createRng(hashSeed(`trato:${c.open?.seed ?? 0}:${c.season}:${key}`));
/** El que no tiene club: firma directo y cobra una prima, sin nada para ningún club. Sale más que lo que se saca al venderlo: fichar libres no da plata. */
const LIBRE = 'libre', PRIMA = 0.35;
export const esLibre = (c: Career, id: string) => c.vienen?.[id] === LIBRE;
/** Lo que piden hoy por uno del mercado. */
export const tratoDe = (c: Career, p: Player): Trato => { const q = c.tratos?.[p.id]; if (q) return q; const l = vieneDe(c, p.id), v = esLibre(c, p.id) ? cinco(price(p) * PRIMA) : l ? cinco(price(p) * precioDe(puntos(c.sport, c.rk, l))) : price(p); return { n: 0, pide: v, base: v }; };
/** La liga de la que viene uno del mercado. */
export const vieneDe = (c: Career, id: string) => (c.vienen?.[id] ? raizDe(c.sport, c.vienen[id]) : null);
/** Ofrece menos por uno del mercado. Si se cortan las charlas, ya no está. */
export function ofrecer(prev: Career, id: string, monto: number): Career {
    const p = prev.market.find((q) => q.id === id); if (!p || prev.am || !hasMarket(prev)) return prev;
    const t = tratoDe(prev, p); if (t.fin || !(monto > 0) || monto >= t.pide) return prev;
    const c = copy(prev), r = responder(t, cinco(monto), Math.round(t.base * charla(c, `${id}:limite`).float(0.78, 1)), charla(c, `${id}:${t.n}:${cinco(monto)}`));
    if (r) c.tratos = { ...c.tratos, [id]: r }; else { c.market = c.market.filter((q) => q.id !== id); if (c.tratos) delete c.tratos[id]; }
    return c;
}
/** Pide más por el tuyo que quieren llevarse. Si se cortan las charlas, se queda y no pasa nada. */
export function pedirMas(prev: Career, monto: number): Career {
    const b = prev.bid, p = prev.squad.find((q) => q.id === b?.pid); if (!b || !p) return prev;
    const t: Trato = b.t ?? { n: 0, pide: b.pay, base: b.pay }; if (t.fin || !(monto > t.pide)) return prev;
    const c = copy(prev), key = `${b.pid}:${b.club}:${c.day}`, r = responder(t, cinco(monto), Math.round(Math.min(t.base * charla(c, `${key}:limite`).float(1, 1.4), purse(c) * BID_CAP * 1.25)), charla(c, `${key}:${t.n}:${cinco(monto)}`));
    if (r) c.bid = { ...b, pay: r.pide, t: r }; else { c.bid = null; c.news = [`${clubOf(c, b.club).name} se levantó de la mesa. ${nameOf(p)} sigue en el club.`]; }
    return c;
}
export function buy(prev: Career, id: string, anios = 1, t?: Terminos): Career {
    const c = copy(prev), i = c.market.findIndex((p) => p.id === id), p = c.market[i];
    const cost = p ? conAnios(tratoDe(c, p).pide, anios) : 0;
    if (!p || c.am || pasesBlock(c) || anios < 1 || anios > maxYears(p) || cost > c.credits || c.squad.length >= squadMax(c) || c.signed >= MAX_SIGN || (t && (pasaTope(c, p, t) || !acepta(c, p, esLibre(c, p.id) ? null : 'mercado', t).ok))) return prev;
    const pacto = t ? pactado(c, p, t) : {};
    c.credits -= cost; c.market.splice(i, 1); if (c.tratos) delete c.tratos[id]; c.squad.push(p); c.signed++;
    c.files[p.id] = { since: c.season + (c.closed ? 1 : 0), yrs: 0, pj: 0, g: 0, end: c.season + (c.closed ? 1 : 0) + anios, ...pacto };
    return c;
}
export const minSquad = (s: Sport) => STARTERS[s] + BENCH[s];
/** En Mi Club, el que está desde que se fundó: se puede ir, pero no se vende. */
export const founder = (c: Pick<Career, 'ut'>, p: Player) => !!c.ut && !/^(yo|inf)-/.test(p.id);
/** Por qué no se vende una carta especial. */
export const SPECIAL = 'Es una carta especial: no se vende';
/** El que subió del plantel de una inferior sin ser prospecto: no se vende. Si no, subir gente daría plata. */
export const deCasa = (p: Player) => p.id.startsWith('inf-pl-');
/** Lo que ata a uno al club: ser fundador o, en Mi Club, haber subido de inferiores este año. Si no, fundar un club daría plata. */
const tied = (c: Career, p: Player): string | null => (c.files[p.id]?.pr ? 'Está a préstamo: no se vende' : deCasa(p) ? 'Es de la casa: no se vende' : p.esp && p.esp !== 'mejor' && p.esp !== 'tots' && p.esp !== 'semana' ? SPECIAL : founder(c, p) ? 'Es fundador: no se vende' : c.ut && p.id.startsWith('inf-') && (c.files[p.id]?.since ?? 0) >= c.season ? 'Recién subió: se vende el año que viene' : null);
/** Por qué no se puede vender a uno, o null. */
export const sellBlock = (c: Career, id: string): string | null => leaveBlock(c, id) ?? tied(c, c.squad.find((p) => p.id === id)!);
/** Por qué uno no se puede ir, o null. No puede dejar un puesto sin cubrir: si no, subiría otro gratis para vender. */
export function leaveBlock(c: Career, id: string): string | null {
    const i = c.squad.findIndex((p) => p.id === id), p = c.squad[i];
    if (!p || i < once(c)) return 'Es titular';
    if (c.squad.length <= minSquad(c.sport)) return 'Plantel mínimo: no se vende';
    return c.squad.filter((q) => q.pos === p.pos).length <= needs(c, p.pos) ? 'Hace falta en su puesto: no se vende' : null;
}
export const needs = (c: Career, pos: Player['pos']) => slotsOf(c.sport, c.tactics.formation).filter((s) => s.pos === pos).length + (pos === 'AR' ? 1 : 0);
export function sell(prev: Career, id: string): Career {
    const c = copy(prev), i = c.squad.findIndex((p) => p.id === id);
    if (sellBlock(prev, id)) return prev;
    if (c.am) return letGo(prev, id);
    const rng = rngFromState(c.rng); c.credits += saleValue(c.squad[i], c.files[id], !!c.ut); leave(c, c.squad[i], 'venta', rng); c.rng = rng.state;
    return c;
}
/** Se va sin dejar créditos. */
export function letGo(prev: Career, id: string): Career {
    if (leaveBlock(prev, id) || prev.files[id]?.pr) return prev;
    const c = copy(prev), rng = rngFromState(c.rng); leave(c, c.squad.find((p) => p.id === id)!, 'libre', rng); c.rng = rng.state;
    return c;
}
/** Cuántos puntos cuesta subir uno: lo alto cuesta más. */
export const trainCost = (v: number) => (v < 50 ? 1 : v < 62 ? 2 : v < 72 ? 4 : v < 80 ? 6 : v < 87 ? 9 : 14);
export const canTrain = (p: Player, k: SkillKey, points: number, top = 99) => p.sk[k] < top && points >= trainCost(p.sk[k]) && ovr({ ...p, sk: { ...p.sk, [k]: p.sk[k] + 1 } }) <= p.pot;
const tidy = (v: string) => v.replace(/\s+/g, ' ').trim().slice(0, 30);
/** Le cambia el nombre a uno del plantel o de inferiores. Guarda el de antes, para poder volver y para que su selección lo siga llamando. */
export function renamePlayer(prev: Career, id: string, first: string, last: string): Career {
    const c = copy(prev), p = c.squad.find((q) => q.id === id) ?? (c.inf ??= youthOf(prev)).kids.find((q) => q.id === id), a = tidy(first), b = tidy(last);
    if (!p || !b || (a === p.first && b === p.last)) return prev;
    const was = p.aka ?? [p.first, p.last]; p.first = a; p.last = b;
    if (was[0] === a && was[1] === b) delete p.aka; else p.aka = was;
    return c;
}
/** Los del plantel que inventó el juego: no llegaron de un club, no son conocidos y no les cambiaste el nombre. En Mi Club los conocidos salen de un sobre y traen su club; en el Modo carrera se los reconoce por el nombre. */
export function invented(c: Career): Player[] {
    const real = new Set(c.ut ? [] : allSquads().map((q) => `${q.first} ${q.last}`));
    return c.squad.filter((p) => !p.club && !p.leg && !p.esp && !p.aka && !real.has(full(p)));
}
/** Les sortea otro nombre y apellido a los inventados. Las habilidades, los contratos y lo que jugaron quedan igual. */
export function sortearNombres(prev: Career, seed: number): Career {
    const c = copy(prev), who = new Set(invented(c).map((p) => p.id)), rng = createRng(seed), rest = c.squad.filter((p) => !who.has(p.id));
    const lasts = new Set(c.squad.map((p) => p.last)), fulls = new Set(rest.map(full));
    for (const p of c.squad) if (who.has(p.id)) { p.first = rng.pick(folkOf(p.from ?? 'ARG')[c.gender]); rename(rng, p, c.gender, lasts, fulls); }
    return c;
}
/** Lo que hace un toque de entrenamiento: en una liga amateur, un punto de los que se ven son uno o dos de los de adentro. */
export function trainStep(c: Career, p: Player, k: SkillKey): { n: number; cost: number; ok: boolean } {
    const see = shownIn(c), one = trainCost(p.sk[k]), next = { ...p, sk: { ...p.sk, [k]: p.sk[k] + 1 } }, two = trainCost(next.sk[k]);
    if (see(next.sk[k]) === see(p.sk[k]) && canTrain(next, k, c.points - one, roof(c))) return { n: 2, cost: one + two, ok: canTrain(p, k, c.points, roof(c)) };
    return { n: 1, cost: one, ok: canTrain(p, k, c.points, roof(c)) };
}
/** Por qué no se le puede poner una mejora ahí, o null. */
export const mejorarBlock = (c: Career, p: Player, k: SkillKey): string | null => (!c.ut ? 'Las mejoras son de Mi Club' : p.esp === 'navidad' ? 'El regalo de Navidad ya llegó hecho' : mejoraBlock(p, k, c.ut.mej, roof(c)));
/** Sumar un puesto: cuántas fechas lleva el segundo y el tercero, y lo que cuesta en puntos de entrenamiento o, en Mi Club, en mejoras. */
export const APRENDE = { fechas: [8, 14], puntos: [15, 30], mejoras: [1, 2] } as const;
export const aprenderCosto = (c: Career, p: Player): { fechas: number; cuesta: number } => { const i = susPuestos(p).length > 1 ? 1 : 0; return { fechas: APRENDE.fechas[i], cuesta: (c.ut ? APRENDE.mejoras : APRENDE.puntos)[i] }; };
/** Por qué no puede empezar a aprender otro puesto, o null. */
export function aprenderBlock(c: Career, p: Player): string | null {
    const { cuesta } = aprenderCosto(c, p), hay = c.ut ? c.ut.mej?.length ?? 0 : c.points;
    return p.ap ? `Está aprendiendo a jugar de ${POS_LABEL[p.ap.pos].toLowerCase()}` : !porAprender(p).length ? 'No hay otro puesto parecido al suyo' : hay < cuesta ? `Faltan ${cuesta - hay} ${c.ut ? 'mejoras' : 'puntos'}` : null;
}
export function aprender(prev: Career, id: string, pos: Pos): Career {
    const p = prev.squad.find((q) => q.id === id); if (!p || aprenderBlock(prev, p) || !porAprender(p).includes(pos)) return prev;
    const c = copy(prev), q = c.squad.find((x) => x.id === id)!, { fechas, cuesta } = aprenderCosto(prev, p); if (c.ut) gastar(c.ut.mej!, cuesta); else c.points -= cuesta;
    q.ap = { pos, n: fechas }; c.news = [`${nameOf(q)} empieza a aprender a jugar de ${POS_LABEL[pos].toLowerCase()}.`]; return c;
}
/** Pasa una fecha para los que aprenden un puesto: jugando ahí se aprende el doble de rápido. */
function estudian(c: Career, prev: Career, jugo: boolean) {
    const slots = slotsOf(c.sport, prev.tactics.formation);
    c.squad.forEach((p, i) => {
        if (!p.ap) return; const k = jugo ? prev.squad.findIndex((q) => q.id === p.id) : -1; p.ap = { ...p.ap, n: p.ap.n - (k >= 0 && slots[k]?.pos === p.ap.pos ? 2 : 1) };
        if (p.ap.n <= 0) { const pos = p.ap.pos; c.squad[i] = conPuesto(p, pos); c.news.push(`${nameOf(p)} ya puede jugar de ${POS_LABEL[pos].toLowerCase()}.`); }
    });
}
/** En Mi Club ya no hay puntos de entrenamiento: los que quedaban pasan a ser mejoras que sirven para cualquier habilidad. */
function sinPuntos(c: Career): Career {
    if (!c.ut || !(c.points > 0)) return c;
    const n = clamp(Math.ceil(c.points / 12), 1, 40); return { ...c, points: 0, ut: { ...c.ut, mej: [...(c.ut.mej ?? []), ...Array<string>(n).fill(COMODIN)] }, news: [...c.news, `Tus puntos de entrenamiento ahora son ${n} ${n === 1 ? 'mejora' : 'mejoras'}: elegís a quién ponérselas, desde su ficha.`] };
}
/** Le pone una de las mejoras de los sobres a uno del plantel. */
export function mejorar(prev: Career, id: string, k: SkillKey): Career {
    const p = prev.squad.find((q) => q.id === id); if (!p || mejorarBlock(prev, p, k)) return prev;
    const c = copy(prev), i = c.squad.findIndex((q) => q.id === id), l = c.ut!.mej!, q = c.squad[i], antes = q.sk[k]; l.splice(cual(l, k), 1);
    q.sk[k]++; q.mej = { ...q.mej, [k]: (q.mej?.[k] ?? 0) + 1 }; q.pot = Math.max(q.pot, ovr(q)); c.news = [`${nameOf(q)}: ${skillLabel(c.sport, q.pos, k)} ${antes} → ${q.sk[k]}.`];
    return c;
}
export function train(prev: Career, id: string, k: SkillKey): Career {
    const c = copy(prev), p = c.squad.find((q) => q.id === id);
    if (!p) return prev;
    const { n, cost, ok } = trainStep(prev, p, k); if (!ok) return prev;
    c.points -= cost; p.sk[k] += n;
    return c;
}
/** Lo que cuesta cada nivel, en fechas de ingresos. En el Modo carrera, agrandar el estadio es la inversión más grande que hay: no pide una capacidad, así que el freno es el precio. Donde se juega más, sale más: lleva las mismas temporadas en todos los torneos. */
const STEP = [0, 2.5, 6, 12, 19], BIG = [0, 8, 16, 28, 42];
/** Lo que cuesta pasar del nivel `lv` al que sigue. Como las obras, va según la división. */
export const upgradeCost = (lv: number, c: Career, f?: Facility) => Math.round((purse(c) * (c.real && f === 'estadio' ? (BIG[lv] ?? 0) * Math.max(1, Math.min(1.7, c.cal.length / 20)) : STEP[lv] ?? 0)) / 10) * 10;
/** Por qué no se puede mejorar una instalación, o null. El estadio, en Mi Club, crece a medida que se sube de división. */
export function upgradeBlock(c: Career, f: Facility): string | null {
    const lv = c.fac[f], short = upgradeCost(lv, c, f) - c.credits;
    if (lv >= MAX_LEVEL) return 'Al máximo';
    if (f === 'estadio' && lv >= sizeAllowed(c, c.div)) { let i = c.div; while (i > 0 && sizeAllowed(c, i) <= lv) i--; return `Se habilita en ${divisionName(i, c)}`; }
    if (f === 'estadio' && c.site) return siteText(c, f);
    return short > 0 ? `Faltan ${short} créditos` : null;
}
export function upgrade(prev: Career, f: Facility): Career {
    if (upgradeBlock(prev, f)) return prev;
    const c = copy(prev), cost = upgradeCost(c.fac[f], c, f);
    c.inf ??= youthOf(prev); c.credits -= cost;
    // El estadio es una obra: se paga al empezar y crece cuando termina. Lo demás queda listo en el momento.
    if (f === 'estadio') c.site = { id: f, left: buildDays(f, c.fac[f]) }; else c.fac[f]++;
    return c;
}
/** Lo próximo para hacer crecer al club: lo más barato de lo que ya se puede pedir. `short`: los créditos que faltan. */
export function nextStep(c: Career): { what: string; label: string; at: 'estadio' | 'club'; cost: number; short: number } | null {
    const l = [
        ...FACILITIES.filter((f) => c.fac[f.id] < MAX_LEVEL && (f.id !== 'estadio' || (!c.site && c.fac.estadio < sizeAllowed(c, c.div)))).map((f) => ({ what: f.id as string, label: f.label, at: f.id === 'estadio' ? 'estadio' as const : 'club' as const, cost: upgradeCost(c.fac[f.id], c, f.id) })),
        ...(c.site ? [] : WORKS.filter((w) => c.works[w.id] < MAX_STAGE && c.fac[w.need.fac] >= w.need.lv).map((w) => ({ what: w.id as string, label: w.label, at: 'estadio' as const, cost: workCost(w.id, c.works[w.id], purse(c)) }))),
    ].sort((a, b) => a.cost - b.cost || a.what.localeCompare(b.what))[0];
    return l ? { ...l, short: Math.max(0, l.cost - c.credits) } : null;
}
export function swap(prev: Career, i: number, j: number): Career {
    const c = copy(prev), S = once(c);
    if (!c.squad[i] || !c.squad[j] || (i < S && c.squad[j].inj) || (j < S && c.squad[i].inj)) return prev;
    [c.squad[i], c.squad[j]] = [c.squad[j], c.squad[i]];
    return c;
}
/** El equipo que se eligió en la previa del partido, con los titulares primero. */
export const alinear = (c: Career, ids: string[]): Career => ({ ...c, squad: enOrden(c.squad, ids) });
/** El mejor equipo de hoy: los mejores de cada puesto, cuidando a los cansados. */
export function autoLineup(prev: Career): Career {
    const c = copy(prev); c.squad = bestTeam(c.sport, c.squad, c.tactics.formation);
    return c;
}
export function setTactics(prev: Career, t: Tactics): Career {
    const c = copy(prev), changed = t.formation !== c.tactics.formation;
    c.tactics = t;
    return changed ? autoLineup(c) : c;
}
