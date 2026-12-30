import type { Metadata } from 'next';
import LinkWatch from '../../_components/LinkWatch';
import { checkOverlayLink } from '../../_lib/linkGate';
import ManualOverlay from './ManualOverlay';
import TvShow from '../../_tv/TvShow';
import { TV_SCENES, readFamily } from '@/lib/overlay/tvShow';
import FontAssets from '../../_components/FontAssets';
import { applyPlan, overlayPageCss, parseOverlayConfig, type SearchParams } from '../../_lib/config';

/**
 * Overlay MANUAL para OBS / vMix: un marcador o un titular que el productor
 * maneja desde su panel (`/overlay/control/<id>`), sin cargar nada en G22.
 * Sale centrado (se escala y se ubica en el programa de transmisión); con
 * `estilo=tarjeta` o `estilo=barra` usa las otras piezas.
 */

export const metadata: Metadata = {
  title: 'Overlay G22',
  robots: { index: false, follow: false },
};

export default async function ManualOverlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const [{ id }, query] = await Promise.all([params, searchParams]);
  const asked = parseOverlayConfig(query, { style: 'marcador' });

  const gate = await checkOverlayLink(query, `/overlay/manual/${id}`);
  // Lo que pide la URL, recortado al plan del dueño del enlace.
  const config = applyPlan(asked, gate.status === 'ok' ? gate.plan : 'basico');
  // Un partido manual se ve como marcador, como formación o como estadísticas.
  const one = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value);
  const rawView = one(query.vista);
  const view = rawView === 'formacion' || rawView === 'estadisticas' ? rawView : 'marcador';
  const rawSide = one(query.lado);
  const side = rawSide === 'local' || rawSide === 'visita' ? rawSide : 'ambos';
  const rawDrawing = one(query.dibujo);
  const drawing = rawDrawing === 'cancha' || rawDrawing === 'lista' ? rawDrawing : 'auto';

  // La transmisión completa: todas las gráficas en esta misma URL. Con el plan básico queda el marcador.
  const tv = rawView === 'tv' && config.plan !== 'basico';
  const demoScene = config.demo ? TV_SCENES.find((scene) => scene.id === one(query.escena))?.id ?? null : null;

  return (
    <>
      <style>{overlayPageCss(config.background, config.fonts)}</style>
      <FontAssets fonts={config.fonts} />
      <LinkWatch gate={gate} brand={config.brand}>
        {tv
          ? <TvShow id={decodeURIComponent(id)} config={config} family={readFamily(one(query.familia))} manual demoSceneId={demoScene} />
          : <ManualOverlay id={decodeURIComponent(id)} config={config} view={view} side={side} drawing={drawing} />}
      </LinkWatch>
    </>
  );
}
