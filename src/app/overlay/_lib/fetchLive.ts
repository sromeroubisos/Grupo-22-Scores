/**
 * Una lectura para algo que está al aire: sin caché y con tope de espera. Sin
 * tope, un pedido colgado (el wifi de la cancha) dejaba el marcador congelado
 * hasta recargar la fuente. `AbortSignal.timeout` no existe en el navegador de
 * los OBS viejos.
 */
export async function fetchLive(url: string, signal?: AbortSignal | null, timeoutMs = 8_000, init?: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  if (signal?.aborted) stop();
  signal?.addEventListener('abort', stop);
  const timer = window.setTimeout(stop, timeoutMs);
  try {
    const response = await fetch(url, { cache: 'no-store', ...init, signal: controller.signal });
    // El cuerpo también adentro del tope: puede cortarse a mitad de camino.
    const body = await response.text();
    return new Response([204, 205, 304].includes(response.status) ? null : body, { status: response.status, headers: response.headers });
  } finally {
    window.clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}
