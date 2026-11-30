import { NextRequest, NextResponse } from 'next/server';
import { verifyApiKeyRequest } from '@/lib/server/apiKeys';
import { listarPendientes } from '@/lib/server/bdUarSync';

/**
 * GET /api/bd-uar/pendientes?limite=100
 *
 * Para la extensión de Chrome "G22 – Sync BD UAR": qué planillas de BD UAR faltan cargar (partidos jugados, con su
 * número de planilla, sin eventos ni formación). Pide una API key con el permiso `planillas:sync`.
 */

export const dynamic = 'force-dynamic';

const MOTIVO: Record<string, [number, string]> = {
  missing_credentials: [401, 'Falta la API key (header Authorization: Bearer ...).'],
  unauthorized: [401, 'La API key no es válida.'],
  revoked: [401, 'La API key fue revocada. Creá otra en Super Admin > Configuración.'],
  forbidden_scope: [403, 'La API key no tiene el permiso "Sincronizar planillas de BD UAR".'],
};

export async function GET(request: NextRequest) {
  const auth = await verifyApiKeyRequest(request.headers, 'planillas:sync');
  if (!auth.ok) {
    const [status, mensaje] = MOTIVO[auth.reason] ?? [401, 'No autorizado.'];
    return NextResponse.json({ ok: false, error: mensaje, code: auth.reason }, { status });
  }
  try {
    const limite = Number(request.nextUrl.searchParams.get('limite') ?? 100);
    const pendientes = await listarPendientes(limite);
    return NextResponse.json({ ok: true, pendientes });
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : 'Error leyendo pendientes.' }, { status: 500 });
  }
}
