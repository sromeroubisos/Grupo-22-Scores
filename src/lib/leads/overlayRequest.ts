import { z } from 'zod';

/** El pedido de acceso a overlays: el mismo contrato para el formulario y el servidor. */

export const OVERLAY_PROGRAMS = ['obs', 'vmix', 'otro', 'no-se'] as const;

export const PROGRAM_LABELS: Record<(typeof OVERLAY_PROGRAMS)[number], string> = {
  obs: 'OBS',
  vmix: 'vMix',
  otro: 'Otro programa',
  'no-se': 'Todavía no sé',
};

export const overlayRequestSchema = z.object({
  nombre: z.string().trim().min(2).max(120),
  /** En minúsculas: con este mail se busca la cuenta para darle el acceso. */
  email: z.string().trim().toLowerCase().max(160).regex(/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/),
  canal: z.string().trim().min(2).max(160),
  programa: z.enum(OVERLAY_PROGRAMS),
  mensaje: z.string().trim().max(1000).default(''),
});

export type OverlayRequest = z.output<typeof overlayRequestSchema>;

const MESSAGES: Record<string, string> = {
  nombre: 'Escribí tu nombre.',
  email: 'Revisá el mail: falta algo o tiene un error.',
  canal: 'Contanos qué club, torneo o canal transmitís.',
  programa: 'Elegí con qué programa transmitís.',
  mensaje: 'El mensaje es demasiado largo.',
};

export function overlayRequestErrors(error: z.ZodError): Record<string, string> {
  const result: Record<string, string> = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? '');
    if (field && !result[field]) result[field] = MESSAGES[field] ?? 'Revisá este dato.';
  }
  return result;
}
