/**
 * Texto de un PDF de la federación, como líneas en orden de lectura.
 *
 * Los PDFs del fixture salen de un Excel: cada celda es un item de texto con
 * su posición. El orden interno del archivo NO es el orden visual (las canchas
 * pueden venir todas al final), así que acá se reordena por página → fila (y,
 * de arriba hacia abajo) → columna (x). Los items de una misma fila se unen
 * con " | " para que el parser pueda distinguir columnas de una celda con
 * espacios.
 *
 * Es el único módulo del conector que toca pdfjs; el parser de fixtures es
 * puro y se prueba con el texto ya extraído (__fixtures__/*.txt).
 *
 * ── Por qué pdfjs se carga ADENTRO de la función y con un shim ─────────────
 * `pdfjs-dist/legacy/build/pdf.mjs` evalúa `new DOMMatrix()` a nivel de
 * módulo. En Node no existe `DOMMatrix`: pdfjs lo polyfillea desde
 * `@napi-rs/canvas` con un `require` dinámico que el trazado de archivos de
 * Vercel no sigue, así que en la función desplegada el paquete no está, el
 * polyfill falla con un warning y el `new DOMMatrix()` revienta con
 * `ReferenceError: DOMMatrix is not defined` — al IMPORTAR el route, antes
 * de `autorizado()`. Así estuvieron muertos fedhockeycba-sync y ahl-sync
 * (500 en producción, 401 en local, donde node_modules está completo).
 *
 * Para extraer texto no hace falta ninguna matriz de verdad: el shim de abajo
 * sólo evita el ReferenceError. Y el import va adentro de `lineasDelPdf`
 * para que, si pdfjs vuelve a fallar al cargar, falle ESE PDF y no la ruta
 * entera — el route sigue con las crónicas y los resultados de estoeshockey.
 */

/** Dos items con menos de esta diferencia de `y` son la misma fila visual. */
const TOLERANCIA_FILA = 3;
/** Hueco horizontal (en unidades de página) a partir del cual empieza otra celda.
 * Los PDFs que salen de Word parten una palabra en varios items pegados
 * ("PROV|INCIAL A", "15|/|08"): con menos hueco que esto se pegan sin separador. */
const HUECO_DE_CELDA = 4;

export const SEPARADOR_DE_CELDA = ' | ';

/**
 * Lo mínimo de `DOMMatrix` que pdfjs toca sin renderizar: el constructor a
 * nivel de módulo y las operaciones afines 2D, por si alguna ruta de texto
 * las pide. Sólo se instala si el runtime no la trae.
 */
class DOMMatrixShim {
  a = 1; b = 0; c = 0; d = 1; e = 0; f = 0;
  constructor(init?: number[] | DOMMatrixShim) {
    if (Array.isArray(init) && init.length >= 6) {
      [this.a, this.b, this.c, this.d, this.e, this.f] = init;
    } else if (init && !Array.isArray(init)) {
      Object.assign(this, { a: init.a, b: init.b, c: init.c, d: init.d, e: init.e, f: init.f });
    }
  }
  get is2D() { return true; }
  get isIdentity() { return this.a === 1 && this.b === 0 && this.c === 0 && this.d === 1 && this.e === 0 && this.f === 0; }
  multiplySelf(m: DOMMatrixShim) {
    const { a, b, c, d, e, f } = this;
    this.a = a * m.a + c * m.b; this.b = b * m.a + d * m.b;
    this.c = a * m.c + c * m.d; this.d = b * m.c + d * m.d;
    this.e = a * m.e + c * m.f + e; this.f = b * m.e + d * m.f + f;
    return this;
  }
  preMultiplySelf(m: DOMMatrixShim) {
    const r = new DOMMatrixShim(m).multiplySelf(this);
    Object.assign(this, { a: r.a, b: r.b, c: r.c, d: r.d, e: r.e, f: r.f });
    return this;
  }
  multiply(m: DOMMatrixShim) { return new DOMMatrixShim(this).multiplySelf(m); }
  translateSelf(x = 0, y = 0) { return this.multiplySelf(new DOMMatrixShim([1, 0, 0, 1, x, y])); }
  translate(x = 0, y = 0) { return new DOMMatrixShim(this).translateSelf(x, y); }
  scaleSelf(sx = 1, sy = sx) { return this.multiplySelf(new DOMMatrixShim([sx, 0, 0, sy, 0, 0])); }
  scale(sx = 1, sy = sx) { return new DOMMatrixShim(this).scaleSelf(sx, sy); }
  invertSelf() {
    const { a, b, c, d, e, f } = this;
    const det = a * d - b * c;
    if (!det) { this.a = this.b = this.c = this.d = this.e = this.f = NaN; return this; }
    this.a = d / det; this.b = -b / det; this.c = -c / det; this.d = a / det;
    this.e = (c * f - d * e) / det; this.f = (b * e - a * f) / det;
    return this;
  }
  inverse() { return new DOMMatrixShim(this).invertSelf(); }
  transformPoint(p: { x?: number; y?: number } = {}) {
    const x = p.x ?? 0, y = p.y ?? 0;
    return { x: this.a * x + this.c * y + this.e, y: this.b * x + this.d * y + this.f, z: 0, w: 1 };
  }
  toFloat32Array() { return new Float32Array([this.a, this.b, this.c, this.d, this.e, this.f]); }
  toFloat64Array() { return new Float64Array([this.a, this.b, this.c, this.d, this.e, this.f]); }
}

function asegurarGlobalesDePdfjs() {
  const g = globalThis as unknown as Record<string, unknown>;
  if (typeof g.DOMMatrix === 'undefined') g.DOMMatrix = DOMMatrixShim;
}

type Pdfjs = typeof import('pdfjs-dist/legacy/build/pdf.mjs');
let pdfjsPromise: Promise<Pdfjs> | null = null;

function cargarPdfjs(): Promise<Pdfjs> {
  asegurarGlobalesDePdfjs();
  pdfjsPromise ??= import('pdfjs-dist/legacy/build/pdf.mjs');
  return pdfjsPromise;
}

export async function lineasDelPdf(data: Uint8Array): Promise<string[]> {
  const { getDocument } = await cargarPdfjs();
  const doc = await getDocument({ data, verbosity: 0, isEvalSupported: false }).promise;
  const lineas: string[] = [];
  try {
    for (let p = 1; p <= doc.numPages; p++) {
      const page = await doc.getPage(p);
      const contenido = await page.getTextContent();
      const items = contenido.items
        .map((it) => {
          const t = it as { str?: string; transform?: number[]; width?: number };
          return {
            texto: String(t.str ?? '').trim(),
            x: t.transform?.[4] ?? 0,
            y: t.transform?.[5] ?? 0,
            ancho: t.width ?? 0,
          };
        })
        .filter((it) => it.texto !== '');

      // Filas por cercanía en y (el y de PDF crece hacia ARRIBA: se lee de mayor a menor).
      items.sort((a, b) => (b.y - a.y) || (a.x - b.x));
      let fila: typeof items = [];
      const cerrarFila = () => {
        if (!fila.length) return;
        fila.sort((a, b) => a.x - b.x);
        // Fragmentos contiguos = la misma celda; un hueco real = columna nueva.
        let texto = fila[0].texto;
        let fin = fila[0].x + fila[0].ancho;
        for (const it of fila.slice(1)) {
          const hueco = it.x - fin;
          texto += hueco > HUECO_DE_CELDA ? `${SEPARADOR_DE_CELDA}${it.texto}` : (hueco > 0.7 ? ` ${it.texto}` : it.texto);
          fin = Math.max(fin, it.x + it.ancho);
        }
        lineas.push(texto);
        fila = [];
      };
      for (const it of items) {
        if (fila.length && Math.abs(fila[0].y - it.y) > TOLERANCIA_FILA) cerrarFila();
        fila.push(it);
      }
      cerrarFila();
    }
  } finally {
    await doc.destroy();
  }
  return lineas;
}
