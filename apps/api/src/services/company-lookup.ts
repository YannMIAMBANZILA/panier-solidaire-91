import { env } from "../lib/env.js";
import { HttpError } from "../lib/http-error.js";

/**
 * Pré-remplissage de l'inscription à partir du SIRET ou du numéro RNA, via l'API publique
 * Recherche d'entreprises de l'État (données INSEE Sirene et RNA, gratuite, sans clé).
 * - L'appel part du serveur : le navigateur ne parle qu'à notre API (CSP connect-src 'self').
 * - Seules des données publiques sur la structure sont échangées, jamais sur les personnes.
 * - Délai court et repli : si l'annuaire ne répond pas, l'utilisateur saisit à la main.
 * La coordination garde la décision finale (US-COORD-01) : ce n'est qu'une aide à la saisie.
 */

export type CompanyLookup = {
  name: string;
  address: string;
  postalCode: string;
  city: string;
  siret: string | null;
  rnaNumber: string | null;
  /** false : établissement fermé (état administratif « F » dans Sirene). */
  active: boolean;
  /** Dans le périmètre du Panier Solidaire 91 (code postal en 91). */
  inEssonne: boolean;
};

const TIMEOUT_MS = 4000;

/** Sous-ensemble utile d'un établissement dans la réponse de l'API. */
type Etablissement = {
  siret?: string | null;
  adresse?: string | null;
  code_postal?: string | null;
  libelle_commune?: string | null;
  etat_administratif?: string | null;
  liste_enseignes?: string[] | null;
};

type Result = {
  nom_complet?: string | null;
  nom_raison_sociale?: string | null;
  siege?: Etablissement | null;
  matching_etablissements?: Etablissement[] | null;
  complements?: { identifiant_association?: string | null } | null;
};

const UNAVAILABLE = new HttpError(
  503,
  "LOOKUP_UNAVAILABLE",
  "L'annuaire des entreprises ne répond pas pour le moment. Remplissez les champs à la main.",
);

/** « 12 RUE DE LA GARE 91000 EVRY-COURCOURONNES » → « 12 RUE DE LA GARE ». */
export function streetOf(etab: Etablissement): string {
  const full = (etab.adresse ?? "").trim();
  const cp = etab.code_postal ?? "";
  const at = cp ? full.lastIndexOf(cp) : -1;
  return (at > 0 ? full.slice(0, at) : full).trim();
}

/** Majuscules de l'annuaire → casse de titre lisible (« BOULANGERIE DU PARC » → « Boulangerie du Parc »). */
export function titleCase(value: string): string {
  const small = new Set([
    "de",
    "du",
    "des",
    "la",
    "le",
    "les",
    "et",
    "d",
    "l",
    "a",
    "au",
    "aux",
    "en",
    "sur",
  ]);
  return value
    .toLowerCase()
    .split(/(\s+|-|')/)
    .map((word, i) => {
      // Sigle entre parenthèses (« (ASC) ») : gardé en majuscules.
      if (/^\(.*\)$/.test(word)) return word.toUpperCase();
      return i > 0 && small.has(word) ? word : word.charAt(0).toUpperCase() + word.slice(1);
    })
    .join("");
}

function toLookup(result: Result, etab: Etablissement, rna: string | null): CompanyLookup {
  const postalCode = (etab.code_postal ?? "").trim();
  const name = etab.liste_enseignes?.[0] ?? result.nom_complet ?? result.nom_raison_sociale ?? "";
  return {
    name: titleCase(name.trim()),
    address: titleCase(streetOf(etab)),
    postalCode,
    city: titleCase((etab.libelle_commune ?? "").trim()),
    siret: etab.siret ?? null,
    rnaNumber: rna ?? result.complements?.identifiant_association ?? null,
    active: etab.etat_administratif !== "F",
    inEssonne: /^91\d{3}$/.test(postalCode),
  };
}

async function search(q: string): Promise<Result[]> {
  const url = new URL("/search", env.COMPANY_API_URL);
  url.searchParams.set("q", q);
  url.searchParams.set("per_page", "5");
  url.searchParams.set("limite_matching_etablissements", "20");
  let res: Response;
  try {
    res = await fetch(url, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch (error) {
    console.warn("[annuaire] injoignable", error);
    throw UNAVAILABLE;
  }
  // 429 (quota de l'annuaire, 7 appels/s) ou panne : repli sur la saisie manuelle.
  if (!res.ok) {
    if (res.status === 400 || res.status === 404) return [];
    console.warn(`[annuaire] réponse ${res.status}`);
    throw UNAVAILABLE;
  }
  const body = (await res.json().catch(() => null)) as { results?: Result[] } | null;
  return body?.results ?? [];
}

/** Établissement précis désigné par un SIRET (14 chiffres déjà contrôlés), null si inconnu. */
export async function lookupBySiret(siret: string): Promise<CompanyLookup | null> {
  for (const result of await search(siret)) {
    const etab =
      (result.siege?.siret === siret ? result.siege : null) ??
      result.matching_etablissements?.find((e) => e.siret === siret);
    if (etab) return toLookup(result, etab, null);
  }
  return null;
}

/**
 * Association par son numéro RNA. Seules les associations qui ont aussi un SIREN figurent
 * dans l'annuaire : les autres (souvent les petites) restent en saisie manuelle.
 */
export async function lookupByRna(rna: string): Promise<CompanyLookup | null> {
  const result = (await search(rna)).find((r) => r.complements?.identifiant_association === rna);
  if (!result?.siege) return null;
  return toLookup(result, result.siege, rna);
}
