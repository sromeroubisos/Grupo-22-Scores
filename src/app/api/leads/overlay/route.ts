import { NextResponse, type NextRequest } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { consumeRateLimit } from '@/lib/rateLimit';
import { isMissingColumnError } from '@/lib/utils/supabaseSchema';
import { notifyOverlayRequest } from '@/lib/leads/notifier';
import { overlayRequestErrors, overlayRequestSchema, PROGRAM_LABELS } from '@/lib/leads/overlayRequest';

/**
 * Pedido de acceso a overlays, desde la landing de /overlay. Se guarda en
 * `club_leads` (embudo 'overlays') y avisa por mail. Solo dice que entró si
 * quedó en alguno de los dos lados: si no, el formulario ofrece escribir a mano.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') return NextResponse.json({ error: 'Revisá los datos.' }, { status: 400 });
  // Campo trampa: una persona no lo ve. Se contesta que sí para que el bot no insista.
  if (body.sitioWeb) return NextResponse.json({ ok: true });

  const ip = request.headers.get('x-forwarded-for')?.split(',')[0].trim() || request.headers.get('x-real-ip') || 'unknown';
  const limit = await consumeRateLimit(`overlay-request:${ip}`, 5, 600);
  if (!limit.allowed) {
    return NextResponse.json({ error: 'Mandaste varios pedidos seguidos. Esperá unos minutos.' }, { status: 429 });
  }

  const parsed = overlayRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Revisá los datos marcados.', fields: overlayRequestErrors(parsed.error) }, { status: 400 });
  }
  const pedido = parsed.data;

  let saved = false;
  try {
    const admin = createAdminClient();
    const row = {
      nombre: pedido.nombre,
      organizacion: pedido.canal,
      rol: 'otro',
      telefono: '',
      email: pedido.email,
      equipos: '',
      mensaje: [`Transmite con: ${PROGRAM_LABELS[pedido.programa]}`, pedido.mensaje].filter(Boolean).join('\n'),
      origen: 'overlays',
      user_agent: request.headers.get('user-agent')?.slice(0, 400) ?? null,
    };
    let { error } = await admin.from('club_leads').insert({ ...row, embudo: 'overlays' });
    if (error && isMissingColumnError(error, 'embudo')) ({ error } = await admin.from('club_leads').insert(row));
    if (error) console.error('[overlays] no se pudo guardar el pedido', error);
    else saved = true;
  } catch (error) {
    console.error('[overlays] no se pudo guardar el pedido', error);
  }

  const notified = await notifyOverlayRequest(pedido, saved);
  if (!saved && !notified) {
    return NextResponse.json({ error: 'No pudimos recibir el pedido. Probá de nuevo o escribinos por mail.' }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}
