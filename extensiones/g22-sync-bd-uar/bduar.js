// Lectura de una planilla de BD UAR (bd.uar.com.ar/Matches/view/<nro>) a cuatro tablas de texto.
// Corre en el service worker (sin DOMParser): se recorta el HTML con expresiones regulares, igual que el crawler que se
// usó para cargar ~10.000 planillas a mano.
//
// PRIVACIDAD: de "Miembros del equipo" se manda SOLO dorsal y nombre. La columna "Doc." (DNI) y el resto de las columnas
// del plantel (certificado, apto, posiciones…) no salen nunca del navegador.

export const ROTULOS = ['Incidencias LOCAL', 'Incidencias VISITANTE', 'Miembros del equipo LOCAL', 'Miembros del equipo VISITANTE'];

const limpio = (s) =>
  s
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&aacute;/g, 'á').replace(/&eacute;/g, 'é').replace(/&iacute;/g, 'í').replace(/&oacute;/g, 'ó').replace(/&uacute;/g, 'ú').replace(/&ntilde;/g, 'ñ')
    .replace(/\s+/g, ' ')
    .trim();

/** Primera tabla después del rótulo → filas de celdas. */
function tablaDespuesDe(html, rotulo) {
  const i = html.indexOf(rotulo);
  if (i < 0) return null;
  const t = html.indexOf('<table', i);
  if (t < 0) return null;
  const e = html.indexOf('</table>', t);
  const s = html.slice(t, e < 0 ? undefined : e);
  return (s.match(/<tr[\s\S]*?<\/tr>/g) || []).map((tr) => (tr.match(/<t[dh][^>]*>[\s\S]*?<\/t[dh]>/g) || []).map(limpio));
}

/** ¿La respuesta es la pantalla de login? (la sesión de BD UAR venció). */
export function esLogin(url, html) {
  return /\/users\/login/i.test(url) || /name="data\[User\]\[password\]"|id="UserLoginForm"/i.test(html);
}

/** HTML de una planilla → [{lab, rows}] sin datos personales más allá del nombre y el dorsal. */
export function leerPlanilla(html) {
  const tabs = [];
  for (const lab of ROTULOS) {
    const filas = tablaDespuesDe(html, lab);
    if (!filas || !filas.length) continue;
    if (lab.startsWith('Miembros')) {
      // Cabecera: Pos · Dorsal · Doc. · Nombre · … → nos quedamos con Dorsal y Nombre por NOMBRE de columna.
      const cab = filas[0].map((c) => c.toLowerCase());
      const iDorsal = cab.findIndex((c) => c.startsWith('dorsal'));
      const iNombre = cab.findIndex((c) => c.startsWith('nombre'));
      if (iDorsal < 0 || iNombre < 0) continue; // cabecera desconocida: mejor no mandar nada que mandar de más
      const rows = filas.slice(1).filter((r) => r.length > Math.max(iDorsal, iNombre)).map((r) => [r[iDorsal], r[iNombre]]);
      tabs.push({ lab, rows });
    } else {
      const rows = filas.filter((r) => r[0] !== 'Tie.' && r.length > 3).map((r) => r.slice(0, 8));
      tabs.push({ lab, rows });
    }
  }
  return tabs;
}
