/**
 * Envoi d'e-mails transactionnels. En MVP, aucun service d'envoi n'est branché :
 * le message est journalisé (écart assumé, voir dossier 6.2). Le jour où un service
 * (Brevo, Mailjet, serveur SMTP) est choisi, seule cette fonction change.
 */
export type Mail = { to: string; subject: string; text: string };

export async function sendMail(mail: Mail): Promise<void> {
  if (process.env.NODE_ENV === "test") return;
  console.info(`[mail] À : ${mail.to} · ${mail.subject}\n${mail.text}`);
}
