import { env } from "./env.js";

/**
 * Modèles d'e-mails aux couleurs du design system (style D) : HTML en tableaux et styles en
 * ligne, seule mise en forme fiable dans les messageries (Outlook, Gmail). Chaque modèle
 * fournit aussi une version texte, lue par les clients sans HTML et les filtres anti-spam.
 */

const COLORS = {
  primary: "#0F5F5C",
  bg: "#F2F7F6",
  text: "#14302F",
  muted: "#4A5E5D",
  coral: "#B4370F",
};

/**
 * Logo joint à l'e-mail (pièce jointe « inline » référencée par cid:) : contrairement à une
 * image distante, il s'affiche sans que le client mail bloque les images externes, et sans
 * dépendre d'un serveur public. PNG car Gmail et Outlook n'affichent pas le SVG.
 */
export const LOGO_CID = "logo@panier-solidaire-91";

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Polices de l'application (Nunito pour le titre, Atkinson Hyperlegible Next pour le texte),
 * servies par le site (apps/web/public/fonts). Apple Mail, iOS et Thunderbird les affichent ;
 * Gmail et Outlook les ignorent et prennent Arial : le message reste lisible partout.
 */
function fontFaces() {
  const font = (file: string) => `${env.APP_URL}/fonts/${file}.woff2`;
  return `@font-face{font-family:"Nunito";font-weight:800;src:url(${font("nunito-latin-800-normal")}) format("woff2");}
@font-face{font-family:"Atkinson Hyperlegible Next";font-weight:400;src:url(${font("atkinson-hyperlegible-next-latin-400-normal")}) format("woff2");}
@font-face{font-family:"Atkinson Hyperlegible Next";font-weight:700;src:url(${font("atkinson-hyperlegible-next-latin-700-normal")}) format("woff2");}`;
}

const SANS = `'Atkinson Hyperlegible Next',Arial,Helvetica,sans-serif`;
const HEADING = `Nunito,'Atkinson Hyperlegible Next',Arial,Helvetica,sans-serif`;

/** Gabarit commun, comme l'écran de connexion : logo couleur et nom centrés, texte centré. */
function layout({ preheader, body }: { preheader: string; body: string }) {
  return `<!doctype html>
<html lang="fr">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Le Panier Solidaire 91</title>
<style>${fontFaces()}</style></head>
<body style="margin:0;padding:0;background:${COLORS.bg};font-family:${SANS};color:${COLORS.text};">
<span style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</span>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COLORS.bg};padding:24px 12px;">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;">
<tr><td align="center" style="padding:16px 28px 24px;text-align:center;">
<img src="cid:${LOGO_CID}" width="96" height="96" alt="" style="display:block;margin:0 auto 12px;border:0;">
<p style="margin:0;font-family:${HEADING};font-weight:800;font-size:28px;line-height:34px;color:${COLORS.text};">Le Panier<br>Solidaire&nbsp;<span style="display:inline-block;background:${COLORS.coral};color:#ffffff;border-radius:50%;width:36px;height:36px;line-height:36px;text-align:center;font-size:18px;vertical-align:middle;">91</span></p>
</td></tr>
<tr><td align="center" style="background:#ffffff;border-radius:24px;padding:32px 28px;font-size:16px;line-height:24px;text-align:center;">
${body}
</td></tr>
<tr><td align="center" style="padding:16px 28px;font-size:13px;line-height:20px;color:${COLORS.muted};text-align:center;">
Ensemble contre le gaspillage alimentaire en Essonne<br>Message automatique, merci de ne pas y répondre.
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function button(href: string, label: string) {
  return `<table role="presentation" align="center" cellpadding="0" cellspacing="0" style="margin:24px auto;"><tr>
<td style="background:${COLORS.primary};border-radius:999px;">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 28px;color:#ffffff;font-family:${SANS};font-weight:bold;text-decoration:none;font-size:16px;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

/** E-mail « mot de passe oublié » (US-AUTH-04). */
export function passwordResetMail({
  firstName,
  link,
  minutes,
}: {
  firstName: string;
  link: string;
  minutes: number;
}) {
  const subject = "Réinitialiser votre mot de passe · Le Panier Solidaire 91";
  const text = [
    `Bonjour ${firstName},`,
    "",
    "Vous avez demandé à réinitialiser le mot de passe de votre compte Le Panier Solidaire 91.",
    `Ouvrez ce lien pour en choisir un nouveau (valable ${minutes} minutes, une seule fois) :`,
    link,
    "",
    "Si vous n'êtes pas à l'origine de cette demande, ignorez ce message : votre mot de passe actuel reste valable.",
  ].join("\n");
  const html = layout({
    preheader: `Lien valable ${minutes} minutes pour choisir un nouveau mot de passe.`,
    body: `<h1 style="margin:0 0 16px;font-family:${HEADING};font-weight:800;font-size:22px;line-height:28px;">Réinitialiser votre mot de passe</h1>
<p style="margin:0 0 12px;">Bonjour ${escapeHtml(firstName)},</p>
<p style="margin:0;">Vous avez demandé à réinitialiser le mot de passe de votre&nbsp;compte.<br>Ce lien est valable <strong>${minutes}&nbsp;minutes</strong> et ne fonctionne qu'une&nbsp;fois.</p>
${button(link, "Choisir un nouveau mot de passe")}
<p style="margin:0 0 12px;font-size:14px;line-height:20px;color:${COLORS.muted};">Le bouton ne s'ouvre pas ? Copiez cette adresse dans votre navigateur :<br><a href="${escapeHtml(link)}" style="color:${COLORS.primary};word-break:break-all;">${escapeHtml(link)}</a></p>
<p style="margin:0;font-size:14px;line-height:20px;color:${COLORS.muted};">Vous n'êtes pas à l'origine de cette demande&nbsp;?<br>Ignorez ce message&nbsp;: votre&nbsp;mot&nbsp;de&nbsp;passe actuel reste&nbsp;valable.</p>`,
  });
  return { subject, text, html };
}
