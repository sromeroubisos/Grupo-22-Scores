/*
 * El filtro de la Comunidad: lo que se sube se ve enseguida, salvo que traiga un insulto, algo de odio o sexual, o un link.
 * Eso queda esperando a que lo mire el equipo. Compara palabras enteras, así un apellido que contiene otra palabra no molesta. Puro.
 */
/** Palabras enteras. Las que además son apellidos comunes no están: una lista de jugadores tiene miles. */
const PALABRAS = new Set((
    'puto,puta,putos,putas,putito,putita,pija,pijas,poronga,porongas,chota,choto,chotos,verga,vergas,pelotudo,pelotuda,pelotudos,boludo,boluda,boludos,forro,forra,forros,sorete,soretes,mierda,mierdas,' +
    'cagon,cagona,cagones,trolo,trolos,trola,trolas,maricon,maricones,marica,maricas,culo,culos,culiado,culiao,culero,orto,ortos,hdp,hdrmp,lpm,lcdtm,pendejo,pendeja,cabron,cabrones,gilipollas,joder,' +
    'coño,follar,coger,garchar,mogolico,mogolica,mogolicos,retrasado,retrasados,subnormal,violador,violadores,violacion,pedofilo,pedofilos,pedofilia,porno,pornografia,nazi,nazis,hitler,sudaca,sudacas,negrata,villero,villeros,fuck,fucker,' +
    'fuckers,fucking,shit,bitch,bitches,cunt,cunts,pussy,whore,slut,asshole,faggot,faggots,fag,nigger,niggers,nigga,retard,rape,rapist,porn,pedo,kkk,merde,putain,salope,' +
    'connard,encule,cazzo,stronzo,vaffanculo,troia,frocio,caralho,buceta,viado,foda,arschloch,fotze,hure,schwuchtel').split(','));
/** Estas también cuentan pegadas a otras. */
const PEGADAS = ['hijodeputa', 'hijosdeputa', 'hijodemilputa', 'hijaputa', 'conchadetumadre', 'conchadesumadre', 'conchatumadre', 'putamadre', 'chupapija', 'chupala', 'motherfuck', 'heilhitler', 'siegheil', 'negrodemierda', 'judiodemierda'];
const LINK = /https?:|www\.|\.(com|net|org|io|ru|xyz|tk|gg|me)\b|t\.me\/|wa\.me|\+?\d[\d\s-]{8,}\d/i;
const LETRA: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', $: 's', '!': 'i' };
/** Sin tildes, en minúscula, con los números que se usan de letras y sin letras repetidas de más: «PUUUT4» es «puta». */
const llano = (t: string) => t.normalize('NFD').replace(/n\u0303/gi, 'ñ').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[013457@$!]/g, (c) => LETRA[c]).replace(/([a-zñ])\1{2,}/g, '$1');
/** Si ese texto no se puede mostrar sin que alguien lo mire. */
export function grave(text: string): boolean {
    if (LINK.test(text)) return true;
    const t = llano(text), junto = t.replace(/[^a-zñ]/g, '');
    if (PEGADAS.some((p) => junto.includes(p))) return true;
    // Palabra por palabra, y también las que se escriben con las letras separadas: «p u t o».
    return t.split(/[^a-zñ]+/).some((w) => PALABRAS.has(w)) || (/^([a-zñ][\s._-]+){2,}[a-zñ]$/.test(t.trim()) && PALABRAS.has(junto));
}
/** Todo lo que se lee de una base: nombres de clubes, divisiones, jugadores, copas y estadios. Los códigos no se leen. */
const CODIGOS = new Set(['id', 'up', 'down', 'clubs', 'with', 'kit', 'look', 'sport', 'formato', 'pos', 'pos2', 'pos3', 'from', 'land', 'zona', 'gender', 'group', 'tactics', 'foco', 'fran']);
export function textosDe(v: unknown, out: string[] = []): string[] {
    if (typeof v === 'string') out.push(v);
    else if (Array.isArray(v)) for (const x of v) textosDe(x, out);
    else if (v && typeof v === 'object') { const q = v as Record<string, unknown>; if (typeof q.last === 'string') out.push(`${String(q.first ?? '')} ${q.last}`); for (const [k, x] of Object.entries(q)) if (!CODIGOS.has(k)) textosDe(x, out); }
    return out;
}
/** El primer texto que no pasa, o null. */
export const queMolesta = (...v: unknown[]): string | null => textosDe(v).find(grave) ?? null;
