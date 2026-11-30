// G22 – Sync BD UAR: cada N horas (o con el botón) pide a G22 Scores qué planillas faltan, las lee en bd.uar.com.ar con
// la sesión que el usuario ya tiene abierta en este Chrome y las manda a G22. No guarda ni manda credenciales de BD UAR.
import { esLogin, leerPlanilla } from './bduar.js';

const DEFAULTS = { base: 'https://www.g22scores.com', intervaloHoras: 6, porVuelta: 100 };
const PAUSA_MS = 400; // entre planillas, para no martillar el servidor de la UAR
const TANDA = 20; // planillas por POST a G22
const ALARMA = 'g22-sync-bd-uar';

async function config() {
  const c = await chrome.storage.local.get(['apiKey', 'base', 'intervaloHoras', 'porVuelta']);
  return { ...DEFAULTS, ...Object.fromEntries(Object.entries(c).filter(([, v]) => v !== undefined && v !== '')) };
}

async function programar() {
  const { intervaloHoras } = await config();
  await chrome.alarms.clear(ALARMA);
  if (Number(intervaloHoras) > 0) chrome.alarms.create(ALARMA, { periodInMinutes: Number(intervaloHoras) * 60, delayInMinutes: 1 });
}

async function guardarEstado(ultimo) {
  await chrome.storage.local.set({ ultimo: { ...ultimo, fecha: new Date().toISOString() } });
  const n = ultimo.cargadas + ultimo.soloFormacion;
  chrome.action.setBadgeText({ text: ultimo.error ? '!' : n > 0 ? String(n).slice(0, 4) : '' });
  chrome.action.setBadgeBackgroundColor({ color: ultimo.error ? '#c0392b' : '#1e8449' });
}

const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

async function g22(base, apiKey, ruta, cuerpo) {
  const r = await fetch(`${base.replace(/\/$/, '')}${ruta}`, {
    method: cuerpo ? 'POST' : 'GET',
    headers: { Authorization: `Bearer ${apiKey}`, ...(cuerpo ? { 'Content-Type': 'application/json' } : {}) },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  const json = await r.json().catch(() => ({}));
  if (!r.ok || json.ok === false) throw new Error(json.error || `G22 respondió ${r.status}`);
  return json;
}

let corriendo = false;

async function sincronizar() {
  if (corriendo) return { mensaje: 'Ya hay una sincronización en curso.' };
  corriendo = true;
  const estado = { revisadas: 0, cargadas: 0, soloFormacion: 0, sinCambios: 0, errores: 0, mensaje: '', error: false };
  try {
    const { apiKey, base, porVuelta } = await config();
    if (!apiKey) throw new Error('Falta la API key de G22 (se crea en Super Admin > Configuración, con el permiso "Sincronizar planillas de BD UAR").');
    const { pendientes } = await g22(base, apiKey, `/api/bd-uar/pendientes?limite=${Number(porVuelta) || 100}`);
    if (!pendientes.length) {
      estado.mensaje = 'No hay planillas pendientes.';
      return estado;
    }
    let tanda = [];
    const enviar = async () => {
      if (!tanda.length) return;
      const { resultados } = await g22(base, apiKey, '/api/bd-uar/planillas', { planillas: tanda });
      for (const r of resultados) {
        if (r.estado === 'cargada') estado.cargadas++;
        else if (r.estado === 'solo_formacion') estado.soloFormacion++;
        else if (r.estado === 'error') estado.errores++;
        else estado.sinCambios++;
      }
      tanda = [];
    };
    for (const { n } of pendientes) {
      const r = await fetch(`https://bd.uar.com.ar/Matches/view/${n}`, { credentials: 'include' });
      const html = await r.text();
      if (esLogin(r.url, html)) throw new Error('La sesión de BD UAR no está abierta: entrá a bd.uar.com.ar en este Chrome y volvé a sincronizar.');
      if (!r.ok) { estado.errores++; continue; }
      estado.revisadas++;
      const tabs = leerPlanilla(html);
      if (tabs.length) tanda.push({ n, tabs });
      if (tanda.length >= TANDA) await enviar();
      await esperar(PAUSA_MS);
    }
    await enviar();
    estado.mensaje = `Listo: ${estado.cargadas} con eventos, ${estado.soloFormacion} solo formación, ${estado.sinCambios} sin cambios, ${estado.errores} con error.`;
    return estado;
  } catch (e) {
    estado.error = true;
    estado.mensaje = e instanceof Error ? e.message : String(e);
    return estado;
  } finally {
    corriendo = false;
    await guardarEstado(estado);
  }
}

chrome.runtime.onInstalled.addListener(programar);
chrome.runtime.onStartup.addListener(programar);
chrome.alarms.onAlarm.addListener((a) => { if (a.name === ALARMA) sincronizar(); });
chrome.runtime.onMessage.addListener((msg, _sender, responder) => {
  if (msg?.tipo === 'sincronizar') { sincronizar().then(responder); return true; }
  if (msg?.tipo === 'reprogramar') { programar().then(() => responder({ ok: true })); return true; }
  return false;
});
