// La fuente propia de los overlays: POST multipart { file } (woff2, woff, ttf, otf).
//
// Solo para quien tiene acceso a overlays y el plan Premium. Se guarda tal
// cual (una fuente no se re-codifica), pero antes se mira que de verdad SEA una
// fuente por sus primeros bytes. Devuelve la URL pública; el generador la pone
// en el overlay como `fuente=url:<url>` y al aire la carga con @font-face.

import { createHash } from 'node:crypto';
import { NextRequest, NextResponse } from 'next/server';
import { getOverlayAccess } from '@/lib/auth/overlayAccess';
import { planRules } from '@/lib/overlay/overlayPlan';
import { FONT_CONTENT_TYPE, MAX_FONT_BYTES, fontDisplayName, sniffFontFormat } from '@/lib/overlay/fontFile';
import { getOverlayPlan } from '@/lib/server/overlayPlanStore';
import { createAdminClient } from '@/lib/supabase/admin';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

/** Bucket público solo para fuentes (el de sponsors acepta solo imágenes). */
const FONTS_BUCKET = 'overlay-fonts';

function fail(message: string, status: number) {
  return NextResponse.json({ error: message }, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: NextRequest) {
  const access = await getOverlayAccess();
  if (access.status === 'signed-out') return fail('Iniciá sesión para subir tu fuente.', 401);
  if (access.status === 'denied') return fail('Tu cuenta no tiene acceso a overlays.', 403);

  const plan = await getOverlayPlan(access.userId, access.role).catch(() => null);
  if (!plan) return fail('No se pudo leer tu plan. Probá de nuevo.', 502);
  if (!planRules(plan).fontUpload) return fail('Subir tu propia fuente es del plan Premium.', 403);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return fail('El pedido no trae un archivo.', 400);
  }
  const file = form.get('file');
  if (!(file instanceof File)) return fail('Elegí un archivo de fuente.', 400);
  if (file.size === 0) return fail('El archivo llegó vacío.', 400);
  if (file.size > MAX_FONT_BYTES) return fail('La fuente pesa demasiado (más de 4 MB). Probá con la versión .woff2.', 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const format = sniffFontFormat(bytes);
  if (!format) return fail('Ese archivo no es una fuente. Subí un .woff2, .woff, .ttf u .otf.', 415);

  try {
    const admin = createAdminClient();
    // El nombre sale del contenido: subir dos veces la misma fuente reescribe el mismo archivo.
    const digest = createHash('sha256').update(bytes).digest('hex').slice(0, 20);
    const path = `${access.userId}/${digest}.${format}`;
    const { error } = await admin.storage
      .from(FONTS_BUCKET)
      .upload(path, bytes, { contentType: FONT_CONTENT_TYPE[format], upsert: true, cacheControl: '31536000' });
    if (error) {
      console.error('[api/overlay/fuente] upload failed:', error);
      const missing = /bucket not found/i.test(error.message);
      return fail(missing ? 'Subir fuentes todavía no está habilitado en la base.' : 'Storage rechazó la fuente. Probá de nuevo en un rato.', missing ? 503 : 502);
    }
    const { data } = admin.storage.from(FONTS_BUCKET).getPublicUrl(path);
    if (!data?.publicUrl) return fail('La fuente se subió pero no se pudo resolver su URL.', 502);
    return NextResponse.json(
      { url: data.publicUrl, format, name: fontDisplayName(file.name), bytes: bytes.byteLength },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (cause) {
    console.error('[api/overlay/fuente]', cause);
    return fail('No se pudo subir la fuente.', 500);
  }
}
