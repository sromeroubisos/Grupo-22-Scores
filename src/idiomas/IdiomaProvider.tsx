'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import { EVENTO_IDIOMA, guardar, IDIOMA_BASE, idiomaInicial, rutaSinTraducir, type Idioma, type IdiomaTraducido } from './idiomas';
import { paises } from './paises';
import { traducirPagina, type PaginaTraducida } from './pagina';
import { crearTraductor, type Textos } from './traductor';

/** Cada idioma se baja sólo si hace falta: quien lee en español no descarga nada. */
const CARGAR: Record<IdiomaTraducido, () => Promise<{ default: Textos }>> = {
    en: () => import('./textos/en.json'),
    pt: () => import('./textos/pt.json'),
    fr: () => import('./textos/fr.json'),
    it: () => import('./textos/it.json'),
};

interface Valor {
    idioma: Idioma;
    elegir: (idioma: Idioma) => void;
}

const Contexto = createContext<Valor>({ idioma: IDIOMA_BASE, elegir: () => {} });

const nada = () => () => {};

/**
 * El idioma elegido. Hay partes de la página que React arma segundos después que el resto: mientras
 * tanto se contesta español, que es lo que mandó el servidor, para que no las dibuje de nuevo.
 */
export function useIdioma(): Valor {
    const valor = useContext(Contexto);
    const armado = useSyncExternalStore(nada, () => true, () => false);
    return armado ? valor : { ...valor, idioma: IDIOMA_BASE };
}

export default function IdiomaProvider({ children }: { children: ReactNode }) {
    const pathname = usePathname();
    // Arranca en español, igual que lo que mandó el servidor; el idioma real se sabe recién acá.
    const [idioma, setIdioma] = useState<Idioma>(IDIOMA_BASE);
    const pagina = useRef<PaginaTraducida | null>(null);
    const sinTraducir = rutaSinTraducir(pathname);

    useEffect(() => setIdioma(idiomaInicial()), []);

    const elegir = useCallback((nuevo: Idioma) => {
        guardar(nuevo);
        setIdioma(nuevo);
        window.dispatchEvent(new CustomEvent(EVENTO_IDIOMA, { detail: nuevo }));
    }, []);

    useEffect(() => {
        if (idioma === 'es' || sinTraducir) return;
        let vigente = true;
        CARGAR[idioma]()
            .then(({ default: textos }) => {
                if (!vigente) return;
                document.documentElement.lang = idioma === 'pt' ? 'pt-BR' : idioma;
                pagina.current = traducirPagina(crearTraductor(idioma, textos, paises(idioma)));
            })
            .catch(() => {
                // Sin conexión o descarga cortada: la página queda en español, entera.
            });
        return () => {
            vigente = false;
            pagina.current?.parar();
            pagina.current = null;
            document.documentElement.lang = 'es';
        };
    }, [idioma, sinTraducir]);

    useEffect(() => {
        pagina.current?.repasar();
    }, [pathname]);

    const valor = useMemo(() => ({ idioma, elegir }), [idioma, elegir]);
    return <Contexto.Provider value={valor}>{children}</Contexto.Provider>;
}
