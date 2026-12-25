/*
 * LOS IDIOMAS DEL JUEGO y lo que cambia de uno a otro además de las palabras: cómo se escribe un puesto, los miles, la
 * puntuación, las letras de la tabla. Las palabras están en un archivo por idioma, que se baja recién al elegirlo.
 *
 * Suiza no tiene un idioma escrito propio: se ofrece el alemán como se escribe allá, sin ß y con los miles con apóstrofo.
 */
export type Idioma = 'es' | 'en' | 'pt' | 'fr' | 'it' | 'de' | 'de-CH' | 'ja' | 'zh';
export type Diccionario = Record<string, string>;

export interface Lengua {
    /** Escrito en su propio idioma, para la lista. */ nombre: string;
    /** El `lang` de la página: con él el navegador elige la letra. */ html: string;
    /** Un puesto: 1st, 1er, 1º. */ puesto: (n: number) => string;
    miles: string;
    /** Entre una oración y la que sigue. El japonés y el chino no llevan espacio. */ junta: string;
    /** El punto, la coma y los dos puntos del final. */ cierre: Partial<Record<string, string>>;
    /** Si una palabra va en minúscula al medio de una frase. En alemán los sustantivos no. */ minuscula: boolean;
    /** Las columnas de la tabla y la letra de ganado, empatado y perdido. */ letras: Record<string, string>;
    textos: () => Promise<Diccionario>;
}

const nth = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const DE: Lengua = {
    nombre: 'Deutsch', html: 'de', puesto: (n) => `${n}.`, miles: '.', junta: ' ', cierre: {}, minuscula: false,
    letras: { PJ: 'Sp', G: 'S', E: 'U', P: 'N', PF: 'P+', PC: 'P−', GF: 'T+', GC: 'T−', Dif: 'Diff', Pts: 'Pkt' }, textos: async () => (await import('./de.ts')).DIC,
};

export const LENGUAS: Record<Idioma, Lengua> = {
    es: { nombre: 'Español', html: 'es', puesto: (n) => `${n}º`, miles: '.', junta: ' ', cierre: {}, minuscula: true, letras: {}, textos: async () => ({}) },
    en: { nombre: 'English', html: 'en', puesto: nth, miles: ',', junta: ' ', cierre: {}, minuscula: true, letras: { PJ: 'P', G: 'W', E: 'D', P: 'L', PC: 'PA', GC: 'GA', Dif: 'Diff' }, textos: async () => (await import('./en.ts')).DIC },
    pt: { nombre: 'Português', html: 'pt-BR', puesto: (n) => `${n}º`, miles: '.', junta: ' ', cierre: {}, minuscula: true, letras: { PJ: 'J', G: 'V', P: 'D', PF: 'PP', GF: 'GP', Dif: 'SG', Bon: 'BP' }, textos: async () => (await import('./pt.ts')).DIC },
    fr: { nombre: 'Français', html: 'fr', puesto: (n) => (n === 1 ? '1er' : `${n}e`), miles: '\u202f', junta: ' ', cierre: { ':': '\u00a0:' }, minuscula: true, letras: { PJ: 'J', E: 'N', PF: 'PP', GF: 'BP', GC: 'BC', Dif: 'Diff' }, textos: async () => (await import('./fr.ts')).DIC },
    it: { nombre: 'Italiano', html: 'it', puesto: (n) => `${n}º`, miles: '.', junta: ' ', cierre: {}, minuscula: true, letras: { PJ: 'G', G: 'V', E: 'N', PC: 'PS', GC: 'GS', Dif: 'Diff', Pts: 'Pt' }, textos: async () => (await import('./it.ts')).DIC },
    de: DE,
    'de-CH': { ...DE, nombre: 'Deutsch (Schweiz)', html: 'de-CH', miles: '’', textos: async () => Object.fromEntries(Object.entries(await DE.textos()).map(([es, de]) => [es, de.replace(/ß/g, 'ss')])) },
    ja: { nombre: '日本語', html: 'ja', puesto: (n) => `${n}位`, miles: ',', junta: '', cierre: { '.': '。', ',': '、', ':': '：' }, minuscula: false, letras: { PJ: '試', G: '勝', E: '分', P: '敗', PF: '得', PC: '失', GF: '得', GC: '失', Dif: '差', Bon: 'BP', Pts: '点' }, textos: async () => (await import('./ja.ts')).DIC },
    zh: { nombre: '简体中文', html: 'zh-CN', puesto: (n) => `第${n}`, miles: ',', junta: '', cierre: { '.': '。', ',': '，', ':': '：' }, minuscula: false, letras: { PJ: '赛', G: '胜', E: '平', P: '负', PF: '得', PC: '失', GF: '进', GC: '失', Dif: '差', Bon: '奖', Pts: '分' }, textos: async () => (await import('./zh.ts')).DIC },
};
export const IDIOMAS = Object.keys(LENGUAS) as Idioma[];
