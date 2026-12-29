/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
/* Dirigir el partido desde el banco: la pizarra, la velocidad y las órdenes en vivo. Acá la barra es el juego, por eso queda a la vista. */
import { useState } from 'react';
import { lum, nameOf, type Kit, type Sport, type Tactics } from '@/features/primera/data/model';
import type { Match, Side } from '@/features/primera/match/core';
import Defensa from './Defensa';
import { DIALS } from './diales';
import b from './banco.module.css';

export type Marcha = 1 | 2 | 4;
const MARCHAS: Marcha[] = [1, 2, 4], NIVEL = [0.12, 0.5, 0.88], cerca = (v: number) => (v < 0.34 ? 0 : v > 0.66 ? 2 : 1);

/** Las perillas de la táctica, en tres posiciones. */
export const Ordenes = ({ sport, t, onT }: { sport: Sport; t: Tactics; onT: (t: Tactics) => void }) => <div className={b.perillas}>{DIALS.map((d) => <div key={d.k} role="group" aria-label={d.label[sport]}><strong>{d.label[sport]}</strong><span>{[d.lo, 'Normal', d.hi].map((label, i) => <button key={label} type="button" aria-pressed={cerca(t[d.k]) === i} onClick={() => onT({ ...t, [d.k]: NIVEL[i] })}>{label}</button>)}</span></div>)}{sport === 'rugby' && t.formation !== 'seven' && <div className={b.defiende}><Defensa t={t} onChange={onT} /></div>}</div>;

export default function Banco({ sport, t, onT, marcha, onMarcha, pizarra, onPizarra, cansados, onCambios }: { sport: Sport; t: Tactics; onT: (t: Tactics) => void; marcha: Marcha; onMarcha: (v: Marcha) => void; pizarra: boolean; onPizarra: (v: boolean) => void; /** Cuántos cambios pide el cuerpo técnico. */ cansados: number; onCambios: () => void }) {
    const [open, setOpen] = useState(false);
    return <div className={b.banco} data-banco data-tabla={pizarra || undefined}>
        {open && <section className={b.ordenes} aria-label="Órdenes"><Ordenes sport={sport} t={t} onT={onT} /></section>}
        <nav className={b.barra} aria-label="Banco">
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)}>Órdenes</button>
            <button type="button" onClick={onCambios}>Cambios{cansados > 0 && <i aria-label={cansados === 1 ? 'Se recomienda un cambio' : `Se recomiendan ${cansados} cambios`}>{cansados}</i>}</button>
            <button type="button" onClick={() => onPizarra(!pizarra)}>{pizarra ? 'Ver la cancha' : 'Ver la pizarra'}</button>
            <button type="button" className={b.marcha} aria-label={`Velocidad: ${marcha}. Cambiar`} onClick={() => onMarcha(MARCHAS[(MARCHAS.indexOf(marcha) + 1) % MARCHAS.length])}>×{marcha}</button>
        </nav>
    </div>;
}

/** La cancha entera desde arriba, con el número de cada uno. Acostada si la pantalla es ancha y parada si es alta. */
export function dibujarPizarra(c: HTMLCanvasElement, m: Match, kits: [Kit, Kit], /** El lado que se dirige: a esos se les ve el cansancio. */ mio?: Side) {
    const dpr = Math.min(2, devicePixelRatio || 1), W = Math.round(c.clientWidth * dpr), H = Math.round(c.clientHeight * dpr); if (!W || !H) return;
    if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
    const g = c.getContext('2d')!, R = m.sport === 'rugby', [X, Z] = R ? [60, 35] : [47, 27.5], up = H > W, k = Math.min((up ? H : W) / (2 * X + 4), (up ? W : H) / (2 * Z + 4));
    // El texto va siempre derecho: se gira el punto, no el dibujo.
    const at = (x: number, z: number): [number, number] => (up ? [W / 2 + z * k, H / 2 - x * k] : [W / 2 + x * k, H / 2 + z * k]);
    const line = (x0: number, z0: number, x1: number, z1: number) => { g.beginPath(); g.moveTo(...at(x0, z0)); g.lineTo(...at(x1, z1)); g.stroke(); };
    const rect = (x0: number, x1: number, color: string) => { const [a, b0] = at(x0, -Z), [d, e] = at(x1, Z); g.fillStyle = color; g.fillRect(Math.min(a, d), Math.min(b0, e), Math.abs(d - a), Math.abs(e - b0)); };
    g.fillStyle = '#0b1210'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 12; i++) rect(-X + (i * X) / 6, -X + ((i + 1) * X) / 6, R ? (i % 2 ? '#1d5c33' : '#226a3b') : i % 2 ? '#1c5a9c' : '#2064ab');
    g.strokeStyle = 'rgba(255,255,255,.75)'; g.lineWidth = Math.max(1, k * 0.16);
    line(-X, -Z, X, -Z); line(-X, Z, X, Z); line(-X, -Z, -X, Z); line(X, -Z, X, Z);
    for (const x of R ? [-50, -28, 0, 28, 50] : [-22.9, 0, 22.9]) line(x, -Z, x, Z);
    if (R) { g.setLineDash([k * 1.6, k * 1.6]); for (const x of [-40, -10, 10, 40]) line(x, -Z, x, Z); g.setLineDash([]); }
    else for (const s of [-1, 1]) { g.beginPath(); for (let i = 0; i <= 24; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 24, p = at(s * (45.7 - Math.cos(a) * 14.6), Math.sin(a) * 16.4); if (i) g.lineTo(...p); else g.moveTo(...p); } g.stroke(); }
    // Para dónde ataca el tuyo.
    if (mio !== undefined) { const s = m.att(mio); g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = k * 1.1; g.lineJoin = 'miter'; for (const d of [-7, 0, 7]) { g.beginPath(); g.moveTo(...at(s * (d - 2), -5)); g.lineTo(...at(s * (d + 2), 0)); g.lineTo(...at(s * (d - 2), 5)); g.stroke(); } }
    const r = Math.max(8.5 * dpr, k * 1.6); g.lineJoin = 'round'; g.textAlign = 'center'; g.textBaseline = 'middle'; const letra = (px: number) => { g.font = `800 ${Math.round(px)}px Outfit, system-ui, sans-serif`; };
    letra(r * 1.2);
    // El que la lleva va último: queda arriba de la montonera.
    const con = m.bodies[m.ball.holder];
    for (const q of [...m.bodies.filter((b) => b !== con), ...(con ? [con] : [])]) {
        if (q.out > 0) continue; const [x, y] = at(q.x, q.z), kit = kits[q.team], dark = lum(kit.a) < 0.45;
        g.fillStyle = kit.a; g.strokeStyle = q === con ? '#ffe14d' : q.team ? '#14201b' : '#ffffff'; g.lineWidth = Math.max(1.5, r * (q === con ? 0.3 : 0.17)); g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke();
        g.fillStyle = dark ? '#fff' : '#14201b'; g.fillText(String(m.dorsal(q)), x, y + r * 0.06);
        // De los tuyos, el que está cansado: cuánto le queda.
        const v = q.team === mio ? m.fuelOf(q.p) : 1; if (v < 0.74) { g.lineWidth = Math.max(2, r * 0.24); g.strokeStyle = v < 0.6 ? '#ff6a2b' : '#ffb13c'; g.beginPath(); g.arc(x, y, r * 1.3, -Math.PI / 2, -Math.PI / 2 + Math.max(0.04, v) * Math.PI * 2); g.stroke(); }
    }
    const [x, y] = at(m.ball.x, m.ball.z), alto = 1 + Math.min(1, Math.max(0, m.ball.y ?? 0) / 12), px = con ? x + r * 0.95 : x, py = con ? y + r * 0.95 : y;
    g.fillStyle = '#ffe14d'; g.strokeStyle = '#14201b'; g.lineWidth = Math.max(1.5, r * 0.18); g.beginPath(); g.arc(px, py, r * 0.5 * alto, 0, 7); g.fill(); g.stroke();
    // Quién la lleva, con nombre.
    if (con) {
        letra(Math.max(13 * dpr, r * 0.95)); const [cx, cy] = at(con.x, con.z), t = nameOf(con.p), w = g.measureText(t).width + 12 * dpr, h = Math.max(20 * dpr, r * 1.4), tx = Math.min(W - w / 2 - 2, Math.max(w / 2 + 2, cx)), ty = cy - r - h / 2 - 5 * dpr < h / 2 ? cy + r + h / 2 + 8 * dpr : cy - r - h / 2 - 5 * dpr;
        g.fillStyle = 'rgba(8,14,12,.82)'; g.fillRect(tx - w / 2, ty - h / 2, w, h); g.fillStyle = '#fff'; g.fillText(t, tx, ty + h * 0.04);
    }
}
