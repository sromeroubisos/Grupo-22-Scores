/*
 * Compilar un programa de dibujo traba la pantalla: el de los jugadores, un segundo entero en un equipo modesto. Acá se
 * compilan sin esperar, en un lienzo aparte y mientras se mira el menú. El navegador guarda el resultado, y cuando el
 * partido o las fotos los piden ya están hechos.
 */
import { FINISHERS } from './post.ts';
import { HFS, HVS, PROGRAMS } from './scene.ts';

let done: Promise<void> | null = null;
/** Se cumple cuando están listos, o si el navegador no sabe hacerlo sin trabar. Se puede llamar todas las veces que haga falta. */
export function prepara(): Promise<void> { return (done ??= compile().catch(() => { /* se compilan en el momento, como siempre */ })); }

async function compile() {
    // Los mismos permisos que el lienzo del partido: así los dos usan la misma placa.
    const gl = document.createElement('canvas').getContext('webgl2', { antialias: false, stencil: true, alpha: false, powerPreference: 'high-performance' }), ext = gl?.getExtension('KHR_parallel_shader_compile');
    if (!gl || !ext) return;
    const l = [[HVS, HFS], ...FINISHERS, ...PROGRAMS].map(([vs, fs]) => {
        const p = gl.createProgram()!;
        for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]] as [number, string][]) { const sh = gl.createShader(t)!; gl.shaderSource(sh, s); gl.compileShader(sh); gl.attachShader(p, sh); }
        gl.linkProgram(p); return p;
    });
    gl.flush();
    for (let n = 0; n < 160 && !gl.isContextLost() && l.some((p) => !gl.getProgramParameter(p, ext.COMPLETION_STATUS_KHR)); n++) await new Promise((k) => setTimeout(k, 50));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
}
