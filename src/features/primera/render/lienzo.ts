/* Un dibujo aparte que después se usa como textura: la máscara de sombras y el reflejo de la cancha mojada. */
export class Sheet {
    f: WebGLFramebuffer | null = null; t: WebGLTexture | null = null; w = 0; h = 0;
    private gl: WebGL2RenderingContext; private deep: boolean; private z: WebGLRenderbuffer | null = null;
    /** Con `deep`, lo de adelante tapa a lo de atrás. */
    constructor(gl: WebGL2RenderingContext, deep = false) { this.gl = gl; this.deep = deep; }
    /** Prepara el lienzo a ese tamaño y lo deja listo para dibujar encima. */
    open(w: number, h: number) {
        const gl = this.gl; w = Math.max(2, w | 0); h = Math.max(2, h | 0);
        if (w !== this.w || h !== this.h) {
            this.free(); this.w = w; this.h = h; this.t = gl.createTexture()!; this.f = gl.createFramebuffer()!;
            gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, this.t); gl.texStorage2D(gl.TEXTURE_2D, 1 + Math.floor(Math.log2(Math.max(w, h))), gl.RGBA8, w, h);
            for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.t, 0);
            if (this.deep) { this.z = gl.createRenderbuffer()!; gl.bindRenderbuffer(gl.RENDERBUFFER, this.z); gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, this.z); }
            gl.activeTexture(gl.TEXTURE0);
        }
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.f); gl.viewport(0, 0, w, h);
    }
    /** Lo deja listo para leer, con sus versiones más chicas: de ahí sale lo borroso. */
    done(unit: number) { const gl = this.gl; if (this.deep) gl.invalidateFramebuffer(gl.FRAMEBUFFER, [gl.DEPTH_ATTACHMENT]); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, this.t); gl.generateMipmap(gl.TEXTURE_2D); gl.activeTexture(gl.TEXTURE0); }
    free() { const gl = this.gl; if (this.t) gl.deleteTexture(this.t); if (this.f) gl.deleteFramebuffer(this.f); if (this.z) gl.deleteRenderbuffer(this.z); this.t = this.f = this.z = null; this.w = this.h = 0; }
}
