// Recuperación de contraseña: a dónde vuelve el enlace del mail y cómo se lee.

export const UPDATE_PASSWORD_PATH = '/auth/update-password';

/**
 * El `redirectTo` del mail de recuperación.
 *
 * Va sin `www` a propósito. Supabase compara contra la lista de Redirect URLs y,
 * si no la encuentra, no avisa: descarta la nuestra y manda a la persona a la
 * home. El sitio se sirve en `www.g22scores.com` pero el autorizado es el
 * dominio pelado, que redirige a `www` conservando la query.
 */
export function passwordRecoveryRedirect(origin: string): string {
    const canonical = origin.replace('://www.', '://');
    return `${canonical}/auth/callback?next=${encodeURIComponent(UPDATE_PASSWORD_PATH)}`;
}

/**
 * El token de un enlace `/auth/update-password#token_hash=...&type=recovery`.
 *
 * Viaja en el fragmento y no en la query porque el fragmento no sale del
 * navegador: no queda en los logs del servidor ni en el Referer. A diferencia
 * del `code` de PKCE, sirve aunque el mail se abra en otro dispositivo.
 */
export function readRecoveryToken(hash: string): string | null {
    const params = new URLSearchParams(hash.replace(/^#/, ''));
    if (params.get('type') !== 'recovery') return null;
    return params.get('token_hash')?.trim() || null;
}
