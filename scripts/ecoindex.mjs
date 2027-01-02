/**
 * Mesure EcoIndex (GreenIT / CNUMR) des écrans principaux, à chaque version (CI).
 *
 * Pour chaque page, après chargement complet : nombre d'éléments du DOM (hors enfants des SVG),
 * nombre de requêtes et poids transféré (Ko), puis score 0-100, note A à G, gaz à effet de
 * serre (gCO2e) et eau (cl) par vue, calculés par le paquet officiel `ecoindex`.
 *
 * Usage : node scripts/ecoindex.mjs [urlDeBase] > docs/qualite/ecoindex.md
 * Prérequis : site et API démarrés, jeu de démonstration chargé (npm run db:seed).
 * CHROMIUM_PATH permet d'utiliser un Chromium déjà installé.
 */
import { chromium } from "playwright";
import { createRequire } from "node:module";

// Version CommonJS du paquet : son entrée ESM utilise « import … assert », refusé par Node 22.
const {
  computeEcoIndex,
  computeGreenhouseGasesEmissionfromEcoIndex,
  computeWaterConsumptionfromEcoIndex,
  getEcoIndexGrade,
} = createRequire(import.meta.url)("ecoindex");

const BASE = process.argv[2] ?? "http://localhost:3000";
const PASSWORD = "Panier91!demo";
const PAGES = [
  { role: null, path: "/connexion", label: "Connexion" },
  { role: null, path: "/inscription", label: "Demande d'inscription" },
  { role: "commerce", path: "/commerce", label: "Accueil commerce" },
  { role: "commerce", path: "/commerce/attestations", label: "Attestations (commerce)" },
  { role: "association", path: "/association", label: "Lots disponibles" },
  { role: "association", path: "/association/reservations", label: "Réservations" },
  { role: "coordination", path: "/coordination/lots", label: "Suivi des lots" },
  {
    role: "coordination",
    path: "/coordination/attestations",
    label: "Attestations (coordination)",
  },
];

const browser = await chromium.launch(
  process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {},
);
// Écran de référence de la méthode EcoIndex : 1920 x 1080.
const contexts = new Map();
async function contextFor(role) {
  if (contexts.has(role)) return contexts.get(role);
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 } });
  if (role) {
    const page = await ctx.newPage();
    await page.goto(`${BASE}/connexion`);
    await page.fill("#email", `${role}@demo.panier91.test`);
    await page.fill("#password", PASSWORD);
    await Promise.all([page.waitForURL(new RegExp(`/${role}`)), page.click("button[type=submit]")]);
    await page.close();
  }
  contexts.set(role, ctx);
  return ctx;
}

const rows = [];
for (const p of PAGES) {
  const ctx = await contextFor(p.role);
  const page = await ctx.newPage();
  // Cache vide à chaque mesure, comme la méthode (première visite).
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  let requests = 0;
  let bytes = 0;
  cdp.on("Network.requestWillBeSent", () => (requests += 1));
  cdp.on("Network.loadingFinished", (e) => (bytes += e.encodedDataLength));
  await page.goto(`${BASE}${p.path}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(1000);
  const dom = await page.evaluate(() => {
    const all = document.getElementsByTagName("*").length;
    const svgChildren = [...document.querySelectorAll("svg")].reduce(
      (n, svg) => n + svg.getElementsByTagName("*").length,
      0,
    );
    return all - svgChildren;
  });
  const size = bytes / 1024;
  const score = computeEcoIndex(dom, requests, size);
  rows.push({
    ...p,
    dom,
    requests,
    size,
    score,
    grade: getEcoIndexGrade(score),
    ghg: computeGreenhouseGasesEmissionfromEcoIndex(score),
    water: computeWaterConsumptionfromEcoIndex(score),
  });
  await page.close();
}
await browser.close();

const fr = (v, d = 0) =>
  Number(v).toLocaleString("fr-FR", { maximumFractionDigits: d, minimumFractionDigits: d });
const mean = (k) => rows.reduce((s, r) => s + Number(r[k]), 0) / rows.length;
const avg = mean("score");
console.log(`# Mesure EcoIndex

Mesure du ${new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" }).format(new Date())}, générée par \`scripts/ecoindex.mjs\` (méthode [EcoIndex](https://www.ecoindex.fr/comment-ca-marche/), paquet \`ecoindex\`), écran 1920 × 1080, cache vide, jeu de démonstration.

**Moyenne : ${fr(avg)} / 100, note ${getEcoIndexGrade(avg)}** · ${fr(mean("ghg"), 2)} gCO2e et ${fr(mean("water"), 2)} cl d'eau par vue en moyenne.

| Écran | Adresse | Éléments DOM | Requêtes | Poids (Ko) | EcoIndex | Note | gCO2e | Eau (cl) |
| --- | --- | ---: | ---: | ---: | ---: | :---: | ---: | ---: |
${rows
  .map(
    (r) =>
      `| ${r.label} | \`${r.path}\` | ${r.dom} | ${r.requests} | ${fr(r.size)} | ${fr(r.score)} | ${r.grade} | ${fr(r.ghg, 2)} | ${fr(r.water, 2)} |`,
  )
  .join("\n")}

Lecture : un EcoIndex élevé (A, B) signifie une page légère, peu complexe et peu bavarde. Barème : A au-dessus de 80, B au-dessus de 70, C au-dessus de 55, puis D à G.`);
