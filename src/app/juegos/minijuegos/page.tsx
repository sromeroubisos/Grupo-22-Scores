import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import coverIdle from '@/img/7.png';
import coverActive from '@/img/8.png';
import capitanIdle from '@/img/11.png';
import capitanActive from '@/img/12.png';
import entrenadorIdle from '@/img/13.png';
import entrenadorActive from '@/img/14.png';
import argentoIdle from '@/img/15.png';
import argentoActive from '@/img/16.png';
import soonIdle from '@/img/9.png';
import soonActive from '@/img/10.png';
import styles from '../juegos.module.css';

export const metadata: Metadata = {
    title: 'Minijuegos | G22 Scores',
    description: 'Partidas rápidas y desafíos de G22 Scores. Jugá el simulador de Carrera de Rugby.',
};

function ChevronRight() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M9 6l6 6-6 6" />
        </svg>
    );
}

function BackArrow() {
    return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 6l-6 6 6 6" />
        </svg>
    );
}

export default function MinijuegosPage() {
    return (
        <div className={styles.page}>
            <Link href="/juegos" className={styles.backLink}>
                <BackArrow /> Juegos
            </Link>

            <header className={styles.hero}>
                <span className={styles.eyebrow}>Minijuegos</span>
                <h1 className={styles.title}>Elegí un juego</h1>
                <p className={styles.subtitle}>
                    Partidas cortas para pasar el rato. Vamos sumando más con el tiempo.
                </p>
            </header>

            <div className={`${styles.grid} ${styles.gridSingle}`}>
                {/* `?nuevo=1`: la portada entra directo a crear el jugador. Si hay
                    una partida guardada el juego igual muestra la intro, que es el
                    único lugar donde vive "Continuar carrera". */}
                <Link href="/juegos/minijuegos/carrera-rugby?nuevo=1" className={`${styles.card} ${styles.cardPoster}`}>
                    {/* El afiche dice el nombre, pero lo dice en píxeles: el h2 lo
                        deja también en texto, que es lo único que puede leer un
                        lector de pantalla o un buscador. */}
                    <h2 className={styles.srOnly}>Carrera de Rugby</h2>
                    <span className={styles.cover}>
                        {/* Dos afiches, uno encima del otro: en desktop el gris
                            manda y el verde aparece al pasar el mouse; en táctil
                            no hay hover, así que la portada es el verde y punto.
                            Decorativos los dos — el h2 ya nombra el juego. */}
                        <Image
                            src={coverIdle}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverIdle}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                        <Image
                            src={coverActive}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverActive}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                    </span>
                    <span className={styles.playBtn}>Jugar <ChevronRight /></span>
                </Link>

                <Link href="/juegos/minijuegos/el-capitan" className={`${styles.card} ${styles.cardPoster}`}>
                    <h2 className={styles.srOnly}>El Capitán</h2>
                    <span className={styles.cover}>
                        <Image
                            src={capitanIdle}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverIdle}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                        <Image
                            src={capitanActive}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverActive}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                    </span>
                    <span className={styles.playBtn}>Jugar <ChevronRight /></span>
                </Link>

                <Link href="/juegos/minijuegos/el-entrenador" className={`${styles.card} ${styles.cardPoster}`}>
                    <h2 className={styles.srOnly}>El Entrenador</h2>
                    <span className={styles.cover}>
                        <Image
                            src={entrenadorIdle}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverIdle}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                        <Image
                            src={entrenadorActive}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverActive}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                    </span>
                    <span className={styles.badgeOnPoster}>Nuevo</span>
                    <span className={styles.playBtn}>Jugar <ChevronRight /></span>
                </Link>

                {/* Rugby Argento (la ruta sigue siendo rugby-seven): afiche en blanco
                    y negro que se pone verde al pasar el mouse, como los demás.
                    <a> y no <Link>: el juego se instala como app con SU manifiesto. Con navegación
                    del cliente Safari se queda con el del sitio (start_url "/") y el acceso directo
                    abría G22 Scores en vez del juego. Una carga completa trae el <head> del juego. */}
                {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
                <a href="/juegos/minijuegos/rugby-seven" className={`${styles.card} ${styles.cardPoster}`}>
                    <h2 className={styles.srOnly}>Rugby Argento: llevá a tu club a lo más alto del rugby argentino, del interior a la URBA</h2>
                    <span className={styles.cover}>
                        <Image
                            src={argentoIdle}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverIdle}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                        <Image
                            src={argentoActive}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverActive}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                    </span>
                    <span className={styles.badgeOnPoster}>Nuevo</span>
                    <span className={styles.playBtn}>Jugar <ChevronRight /></span>
                </a>

                {/* Hockey Argento: tarjeta de texto hasta que tenga afiche. */}
                <Link href="/juegos/minijuegos/hockey-argento" className={styles.card}>
                    <div className={styles.cardTop}>
                        <span className={styles.badge}>Nuevo</span>
                    </div>
                    <div className={styles.cardBody}>
                        <h2 className={styles.cardTitle}>Hockey Argento</h2>
                        <p className={styles.cardDesc}>
                            Hockey en píxeles con clubes y ligas de todo el país: córners cortos, ascensos, Copa Nacional y Mundial.
                        </p>
                        <span className={styles.cardCta}>Jugar <ChevronRight /></span>
                    </div>
                </Link>

                {/* Rugby Manager todavía no tiene afiche: va como tarjeta de texto
                    hasta que lo haya (Fase 5 del port). */}
                <Link href="/juegos/minijuegos/rugby-manager" className={styles.card}>
                    <div className={styles.cardTop}>
                        <span className={styles.badge}>Beta</span>
                    </div>
                    <div className={styles.cardBody}>
                        <h2 className={styles.cardTitle}>Rugby Manager</h2>
                        <p className={styles.cardDesc}>
                            Dirigí un club en un mundo de más de 130 clubes: plantel, táctica y temporada a temporada.
                        </p>
                        <span className={styles.cardCta}>Jugar <ChevronRight /></span>
                    </div>
                </Link>

                {/* El afiche de lo que viene. No es un enlace ni un botón: no hay
                    adónde ir todavía, así que va como div y sin la pastilla de
                    "Jugar". El único guiño al mouse es el cambio de afiche —
                    levantar una tarjeta que no se puede clickear promete un clic
                    que no existe. */}
                <div className={`${styles.card} ${styles.cardPoster} ${styles.cardStatic}`}>
                    {/* El afiche dice "Próximamente" en píxeles; el h2 lo deja en
                        texto para el lector de pantalla y el buscador. */}
                    <h2 className={styles.srOnly}>Próximamente: más juegos en camino</h2>
                    <span className={styles.cover}>
                        <Image
                            src={soonIdle}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverIdle}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                        <Image
                            src={soonActive}
                            alt=""
                            className={`${styles.coverImg} ${styles.coverActive}`}
                            sizes="(max-width: 640px) 100vw, 520px"
                        />
                    </span>
                </div>
            </div>
        </div>
    );
}
