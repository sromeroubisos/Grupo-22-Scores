/**
 * Aplica el traductor sobre la página: cambia lo que se VE, nunca el estado ni los datos.
 *
 * Sólo cambia el contenido de los textos que ya existen (no agrega ni reemplaza nodos), así que React
 * sigue siendo el dueño de la pantalla: cuando actualiza un marcador, el texto nuevo se traduce antes
 * de pintarse. Al volver al español, cada texto recupera su original.
 */
import type { Traductor } from './traductor.ts';

const ATRIBUTOS = ['aria-label', 'placeholder', 'title', 'alt'] as const;

/**
 * Lo que no se toca: código, lo que escribe la persona, y lo marcado a mano con `data-idioma-propio`
 * (el cuerpo de una nota, las placas para exportar, los juegos que manejan su propio idioma).
 */
const AFUERA = 'script,style,noscript,textarea,code,pre,[contenteditable="true"],[data-idioma-propio],[translate="no"]';

interface Recuerdo { original: string; puesto: string }

/** Cuándo se vuelve a mirar: hay partes de la página que React termina de armar más tarde. */
const REPASOS = [150, 500, 1200, 2500, 5000, 9000];

/** Lo poco que se mira de React: si el elemento, o algo que lo contiene, está sin colocar o sin hidratar. */
interface Fibra { flags: number; alternate: Fibra | null; return: Fibra | null }
const SIN_TERMINAR = 2 | 4096;

export interface PaginaTraducida {
    /** Vuelve a mirar todo (al cambiar de pantalla). */
    repasar: () => void;
    /** Deja de traducir y devuelve los textos originales. */
    parar: () => void;
}

export function traducirPagina(traductor: Traductor, raiz: HTMLElement = document.body): PaginaTraducida {
    const textos = new WeakMap<Node, Recuerdo>();
    const atributos = new WeakMap<Element, Partial<Record<(typeof ATRIBUTOS)[number], Recuerdo>>>();
    let claveReact: string | null = null;
    let relojes: number[] = [];

    /**
     * ¿React ya terminó con este elemento? Una parte de la página puede quedar a medio armar varios
     * segundos; cambiarle un texto antes haría que no coincida con lo que espera, y la dibujaría de
     * nuevo entera. Se mira igual que lo hace React al recibir un clic (`getNearestMountedFiber`).
     */
    const firmes = new WeakSet<Element>();
    function listo(el: Element): boolean {
        if (firmes.has(el)) return true;
        claveReact ??= Object.keys(el).find((k) => k.startsWith('__reactFiber$')) ?? null;
        if (claveReact === null) return false;
        const fibra = (el as unknown as Record<string, Fibra | undefined>)[claveReact];
        if (!fibra) return false;
        if (!fibra.alternate) {
            for (let f: Fibra | null = fibra; f; f = f.return) if (f.flags & SIN_TERMINAR) return false;
        }
        firmes.add(el);
        return true;
    }

    function texto(n: Text) {
        const actual = n.nodeValue ?? '';
        const r = textos.get(n);
        if (r && r.puesto === actual) return;
        const lugar = n.parentElement?.closest<HTMLElement>('[data-idioma-tipo]')?.dataset.idiomaTipo;
        const puesto = traductor.traducir(actual, lugar);
        if (puesto === actual) {
            if (r) textos.delete(n);
            return;
        }
        textos.set(n, { original: actual, puesto });
        n.nodeValue = puesto;
    }

    function atributo(el: Element, a: (typeof ATRIBUTOS)[number]) {
        const actual = el.getAttribute(a);
        if (actual === null) return;
        const guardado = atributos.get(el);
        if (guardado?.[a]?.puesto === actual) return;
        const puesto = traductor.traducir(actual);
        if (puesto === actual) return;
        atributos.set(el, { ...guardado, [a]: { original: actual, puesto } });
        el.setAttribute(a, puesto);
    }

    function recorrer(desde: Node) {
        if (desde.nodeType === Node.TEXT_NODE) {
            const p = desde.parentElement;
            if (p && listo(p) && !p.closest(AFUERA)) texto(desde as Text);
            return;
        }
        if (desde.nodeType !== Node.ELEMENT_NODE || (desde as Element).closest(AFUERA)) return;
        const tw = document.createTreeWalker(desde, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, (n) =>
            n.nodeType === Node.ELEMENT_NODE && (n as Element).matches(AFUERA) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT,
        );
        for (let n: Node | null = desde; n; n = tw.nextNode()) {
            if (n.nodeType === Node.TEXT_NODE) {
                if (n.parentElement && listo(n.parentElement)) texto(n as Text);
            } else if (listo(n as Element)) {
                for (const a of ATRIBUTOS) atributo(n as Element, a);
            }
        }
    }

    const observador = new MutationObserver((cambios) => {
        for (const c of cambios) {
            if (c.type === 'childList') c.addedNodes.forEach(recorrer);
            else if (c.type === 'characterData') recorrer(c.target);
            else if (c.attributeName && !(c.target as Element).closest(AFUERA) && listo(c.target as Element)) {
                atributo(c.target as Element, c.attributeName as (typeof ATRIBUTOS)[number]);
            }
        }
        // Los cambios que hicimos recién también quedan anotados: se descartan para no dar vueltas.
        observador.takeRecords();
    });

    let tituloOriginal: string | null = null;
    let tituloPuesto: string | null = null;
    function titulo() {
        if (document.title === tituloPuesto) return;
        const nuevo = traductor.traducir(document.title);
        if (nuevo === document.title) return;
        tituloOriginal = document.title;
        tituloPuesto = nuevo;
        document.title = nuevo;
    }

    function pasada() {
        recorrer(raiz);
        observador.takeRecords();
        titulo();
    }

    function repasar() {
        relojes.forEach((t) => window.clearTimeout(t));
        pasada();
        relojes = REPASOS.map((ms) => window.setTimeout(pasada, ms));
    }

    observador.observe(raiz, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: [...ATRIBUTOS] });

    // Los avisos del navegador no son parte de la página: se traducen al salir.
    const confirmar = window.confirm;
    const avisar = window.alert;
    window.confirm = (m?: string) => confirmar.call(window, m === undefined ? m : traductor.traducir(String(m)));
    window.alert = (m?: unknown) => avisar.call(window, m === undefined ? m : traductor.traducir(String(m)));

    repasar();

    return {
        repasar,
        parar() {
            observador.disconnect();
            relojes.forEach((t) => window.clearTimeout(t));
            window.confirm = confirmar;
            window.alert = avisar;
            if (tituloOriginal !== null && document.title === tituloPuesto) document.title = tituloOriginal;
            const tw = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
            for (let n: Node | null = raiz; n; n = tw.nextNode()) {
                const r = textos.get(n);
                if (r && n.nodeValue === r.puesto) n.nodeValue = r.original;
                if (n.nodeType !== Node.ELEMENT_NODE) continue;
                const el = n as Element;
                for (const [a, v] of Object.entries(atributos.get(el) ?? {})) {
                    if (v && el.getAttribute(a) === v.puesto) el.setAttribute(a, v.original);
                }
            }
        },
    };
}
