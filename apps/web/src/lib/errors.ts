/**
 * Messages d'erreur partagés (PS91-43). Quand l'API est arrêtée, la réécriture Next
 * `/api/v1/*` répond 500 sans corps JSON : on l'explique au lieu d'un « impossible » vague.
 */
export const SERVICE_UNAVAILABLE =
  "Service momentanément indisponible. Vos saisies sont conservées : réessayez dans quelques instants.";

export const NETWORK_ERROR = "Serveur injoignable. Vérifiez votre connexion et réessayez.";

/** Message à afficher pour une réponse en erreur de l'API. */
export function apiErrorMessage(
  res: Response,
  body: { message?: string },
  fallback: string,
): string {
  if (res.status >= 500) return SERVICE_UNAVAILABLE;
  return body.message ?? fallback;
}
