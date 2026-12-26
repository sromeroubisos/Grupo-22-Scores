/** @jsxImportSource @/app/juegos/minijuegos/primera/idioma */
/** Los símbolos de PlayStation, dibujados: con la letra del sitio el círculo y el cuadrado salían la mitad de grandes. */
const SIGNO: Record<string, string> = { '✕': 'M5 5l14 14M19 5L5 19', '○': 'M12 3.5a8.5 8.5 0 1 0 .01 0z', '□': 'M4.5 4.5h15v15h-15z', '△': 'M12 3.5l9.5 16.5h-19z' };
export function Kbd({ children }: { children: string }) {
    return <kbd>{children.split(/([✕○□△])/).filter(Boolean).map((q, i) => (SIGNO[q] ? <svg key={i} viewBox="0 0 24 24" role="img" style={{ width: '1em', height: '1em', verticalAlign: '-.12em', transform: 'none' }} fill="none" stroke="currentColor" strokeWidth="3" strokeLinejoin="round" strokeLinecap="round"><title>{q}</title><path d={SIGNO[q]} /></svg> : q))}</kbd>;
}
