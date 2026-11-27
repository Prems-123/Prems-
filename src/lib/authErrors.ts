/** Messages d'authentification Supabase traduits pour le joueur. */
export function authMessage(e: { message: string; code?: string; status?: number; name?: string }): string {
  if (e.code === 'over_email_send_rate_limit' || e.code === 'over_request_rate_limit' || e.status === 429)
    return 'Trop de demandes. Patiente un peu avant de réessayer.';
  if (e.code === 'same_password') return "Choisis un mot de passe différent de l'ancien.";
  if (e.code === 'weak_password') return 'Mot de passe trop faible. Choisis-en un plus long ou plus varié.';
  if (e.code === 'email_address_invalid' || e.code === 'validation_failed') return 'Cette adresse e-mail ne semble pas valide.';
  if (e.code === 'email_address_not_authorized') return "L'envoi d'e-mails n'est pas encore ouvert à cette adresse.";
  if (e.code === 'unexpected_failure') return "L'e-mail n'a pas pu partir. Réessaie plus tard.";
  if (e.name === 'AuthRetryableFetchError') return 'Connexion impossible. Vérifie ton réseau et réessaie.';
  return e.message;
}

export const LINK_EXPIRED = 'Ce lien a expiré, a déjà servi, ou a été ouvert dans un autre navigateur que celui de la demande. Demandes-en un nouveau.';
