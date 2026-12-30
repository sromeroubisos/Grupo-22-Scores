/* La entrada al juego: la tarjeta crece hasta llenar la pantalla y se abre en dos hojas, con el menú detrás. Vive afuera de React porque pasa de una página a la otra. */
/** El celular parado con el juego acostado: los toques llegan en el sistema del vidrio. */
export const SIDEWAYS = '(hover: none) and (pointer: coarse) and (orientation: portrait)';
const LISTA = 'primera:lista';
/** El juego avisa que ya dibujó el menú. */
export const juegoListo = () => requestAnimationFrame(() => requestAnimationFrame(() => dispatchEvent(new Event(LISTA))));

const CRECE = 460, ABRE = 680;
let abierta = false;
/** Anima desde la portada `img` y llama a `ir` cuando la tapa llena la pantalla. */
export function entrar(img: HTMLImageElement, ir: () => void) {
    if (abierta) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.body.animate) { ir(); return; }
    abierta = true; document.documentElement.dataset.entrada = '';
    // Con el celular parado el juego va acostado: la tapa gira con él mientras crece.
    const gira = matchMedia(SIDEWAYS).matches, r = img.parentElement!.getBoundingClientRect(), vw = innerWidth, vh = innerHeight, W = gira ? vh : vw, H = gira ? vw : vh;
    const fondo = document.createElement('div'), tapa = document.createElement('div');
    fondo.setAttribute('aria-hidden', 'true');
    fondo.style.cssText = 'position:fixed;inset:0;z-index:3000;overflow:hidden;touch-action:none';
    tapa.style.cssText = `position:absolute;left:${(vw - W) / 2}px;top:${(vh - H) / 2}px;width:${W}px;height:${H}px;perspective:${W * 1.3}px;will-change:transform`;
    const hojas = [0, 1].map((k) => {
        const h = document.createElement('div'), i = document.createElement('img'), half = Math.ceil(W / 2);
        // Medio píxel de más de cada lado: así no se ve la unión.
        h.style.cssText = `position:absolute;top:0;bottom:0;${k ? 'right' : 'left'}:0;width:${half + 0.5}px;overflow:hidden;transform-origin:${k ? '100%' : '0%'} 50%;backface-visibility:hidden;background:#0c1512`;
        i.alt = ''; i.src = img.currentSrc || img.src;
        i.style.cssText = `position:absolute;top:0;${k ? 'right' : 'left'}:0;width:${W}px;height:${H}px;max-width:none;object-fit:cover`;
        h.append(i); tapa.append(h); return h;
    });
    // La versión grande llega después: se cambia cuando está decodificada.
    const big = new Image(); big.sizes = '100vw'; big.srcset = img.srcset; big.src = img.src;
    void big.decode().then(() => { for (const h of hojas) (h.firstChild as HTMLImageElement).src = big.currentSrc; }).catch(() => { /* queda la chica */ });
    fondo.append(tapa); document.body.append(fondo);
    // En la computadora el sitio va achicado: acá adentro las medidas son las de la pantalla.
    fondo.style.zoom = String(fondo.clientWidth / fondo.getBoundingClientRect().width || 1);

    const s = Math.max(r.width / W, r.height / H), cx = r.left + r.width / 2 - vw / 2, cy = r.top + r.height / 2 - vh / 2, ix = Math.max(0, (W - r.width / s) / 2), iy = Math.max(0, (H - r.height / s) / 2);
    const cierra = () => { abierta = false; delete document.documentElement.dataset.entrada; fondo.remove(); removeEventListener('popstate', cierra); removeEventListener(LISTA, abre); clearTimeout(tope); };
    let creci = false, listo = false, abriendo = false;
    const abre = () => {
        listo = true; if (!creci || abriendo) return;
        abriendo = true; fondo.style.pointerEvents = 'none';
        const opt = { duration: ABRE, easing: 'cubic-bezier(.6,0,.2,1)', fill: 'forwards' as const };
        hojas.forEach((h, k) => h.animate([{ transform: 'rotateY(0deg)', opacity: 1 }, { opacity: 1, offset: 0.75 }, { transform: `rotateY(${k ? 105 : -105}deg)`, opacity: 0 }], opt));
        setTimeout(cierra, ABRE + 30);
    };
    // Si el juego tarda o falla, la tapa no queda puesta para siempre.
    const tope = setTimeout(() => { creci = true; abre(); }, 7000);
    addEventListener(LISTA, abre); addEventListener('popstate', cierra);
    void tapa.animate([
        { transform: `translate(${cx}px,${cy}px) scale(${s})`, clipPath: `inset(${iy}px ${ix}px round ${14 / s}px)` },
        { transform: `translate(0px,0px) ${gira ? 'rotate(90deg) ' : ''}scale(1)`, clipPath: 'inset(0px 0px round 0px)' },
    ], { duration: CRECE, easing: 'cubic-bezier(.3,.7,.1,1)', fill: 'forwards' }).finished.then(() => { creci = true; if (listo) abre(); else ir(); }).catch(() => { ir(); });
}
