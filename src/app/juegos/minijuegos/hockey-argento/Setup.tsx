'use client';

/* Armar un partido o una temporada, de a un paso por pantalla: liga, equipo, rival y ajustes. */
import { useEffect, useRef, useState } from 'react';
import { Bar, Choice, Roster, Sprite, TeamName, TeamPicker } from './piezas';
import { CUPS, type CupId } from './season';
import { CLUBS, DIFFICULTIES, makeTeam, MINUTES, NATIONS, teamOf, type Difficulty, type Gender } from './teams';
import Founding from './Founding';
import type { Founding as Founded } from './club';
import styles from './hockey.module.css';

const GENDERS: { id: Gender; label: string }[] = [{ id: 'damas', label: 'Damas' }, { id: 'caballeros', label: 'Caballeros' }];

export interface Prefs {
    gender: Gender;
    difficulty: Difficulty;
    minutes: number;
    cup: CupId | 'carrera';
}

export type SetupKind = 'amistoso' | 'club' | 'seleccion' | 'copa' | 'miclub';
type Step = 'mine' | 'fundar' | 'rival' | 'ajustes';
const CAREER = { id: 'carrera' as const, name: 'Carrera', hint: 'Año tras año con la misma selección: Pro League todas las temporadas y Mundial cada cuatro.' };
const COMPS = [CAREER, ...CUPS];

export default function Setup({ kind, prefs, onPrefs, onStart, onMenu, back: from, saveIn }: {
    kind: SetupKind;
    prefs: Prefs;
    onPrefs: (p: Prefs) => void;
    onStart: (mine: string, rival: string | null, found: Founded | null) => void;
    onMenu: () => void;
    /** A dónde vuelve el primer paso. */
    back: string;
    /** Número de la ranura donde queda guardada. */
    saveIn?: number;
}) {
    const steps: Step[] = kind === 'amistoso' ? ['mine', 'rival', 'ajustes'] : [kind === 'miclub' ? 'fundar' : 'mine', 'ajustes'];
    const [step, setStep] = useState<Step>(steps[0]);
    const [found, setFound] = useState<Founded | null>(null);
    const [squads, setSquads] = useState(false);
    const [league, setLeague] = useState<string | null>(null);
    const [mine, setMine] = useState<string | null>(null);
    const [rival, setRival] = useState<string | null>(null);
    const title = useRef<HTMLHeadingElement>(null);
    const first = useRef(true);
    const { gender, difficulty, minutes, cup } = prefs;

    // Cada paso arranca de arriba, con el foco en su título: el botón tocado ya no está.
    useEffect(() => {
        if (first.current) {
            first.current = false;
            return;
        }
        title.current?.closest('main')?.scrollTo(0, 0);
        title.current?.focus({ preventScroll: true });
    }, [step, league]);

    const go = (s: Step) => {
        setLeague(null);
        setSquads(false);
        setStep(s);
    };
    const back = () => {
        const at = steps.indexOf(step);
        if (squads) setSquads(false);
        else if (league) setLeague(null);
        else if (at > 0) go(steps[at - 1]);
        else onMenu();
    };
    const pick = (id: string) => {
        (step === 'mine' ? setMine : setRival)(id);
        go(steps[steps.indexOf(step) + 1]);
    };
    /** Un rival de nivel parecido al tuyo, para no pensar. */
    const evenRival = () => {
        const base = mine ? teamOf(mine) : null;
        const far = (r: number) => Math.abs(r - (base?.rating ?? 75));
        const pool = (base?.flag ? NATIONS : CLUBS).filter((t) => t.gender === gender && t.id !== mine).sort((a, b) => far(a.rating) - far(b.rating));
        pick(pool[Math.floor(Math.random() * Math.min(8, pool.length))].id);
    };

    const names: Record<Step, string> = { mine: kind === 'club' ? 'Tu club' : kind === 'seleccion' ? 'Tu selección' : 'Tu equipo', fundar: 'Fundá tu club', rival: 'El rival', ajustes: 'Últimos ajustes' };
    const teams = [mine, rival].filter((id): id is string => !!id);
    return (
        <>
            <Bar back={step === steps[0] && !league ? from : 'Atrás'} onBack={back}>
                <h2 ref={title} tabIndex={-1}>{names[step]}<small>Paso {steps.indexOf(step) + 1} de {steps.length}</small></h2>
                {step === steps[0] && !league && <Choice<Gender> label="Rama" hideLabel value={gender} options={GENDERS} onChange={(g) => onPrefs({ ...prefs, gender: g })} />}
            </Bar>
            {step === 'fundar' ? (
                <Founding key={gender} gender={gender} from={found} onDone={(f) => { setFound(f); go('ajustes'); }} />
            ) : step !== 'ajustes' ? (
                <TeamPicker
                    key={step} gender={gender} league={league} onLeague={setLeague} onPick={pick} skip={step === 'rival' ? mine : null}
                    only={kind === 'club' ? 'clubes' : kind === 'seleccion' ? 'selecciones' : undefined}
                    random={step === 'rival' ? { label: 'Uno parejo', hint: 'Lo elige el juego, de tu nivel', pick: evenRival } : undefined}
                />
            ) : (
                <div className={styles.ready}>
                    <div className={styles.versus} data-solo={teams.length < 2 ? '1' : undefined}>
                        {teams.map((id, i) => (
                            <div key={id}>
                                <Sprite team={teamOf(id)} scale={3} /><TeamName team={teamOf(id)} /><small>Nivel {teamOf(id).rating}</small>
                                <button type="button" className={styles.linkBtn} onClick={() => go(steps[i])} aria-label={`Cambiar ${teamOf(id).name}`}>Cambiar</button>
                            </div>
                        ))}
                        {found && kind === 'miclub' && (
                            <div>
                                <Sprite team={makeTeam('mc-muestra', found.name, 'MC', found.kit, 50, found.gender)} scale={3} /><b>{found.name}</b>
                                <small>Arrancás en {found.gender === 'damas' ? 'Quinta' : 'Cuarta'}, con un plantel de once y 60 créditos.</small>
                                <button type="button" className={styles.linkBtn} onClick={() => go('fundar')}>Cambiar</button>
                            </div>
                        )}
                        {teams.length > 0 && <button type="button" className={`${styles.linkBtn} ${styles.wide}`} onClick={() => setSquads(!squads)}>{squads ? 'Ver los ajustes' : 'Ver las valoraciones'}</button>}
                    </div>
                    {squads ? <div className={styles.pair}>{teams.map((id) => <Roster key={id} team={teamOf(id)} />)}</div> : (
                    <div className={styles.settings}>
                        {kind === 'seleccion' && (
                            <>
                                <Choice<Prefs['cup']> label="Torneo" value={cup} options={COMPS.map((c) => ({ id: c.id, label: c.name }))} onChange={(c) => onPrefs({ ...prefs, cup: c })} />
                                <p className={styles.note}>{COMPS.find((c) => c.id === cup)?.hint}</p>
                            </>
                        )}
                        <Choice<Difficulty> label="Dificultad" value={difficulty} options={DIFFICULTIES} onChange={(d) => onPrefs({ ...prefs, difficulty: d })} />
                        <p className={styles.note}>{DIFFICULTIES.find((d) => d.id === difficulty)?.hint}</p>
                        <Choice<number> label="Duración" value={minutes} options={MINUTES.map((m) => ({ id: m as number, label: `${m} min` }))} onChange={(m) => onPrefs({ ...prefs, minutes: m })} />
                        {!!saveIn && <p className={styles.note}>Se guarda en la partida {saveIn}.</p>}
                        <button type="button" className={styles.primary} onClick={() => (mine || found) && onStart(mine ?? '', rival, found)}>{kind === 'amistoso' ? 'Jugar' : 'Empezar'}</button>
                    </div>
                    )}
                </div>
            )}
        </>
    );
}
