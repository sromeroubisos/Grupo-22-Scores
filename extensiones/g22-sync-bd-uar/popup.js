const $ = (id) => document.getElementById(id);

function pintar(ultimo) {
  if (!ultimo) return;
  const cuando = new Date(ultimo.fecha).toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
  $('estado').textContent = `${cuando} — ${ultimo.mensaje}`;
  $('estado').className = ultimo.error ? 'error' : '';
}

async function cargar() {
  const c = await chrome.storage.local.get(['apiKey', 'intervaloHoras', 'porVuelta', 'ultimo']);
  $('apiKey').value = c.apiKey ?? '';
  $('intervalo').value = String(c.intervaloHoras ?? 6);
  $('porVuelta').value = String(c.porVuelta ?? 100);
  pintar(c.ultimo);
}

$('guardar').addEventListener('click', async () => {
  await chrome.storage.local.set({
    apiKey: $('apiKey').value.trim(),
    intervaloHoras: Number($('intervalo').value),
    porVuelta: Math.max(10, Math.min(300, Number($('porVuelta').value) || 100)),
  });
  await chrome.runtime.sendMessage({ tipo: 'reprogramar' });
  $('estado').textContent = 'Guardado.';
  $('estado').className = '';
});

$('sync').addEventListener('click', async () => {
  $('sync').disabled = true;
  $('estado').textContent = 'Sincronizando… (se puede cerrar esta ventana, sigue sola)';
  $('estado').className = '';
  const estado = await chrome.runtime.sendMessage({ tipo: 'sincronizar' });
  $('sync').disabled = false;
  if (estado) pintar({ ...estado, fecha: new Date().toISOString() });
});

chrome.storage.onChanged.addListener((cambios) => { if (cambios.ultimo) pintar(cambios.ultimo.newValue); });
cargar();
