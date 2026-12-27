/**
 * El árbitro: corre con la jugada y hace la seña de lo que cobra. Mira el partido y no lo toca: con él o sin él, la misma
 * semilla da el mismo partido. Por eso va aparte del motor y lo mueve la pantalla, un paso por cada paso del juego.
 */
import { DT, type Match, type Seña, type Side } from './core.ts';

/** Cuánto sostiene cada seña, en segundos. La ventaja la deja puesta mientras se juega. */
const DURA: Record<Seña, number> = { try: 3.2, penal: 2.2, libre: 2, lado: 1.8, knock: 2, forward: 2, ventaja: 3.5, amarilla: 2.8, roja: 2.8, verde: 2.4, gol: 2.6, corto: 2.4, stroke: 2.4 };
/** Lo más cerca que se pone de un jugador: no estorba ni lo llevan por delante. */
const LUGAR = 1.7;

export interface Juez { x: number; z: number; dir: number; vx: number; vz: number; phase: number; /** La seña que está haciendo, hace cuánto, y con qué brazo: 1 el derecho. */ cual: Seña | null; at: number; brazo: number }

export class Arbitro {
    q: Juez = { x: -4, z: 7, dir: 0, vx: 0, vz: 0, phase: 0, cual: null, at: 0, brazo: 1 };
    private lado = 1;
    private visto = 0;
    private largo = true;

    step(m: Match) {
        const q = this.q, b = m.ball, team = ((m as unknown as { poss?: Side }).poss ?? 0) as Side, at = m.att(team), quiet = m.phase === 'place' || m.phase === 'set' || m.phase === 'touch' || m.phase === 'restart' || m.phase === 'start';
        // Siempre del lado de adentro de la cancha, sin cruzarse cada vez que la pelota pasa el medio.
        if (b.z * this.lado > 9) this.lado = -this.lado;
        const back = m.fiesta ? 6 : quiet ? 7 : 3, wide = m.fiesta ? 3.5 : m.phase === 'play' ? 7.5 : 5;
        let tx = b.x - at * back, tz = b.z + this.lado * wide;
        if (m.cobro.id !== this.visto) {
            this.visto = m.cobro.id; q.cual = m.cobro.que; q.at = 0;
            // Se para de costado, mirando a la pelota, y levanta el brazo que da para donde ataca el que la recibe.
            this.apunta(m);
        }
        q.at += DT;
        if (q.cual && q.at > DURA[q.cual]) q.cual = null;
        const still = q.cual && q.cual !== 'ventaja', moved = this.rearmado(m);
        // Solo cambia de lugar de golpe cuando el juego se rearma y todos los jugadores también lo hacen. Si no, va corriendo.
        const jump = this.largo || (moved && Math.hypot(tx - q.x, tz - q.z) > 8);
        if (still && !jump) { tx = q.x; tz = q.z; }
        const far = Math.hypot(tx - q.x, tz - q.z);
        if (jump) { this.largo = false; q.x = tx; q.z = tz; q.vx = q.vz = 0; if (still) this.apunta(m); }
        else {
            const v = far < 1.2 ? 0 : Math.min(7 + Math.max(0, Math.min(3.5, (far - 8) * 0.25)), far * 1.3), wx = far > 0.01 ? ((tx - q.x) / far) * v : 0, wz = far > 0.01 ? ((tz - q.z) / far) * v : 0, ax = wx - q.vx, az = wz - q.vz, a = Math.hypot(ax, az), k = a > 7 * DT ? (7 * DT) / a : 1;
            q.vx += ax * k; q.vz += az * k; q.x += q.vx * DT; q.z += q.vz * DT;
        }
        for (const p of m.bodies) {
            if (p.out > 0) continue;
            const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz);
            if (d < LUGAR && d > 1e-4) { const w = Math.min(LUGAR - d, 6 * DT); q.x += (dx / d) * w; q.z += (dz / d) * w; }
        }
        const sp = Math.hypot(q.vx, q.vz); q.phase += (sp * DT * Math.PI * 2) / Math.min(4.2, Math.max(1.5, 1.3 + sp * 0.42));
        const to = still ? this.mira : sp > 2.6 ? Math.atan2(q.vz, q.vx) : Math.atan2(b.z - q.z, b.x - q.x), off = Math.atan2(Math.sin(to - q.dir), Math.cos(to - q.dir));
        q.dir += Math.max(-7 * DT, Math.min(7 * DT, off * 0.2));
    }
    private mira = 0;
    /** De costado, mirando a la pelota, y con el brazo que da para donde ataca el que la recibe. */
    private apunta(m: Match) { const q = this.q, face = m.ball.z >= q.z ? 1 : -1; this.mira = (face * Math.PI) / 2; q.brazo = m.att(m.cobro.team) * face > 0 ? -1 : 1; }
    private antes: number[] = [];
    /** Si en este paso la mayoría de los jugadores cambió de lugar de golpe. */
    private rearmado(m: Match): boolean {
        const was = this.antes; let n = 0;
        m.bodies.forEach((p, i) => { if (was.length && Math.hypot(p.x - was[i * 2], p.z - was[i * 2 + 1]) > 3) n++; was[i * 2] = p.x; was[i * 2 + 1] = p.z; });
        return n > m.bodies.length / 3;
    }
}
