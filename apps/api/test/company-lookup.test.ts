import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app.js";
import { streetOf, titleCase } from "../src/services/company-lookup.js";

/**
 * L'annuaire Recherche d'entreprises est simulé : les tests ne dépendent pas du réseau.
 * Les réponses reprennent la forme documentée de GET /search.
 */
const app = createApp({ lookupLimit: 1000 });
const SIRET = "73282932000074"; // SIRET valide (Luhn), établissement secondaire
const SIEGE = "73282932000041";

const annuaire = {
  results: [
    {
      siren: "732829320",
      nom_complet: "BOULANGERIE DU PARC",
      nom_raison_sociale: "BOULANGERIE DU PARC",
      siege: {
        siret: SIEGE,
        adresse: "1 PLACE DE L'AGORA 91000 EVRY-COURCOURONNES",
        code_postal: "91000",
        libelle_commune: "EVRY-COURCOURONNES",
        etat_administratif: "A",
        liste_enseignes: null,
      },
      matching_etablissements: [
        {
          siret: SIRET,
          adresse: "12 RUE DE LA GARE 91300 MASSY",
          code_postal: "91300",
          libelle_commune: "MASSY",
          etat_administratif: "A",
          liste_enseignes: ["AU PAIN DE MASSY"],
        },
      ],
      complements: { identifiant_association: null },
    },
  ],
};

function mockAnnuaire(body: unknown, status = 200) {
  return vi
    .spyOn(globalThis, "fetch")
    .mockResolvedValue(new Response(JSON.stringify(body), { status }));
}

afterEach(() => vi.restoreAllMocks());

describe("GET /api/v1/lookup/company", () => {
  it("retrouve l'établissement exact d'un SIRET, avec son enseigne et son adresse", async () => {
    const spy = mockAnnuaire(annuaire);
    const res = await request(app).get(`/api/v1/lookup/company?siret=732 829 320 00074`);
    expect(res.status).toBe(200);
    expect(res.body.company).toEqual({
      name: "Au Pain de Massy",
      address: "12 Rue de la Gare",
      postalCode: "91300",
      city: "Massy",
      siret: SIRET,
      rnaNumber: null,
      active: true,
      inEssonne: true,
    });
    const url = new URL(String(spy.mock.calls[0][0]));
    expect(url.hostname).toBe("recherche-entreprises.api.gouv.fr");
    expect(url.searchParams.get("q")).toBe(SIRET);
  });

  it("retrouve le siège quand le SIRET est celui du siège", async () => {
    mockAnnuaire(annuaire);
    const res = await request(app).get(`/api/v1/lookup/company?siret=${SIEGE}`);
    expect(res.body.company.name).toBe("Boulangerie du Parc");
    expect(res.body.company.address).toBe("1 Place de l'Agora");
    expect(res.body.company.city).toBe("Evry-Courcouronnes");
  });

  it("signale un établissement fermé ou hors Essonne", async () => {
    const closed = structuredClone(annuaire);
    Object.assign(closed.results[0].matching_etablissements[0], {
      etat_administratif: "F",
      adresse: "3 RUE DU LAC 75012 PARIS",
      code_postal: "75012",
      libelle_commune: "PARIS 12",
    });
    mockAnnuaire(closed);
    const res = await request(app).get(`/api/v1/lookup/company?siret=${SIRET}`);
    expect(res.body.company.active).toBe(false);
    expect(res.body.company.inEssonne).toBe(false);
  });

  it("répond company: null si l'annuaire ne connaît pas ce SIRET", async () => {
    mockAnnuaire({ results: [] });
    const res = await request(app).get(`/api/v1/lookup/company?siret=${SIRET}`);
    expect(res.status).toBe(200);
    expect(res.body.company).toBeNull();
  });

  it("retrouve une association par son RNA", async () => {
    const asso = structuredClone(annuaire);
    asso.results[0].nom_complet = "RESTOS DU COEUR DE L'ESSONNE";
    asso.results[0].complements.identifiant_association = "W912000123" as unknown as null;
    mockAnnuaire(asso);
    const res = await request(app).get("/api/v1/lookup/company?rna=w912000123");
    expect(res.status).toBe(200);
    expect(res.body.company.name).toBe("Restos du Coeur de l'Essonne");
    expect(res.body.company.rnaNumber).toBe("W912000123");
    expect(res.body.company.siret).toBe(SIEGE);
  });

  it("répond company: null pour un RNA absent de l'annuaire (association sans SIREN)", async () => {
    mockAnnuaire(annuaire);
    const res = await request(app).get("/api/v1/lookup/company?rna=W912000999");
    expect(res.status).toBe(200);
    expect(res.body.company).toBeNull();
  });

  it.each([
    ["panne", () => vi.spyOn(globalThis, "fetch").mockRejectedValue(new TypeError("fetch failed"))],
    ["quota dépassé", () => mockAnnuaire({ erreur: "quota" }, 429)],
    ["erreur serveur", () => mockAnnuaire({}, 502)],
  ])("répond 503 si l'annuaire est indisponible (%s)", async (_label, setup) => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    setup();
    const res = await request(app).get(`/api/v1/lookup/company?siret=${SIRET}`);
    expect(res.status).toBe(503);
    expect(res.body.error).toBe("LOOKUP_UNAVAILABLE");
  });

  it("refuse un numéro invalide sans appeler l'annuaire", async () => {
    const spy = mockAnnuaire(annuaire);
    for (const q of ["siret=12345678901234", "rna=X123", "siret=abc", ""]) {
      const res = await request(app).get(`/api/v1/lookup/company?${q}`);
      expect(res.status).toBe(400);
    }
    expect(spy).not.toHaveBeenCalled();
  });

  it("limite les recherches par adresse IP", async () => {
    mockAnnuaire(annuaire);
    const limited = createApp({ lookupLimit: 1 });
    await request(limited).get(`/api/v1/lookup/company?siret=${SIRET}`);
    const res = await request(limited).get(`/api/v1/lookup/company?siret=${SIRET}`);
    expect(res.status).toBe(429);
  });
});

describe("mise en forme des données de l'annuaire", () => {
  it("retire le code postal et la commune de l'adresse", () => {
    expect(streetOf({ adresse: "5 AV DE PARIS 91100 CORBEIL", code_postal: "91100" })).toBe(
      "5 AV DE PARIS",
    );
    expect(streetOf({ adresse: "SANS CODE", code_postal: null })).toBe("SANS CODE");
  });

  it("passe les majuscules en casse de titre", () => {
    expect(titleCase("EPICERIE SOLIDAIRE DES ULIS")).toBe("Epicerie Solidaire des Ulis");
    expect(titleCase("SAINTE-GENEVIEVE-DES-BOIS")).toBe("Sainte-Genevieve-des-Bois");
    expect(titleCase("ASSOCIATION DE SOLIDARITE CITOYENNE (ASC)")).toBe(
      "Association de Solidarite Citoyenne (ASC)",
    );
  });
});
