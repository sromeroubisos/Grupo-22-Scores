/* La imagen para compartir: se dibuja en el dispositivo y no pasa por ningún servidor. Sin escudos: cada club va con sus colores. */
import type { Kit } from '@/features/primera/data/model';

interface Uno { name: string; club: string; kit: Kit; /** Es de tu club. */ mio: boolean }
export interface Placa { titulo: string; sub: string; lista?: (Uno & { que: string; dato: string })[]; campo?: (Uno & { n: number })[]; /** Las líneas, de adelante hacia atrás: qué lugares van en cada una. */ filas?: number[][]; /** Las cartas que están en pantalla, una por lugar: se dibujan igual. */ cartas?: HTMLElement[] }
const W = 1080, H = 1350, INK = '#ffffff', DIM = '#b9d3c4', GOLD = '#ffd84a';

/** Lo más grande que entra en ese ancho. */
export function texto(g: CanvasRenderingContext2D, t: string, x: number, y: number, max: number, px: number, peso: number, color: string, al: CanvasTextAlign = 'left') {
    const fam = getComputedStyle(document.body).fontFamily || 'sans-serif'; g.textAlign = al; g.fillStyle = color;
    for (; px > 14; px -= 2) { g.font = `${peso} ${px}px ${fam}`; if (g.measureText(t).width <= max) break; }
    g.fillText(t, x, y);
}
const ficha = (g: CanvasRenderingContext2D, kit: Kit, x: number, y: number, r: number, mio: boolean) => {
    g.save(); g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.clip(); g.fillStyle = kit.a; g.fillRect(x - r, y - r, r * 2, r * 2); g.fillStyle = kit.b; g.fillRect(x - r, y + r * 0.35, r * 2, r); g.restore();
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.lineWidth = mio ? 7 : 4; g.strokeStyle = mio ? GOLD : INK; g.stroke();
};
/** Espera a que estén las fotos, sin quedarse esperando si el equipo no puede con el 3D. */
async function fotos(l: HTMLElement[]) { for (let i = 0; i < 25 && l.some((e) => !e.querySelector('canvas[data-ok]')); i++) await new Promise((r) => setTimeout(r, 200)); }
/** Un dibujo de la carta como imagen, con sus colores puestos: afuera de la página las variables no existen. */
async function dibujo(svg: SVGSVGElement, recorte: string): Promise<HTMLImageElement> {
    const cs = getComputedStyle(svg), color = (_: string, v: string, si?: string): string => cs.getPropertyValue(v).trim() || (si ? si.trim().replace(VAR, color) : 'none');
    const t = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="560" viewBox="0 0 200 280">${recorte}${svg.innerHTML}</svg>`.replace(VAR, color), img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(t)}`; await img.decode(); return img;
}
const VAR = /var\((--[\w-]+)(?:,((?:[^()]|\([^()]*\))*))?\)/g;
/** La carta que está en pantalla, dibujada en la placa: fondo, foto, borde y puntaje. */
async function carta(g: CanvasRenderingContext2D, el: HTMLElement, x: number, y: number, w: number): Promise<boolean> {
    try {
        const [a, b] = el.querySelectorAll('svg'), face = el.querySelector('canvas'), vale = el.querySelector('b'), box = el.getBoundingClientRect(), k = w / box.width, h = w * 1.4, letras = [...el.querySelectorAll<HTMLElement>('b, small')], entera = letras.length > 1;
        const fondo = await dibujo(a, ''), borde = await dibujo(b, a.querySelector('clipPath')?.outerHTML ?? ''); g.drawImage(fondo, x, y, w, h);
        if (face?.dataset.ok) { const r = face.getBoundingClientRect(), fx = x + (r.left - box.left) * k, fy = y + (r.top - box.top) * k, fw = r.width * k, fh = r.height * k; g.save(); g.beginPath(); g.rect(entera ? x + w * 0.012 : fx, fy - fh, entera ? w * 0.976 : fw * 0.85, fh * 2); g.clip(); g.drawImage(face, fx, fy, fw, fh); g.restore(); }
        g.drawImage(borde, x, y, w, h);
        // La carta entera lleva también el nombre y el puesto: cada texto va donde se lo ve.
        if (entera) for (const e of letras) { const v = getComputedStyle(e), q = e.getBoundingClientRect(); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = v.color; g.font = `${v.fontWeight} ${parseFloat(v.fontSize) * k}px ${v.fontFamily}`; g.fillText(e.textContent ?? '', x + (q.left + q.width / 2 - box.left) * k, y + (q.top + q.height / 2 - box.top) * k, w * 0.9); }
        else if (vale) { const v = getComputedStyle(vale); g.textAlign = 'left'; g.fillStyle = v.color; g.font = `900 ${w * 0.3}px ${v.fontFamily}`; g.fillText(vale.textContent ?? '', x + w * 0.08, y + h * 0.09 + w * 0.25); }
        return true;
    } catch { return false; }
}
export async function placa(q: Placa): Promise<Blob | null> {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); if (!g) return null;
    try { await document.fonts.ready; } catch { /* con la letra que haya */ }
    g.fillStyle = '#0f3d2a'; g.fillRect(0, 0, W, H); g.fillStyle = '#134a33'; for (let i = 0; i < 5; i++) g.fillRect(0, 230 + i * 220, W, 110);
    g.textBaseline = 'alphabetic'; texto(g, q.titulo, 60, 130, W - 120, 92, 900, INK); texto(g, q.sub, 60, 190, W - 120, 36, 600, DIM);
    q.lista?.forEach((p, i) => {
        const y = 250 + i * 245; g.fillStyle = p.mio ? '#1d6a49' : '#0b2e20'; g.beginPath(); g.roundRect(60, y, W - 120, 215, 26); g.fill();
        ficha(g, p.kit, 160, y + 108, 58, p.mio); texto(g, p.que, 250, y + 58, 700, 32, 700, GOLD); texto(g, p.name, 250, y + 126, p.dato ? 500 : 720, 66, 900, INK); texto(g, p.club, 250, y + 176, 500, 32, 600, DIM); if (p.dato) texto(g, p.dato, W - 95, y + 126, 215, 44, 800, INK, 'right');
    });
    // Por líneas y no por la posición en la cancha: así entran las cartas y los nombres no se pisan.
    const F = q.filas ?? [], alto = 1075 / Math.max(1, F.length);
    if (q.cartas) await fotos(q.cartas);
    for (const [f, l] of F.entries()) for (const [i, n] of l.entries()) {
        const p = q.campo?.[n]; if (!p) continue;
        const cell = (W - 60) / l.length, x = 30 + cell * (i + 0.5), y = 222 + f * alto, w = 132, el = q.cartas?.[n], max = Math.min(300, cell - 12);
        if (!el || !await carta(g, el, x - w / 2, y + 10, w)) ficha(g, p.kit, x, y + 100, 60, p.mio);
        texto(g, `${p.n}. ${p.name}`, x, y + 226, max, 30, 800, p.mio ? GOLD : INK, 'center'); texto(g, p.club, x, y + 251, max, 21, 600, DIM, 'center');
    }
    texto(g, 'Primera · G22 Scores', W / 2, H - 28, W - 120, 28, 700, DIM, 'center');
    return new Promise((ok) => cv.toBlob(ok, 'image/png'));
}
/** Una carta del álbum, sola y en grande. */
export async function placaCarta(q: { carta: HTMLElement | null; name: string; titulo: string; club: string; sub: string; dato: string; kit: Kit }): Promise<Blob | null> {
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), el = q.carta?.querySelector<HTMLElement>('[data-tier]'); if (!g || !el) return null;
    try { await document.fonts.ready; } catch { /* con la letra que haya */ }
    const cs = getComputedStyle(q.carta!), f = g.createLinearGradient(0, 0, W, H); f.addColorStop(0, cs.getPropertyValue('--t').trim() || '#134a33'); f.addColorStop(1, cs.getPropertyValue('--t2').trim() || '#0b2e20'); g.fillStyle = f; g.fillRect(0, 0, W, H);
    await fotos([el]); const w = 560; if (!await carta(g, el, (W - w) / 2, 130, w)) ficha(g, q.kit, W / 2, 480, 200, true);
    g.textBaseline = 'alphabetic'; texto(g, q.name, W / 2, 1035, W - 120, 104, 900, INK, 'center'); if (q.titulo) texto(g, q.titulo, W / 2, 1105, W - 120, 54, 800, GOLD, 'center');
    texto(g, `${q.club} · ${q.sub}`, W / 2, 1175, W - 120, 38, 700, INK, 'center'); texto(g, q.dato, W / 2, 1230, W - 120, 38, 700, INK, 'center'); texto(g, 'Primera · G22 Scores', W / 2, H - 28, W - 120, 28, 700, INK, 'center');
    return new Promise((ok) => cv.toBlob(ok, 'image/png'));
}
/** La manda por donde la persona elija; si el dispositivo no puede, la guarda. */
export async function compartir(img: Blob, nombre: string, titulo: string): Promise<'enviada' | 'guardada' | 'cancelada'> {
    const f = new File([img], nombre, { type: img.type || 'image/png' });
    if (navigator.canShare?.({ files: [f] })) try { await navigator.share({ files: [f], title: titulo }); return 'enviada'; } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelada'; }
    bajar(img, nombre); return 'guardada';
}
export function bajar(b: Blob, nombre: string) { const url = URL.createObjectURL(b), a = document.createElement('a'); a.href = url; a.download = nombre; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 5000); }
