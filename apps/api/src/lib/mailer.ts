import { createTransport, type Transporter } from "nodemailer";
import { fileURLToPath } from "node:url";
import { env } from "./env.js";
import { LOGO_CID } from "./mail-templates.js";

const LOGO = fileURLToPath(new URL("../../assets/logo-email.png", import.meta.url));

/**
 * Envoi d'e-mails transactionnels par SMTP (Nodemailer).
 * - En développement : Mailpit (docker compose), boîte de test visible sur http://localhost:8025.
 * - En production : le SMTP d'un service d'envoi (Brevo, Mailjet…), réglé par variables
 *   d'environnement, sans changer le code.
 * - Sans SMTP_HOST : le message est seulement journalisé. En test : rien n'est envoyé,
 *   les messages sont gardés dans `sentMails` pour les vérifier.
 */
export type Mail = { to: string; subject: string; text: string; html?: string };

export const sentMails: Mail[] = [];

let transporter: Transporter | null = null;

function smtp() {
  if (!env.SMTP_HOST) return null;
  transporter ??= createTransport({
    host: env.SMTP_HOST,
    port: env.SMTP_PORT,
    secure: env.SMTP_SECURE,
    auth: env.SMTP_USER ? { user: env.SMTP_USER, pass: env.SMTP_PASS } : undefined,
  });
  return transporter;
}

const logMail = (mail: Mail) =>
  console.info(`[mail] À : ${mail.to} · ${mail.subject}\n${mail.text}`);

/**
 * Un e-mail qui ne part pas ne bloque jamais l'action qui l'a déclenché (décision
 * d'inscription, demande de lien) : l'erreur est journalisée avec le message.
 */
export async function sendMail(mail: Mail): Promise<void> {
  if (env.NODE_ENV === "test") {
    sentMails.push(mail);
    return;
  }
  const transport = smtp();
  if (!transport) {
    logMail(mail);
    return;
  }
  try {
    const attachments = mail.html?.includes(`cid:${LOGO_CID}`)
      ? [{ filename: "logo.png", path: LOGO, cid: LOGO_CID }]
      : undefined;
    await transport.sendMail({ from: env.MAIL_FROM, ...mail, attachments });
  } catch (error) {
    console.error(`[mail] Envoi SMTP impossible (${env.SMTP_HOST}:${env.SMTP_PORT})`, error);
    if (env.NODE_ENV !== "production") logMail(mail);
  }
}
