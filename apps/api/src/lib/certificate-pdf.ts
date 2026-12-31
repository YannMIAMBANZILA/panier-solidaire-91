import { fileURLToPath } from "node:url";
import PDFDocument from "pdfkit";

/**
 * PDF d'une attestation de dons (US-COORD-02 / US-COM-03).
 *
 * Mentions reprises du modèle Cerfa n° 16216*01, « reçu des dons des entreprises »
 * (article 238 bis du CGI) : identité du bénéficiaire et du mécène, date ou période des dons,
 * description détaillée des biens (nature, quantités) et leur valorisation. Le Cerfa n° 11580*05
 * cité dans le dossier vise les dons des particuliers. Le PDF est régénéré à chaque téléchargement
 * à partir de données figées à l'émission (bons rattachés, totaux enregistrés) : il ne change pas.
 */

export type CertificatePdfData = {
  number: string;
  issuedAt: Date;
  periodStart: Date;
  periodEnd: Date;
  valueEur: number;
  weightKg: number;
  issuedBy: string | null;
  donor: { name: string; siret: string | null; address: string; postalCode: string; city: string };
  lines: {
    collectedAt: Date;
    title: string;
    category: string;
    associationName: string;
    weightKg: number;
    valueEur: number;
  }[];
};

const CATEGORY: Record<string, string> = { DRY: "Sec", FRESH: "Frais", FROZEN: "Surgelé" };

/** Les polices standard du PDF (WinAnsi) n'ont pas l'espace fine insécable de fr-FR. */
const clean = (s: string) => s.replace(/[\u202f\u00a0]/g, " ");
const eur = (v: number) => clean(v.toLocaleString("fr-FR", { style: "currency", currency: "EUR" }));
const kg = (v: number) => clean(`${v.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} kg`);
const day = (d: Date, tz = "Europe/Paris") =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: tz, dateStyle: "long" }).format(d);
const shortDay = (d: Date) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short" }).format(d);
/** Les bornes de période sont des dates (colonnes DATE) : à lire en UTC. */
const dateOnly = (d: Date) => day(d, "UTC");

/** Document fiscal imprimable : noir et gris seulement, logo noir (docs/design/logos/logo5-noir.svg). */
const TITLE = "#000000";
const MUTED = "#444444";
const LOGO = fileURLToPath(new URL("../../assets/logo-noir.png", import.meta.url));
const LOGO_SIZE = 64;

export function renderCertificatePdf(data: CertificatePdfData): Promise<Buffer> {
  const doc = new PDFDocument({
    size: "A4",
    margin: 50,
    info: {
      Title: `Attestation de dons ${data.number}`,
      Author: "Le Panier Solidaire 91",
      Subject: `Dons en nature de ${data.donor.name}`,
    },
  });
  const chunks: Buffer[] = [];
  doc.on("data", (c: Buffer) => chunks.push(c));
  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });

  const width = doc.page.width - 100;

  // En-tête : logo centré, nom et devise de l'organisme bénéficiaire
  doc.image(LOGO, (doc.page.width - LOGO_SIZE) / 2, doc.y, { width: LOGO_SIZE });
  doc.y += LOGO_SIZE + 6;
  doc
    .fillColor(TITLE)
    .font("Helvetica-Bold")
    .fontSize(16)
    .text("Le Panier Solidaire 91", { align: "center" });
  doc
    .fillColor(MUTED)
    .font("Helvetica")
    .fontSize(9)
    .text("Ensemble contre le gaspillage alimentaire en Essonne", { align: "center" });
  doc.moveDown(1.2);
  doc
    .fillColor("black")
    .font("Helvetica-Bold")
    .fontSize(14)
    .text("Reçu au titre des dons à certains organismes d'intérêt général", { align: "center" });
  doc
    .font("Helvetica")
    .fontSize(9)
    .fillColor(MUTED)
    .text("Article 238 bis du code général des impôts · mentions du modèle Cerfa n° 16216*01", {
      align: "center",
    });
  doc.moveDown(0.8);
  doc
    .fillColor("black")
    .font("Helvetica-Bold")
    .fontSize(11)
    .text(`Reçu n° ${data.number}`, { align: "center" });
  doc.moveDown(1);

  const block = (title: string, rows: string[]) => {
    doc.fillColor(TITLE).font("Helvetica-Bold").fontSize(11).text(title);
    doc.fillColor("black").font("Helvetica").fontSize(10);
    for (const r of rows) doc.text(clean(r));
    doc.moveDown(0.8);
  };

  block("Organisme bénéficiaire", [
    "Le Panier Solidaire 91 (plateforme départementale de redistribution alimentaire)",
    "Objet : collecte et redistribution de denrées alimentaires au profit d'associations d'aide alimentaire",
    "Qualité : association loi 1901 d'intérêt général à caractère social",
  ]);
  block("Entreprise donatrice", [
    data.donor.name,
    data.donor.siret ? `SIRET : ${data.donor.siret}` : "SIRET : non renseigné",
    `${data.donor.address}, ${data.donor.postalCode} ${data.donor.city}`,
  ]);
  block("Dons", [
    `Période : du ${dateOnly(data.periodStart)} au ${dateOnly(data.periodEnd)}`,
    "Nature : dons en nature (denrées alimentaires), détaillés ci-dessous",
    "Valorisation : valeur marchande déclarée par le donateur et constatée lors du retrait",
  ]);

  // Tableau des lots
  const cols = [
    { label: "Date", w: 65 },
    { label: "Désignation", w: 160 },
    { label: "Catégorie", w: 55 },
    { label: "Association", w: 105 },
    { label: "Poids", w: 50, right: true },
    { label: "Valeur", w: width - 435, right: true },
  ];
  const row = (cells: string[], bold = false) => {
    if (doc.y > doc.page.height - 120) doc.addPage();
    const y = doc.y;
    let x = 50;
    doc
      .font(bold ? "Helvetica-Bold" : "Helvetica")
      .fontSize(9)
      .fillColor("black");
    let h = 0;
    cells.forEach((c, i) => {
      const col = cols[i];
      doc.text(clean(c), x, y, { width: col.w - 4, align: col.right ? "right" : "left" });
      h = Math.max(h, doc.y - y);
      x += col.w;
    });
    doc.y = y + h + 4;
    doc
      .moveTo(50, doc.y - 2)
      .lineTo(50 + width, doc.y - 2)
      .strokeColor("#dddddd")
      .stroke();
  };
  row(
    cols.map((c) => c.label),
    true,
  );
  for (const l of data.lines) {
    row([
      shortDay(l.collectedAt),
      l.title,
      CATEGORY[l.category] ?? l.category,
      l.associationName,
      kg(l.weightKg),
      eur(l.valueEur),
    ]);
  }
  doc.x = 50;
  doc.moveDown(0.6);
  doc
    .font("Helvetica-Bold")
    .fontSize(11)
    .fillColor("black")
    .text(
      `Total : ${data.lines.length} lot(s) · ${kg(data.weightKg)} · ${eur(data.valueEur)}`,
      50,
      doc.y,
      {
        width,
        align: "right",
      },
    );
  doc.moveDown(1.5);

  doc
    .font("Helvetica")
    .fontSize(10)
    .text(
      "Le bénéficiaire certifie sur l'honneur que les dons et versements qu'il reçoit ouvrent droit à la réduction d'impôt prévue à l'article 238 bis du CGI.",
      50,
      doc.y,
      { width },
    );
  doc.moveDown(1);
  doc.text(
    `Fait le ${day(data.issuedAt)}${data.issuedBy ? `, pour la coordination : ${data.issuedBy}` : ""}.`,
  );
  doc.moveDown(2);
  doc
    .fillColor(MUTED)
    .fontSize(8)
    .text(
      "Document généré par l'application Le Panier Solidaire 91, projet fictif réalisé dans le cadre d'un titre professionnel : sans valeur fiscale.",
      { width },
    );

  doc.end();
  return done;
}
