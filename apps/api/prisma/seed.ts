/**
 * Jeu de démonstration : un compte par profil, des organisations et des lots
 * couvrant chaque statut. Données fictives (sujet « Le Panier Solidaire 91 »).
 * Mot de passe commun aux comptes de démo : voir DEMO_PASSWORD et le README.
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import { prisma } from "../src/lib/prisma.js";

const DEMO_PASSWORD = "Panier91!demo";

function inDays(days: number, hour = 12): Date {
  const d = new Date();
  d.setDate(d.getDate() + days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function main() {
  await prisma.collectionVoucher.deleteMany();
  await prisma.taxCertificate.deleteMany();
  await prisma.foodLot.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const boulangerie = await prisma.organization.create({
    data: {
      name: "Boulangerie du Marché",
      phone: "01 99 00 91 01", // plage fictive réservée par l'Arcep
      type: "DONOR_COMMERCE",
      siret: "12345678900015",
      address: "12 place du Marché",
      postalCode: "91100",
      city: "Corbeil-Essonnes",
    },
  });
  const superette = await prisma.organization.create({
    data: {
      name: "Supérette Les Halles",
      phone: "01 99 00 91 02", // plage fictive réservée par l'Arcep
      type: "DONOR_COMMERCE",
      siret: "98765432100023",
      address: "3 rue des Halles",
      postalCode: "91000",
      city: "Évry-Courcouronnes",
    },
  });
  const asso = await prisma.organization.create({
    data: {
      name: "Entraide Alimentaire Essonne",
      phone: "01 99 00 91 03", // plage fictive réservée par l'Arcep
      type: "BENEFICIARY_ASSO",
      rnaNumber: "W913000001",
      address: "8 avenue de la Solidarité",
      postalCode: "91000",
      city: "Évry-Courcouronnes",
      hasColdVehicle: true,
    },
  });

  await prisma.user.createMany({
    data: [
      {
        email: "commerce@demo.panier91.test",
        passwordHash,
        firstName: "Camille",
        lastName: "Martin",
        role: "COMMERCE",
        status: "ACTIVE",
        organizationId: boulangerie.id,
      },
      {
        email: "commerce2@demo.panier91.test",
        passwordHash,
        firstName: "Marc",
        lastName: "Durand",
        role: "COMMERCE",
        status: "ACTIVE",
        organizationId: superette.id,
      },
      {
        email: "association@demo.panier91.test",
        passwordHash,
        firstName: "Gérard",
        lastName: "Petit",
        role: "ASSOCIATION",
        status: "ACTIVE",
        organizationId: asso.id,
      },
      {
        email: "coordination@demo.panier91.test",
        passwordHash,
        firstName: "Hélène",
        lastName: "Bernard",
        role: "COORDINATION",
        status: "ACTIVE",
      },
    ],
  });

  // Demandes d'inscription en attente (US-AUTH-02), à instruire sur l'écran E-COORD-01.
  const restosQuartier = await prisma.organization.create({
    data: {
      name: "Les Restos du Quartier",
      type: "BENEFICIARY_ASSO",
      rnaNumber: "W913000045",
      address: "21 rue Jean Jaurès",
      postalCode: "91200",
      city: "Athis-Mons",
      hasColdVehicle: false,
    },
  });
  const primeur = await prisma.organization.create({
    data: {
      name: "Primeur du Marché",
      type: "DONOR_COMMERCE",
      siret: "55234167800019",
      address: "5 rue du Marché",
      postalCode: "91150",
      city: "Étampes",
    },
  });
  await prisma.user.create({
    data: {
      email: "en-attente@demo.panier91.test",
      passwordHash,
      firstName: "Aïcha",
      lastName: "Benali",
      role: "ASSOCIATION",
      status: "PENDING",
      privacyConsentAt: inDays(-2),
      createdAt: inDays(-2, 9),
      organizationId: restosQuartier.id,
    },
  });
  await prisma.user.create({
    data: {
      email: "primeur@demo.panier91.test",
      passwordHash,
      firstName: "Julien",
      lastName: "Lefèvre",
      role: "COMMERCE",
      status: "PENDING",
      privacyConsentAt: inDays(-1),
      createdAt: inDays(-1, 18),
      organizationId: primeur.id,
    },
  });

  // Sans véhicule frigorifique : ne voit pas les lots frais et surgelés (US-ASSO-01).
  const assoSec = await prisma.organization.create({
    data: {
      name: "Les Restos du Cœur de Ris",
      type: "BENEFICIARY_ASSO",
      rnaNumber: "W913000002",
      address: "4 rue de la Gare",
      postalCode: "91130",
      city: "Ris-Orangis",
      hasColdVehicle: false,
    },
  });
  await prisma.user.create({
    data: {
      email: "association2@demo.panier91.test",
      passwordHash,
      firstName: "Nadia",
      lastName: "Roux",
      role: "ASSOCIATION",
      status: "ACTIVE",
      organizationId: assoSec.id,
    },
  });

  const lots = await Promise.all([
    prisma.foodLot.create({
      data: {
        title: "Plats cuisinés surgelés",
        category: "FROZEN",
        weightKg: "8",
        marketValueEur: "32.00",
        expirationDate: inDays(60),
        expirationType: "DDM",
        pickupStart: inDays(1, 10),
        pickupEnd: inDays(1, 12),
        notes: "Congélateur ou glacière obligatoire",
        donorId: superette.id,
      },
    }),
    prisma.foodLot.create({
      data: {
        title: "Viennoiseries du jour",
        category: "DRY",
        weightKg: "4.5",
        marketValueEur: "13.50",
        expirationDate: inDays(1),
        expirationType: "DDM",
        pickupStart: inDays(0, 17),
        pickupEnd: inDays(0, 19),
        donorId: boulangerie.id,
      },
    }),
    prisma.foodLot.create({
      data: {
        title: "Yaourts et fromages frais",
        category: "FRESH",
        weightKg: "12",
        marketValueEur: "36.00",
        expirationDate: inDays(2),
        expirationType: "DLC",
        pickupStart: inDays(0, 14),
        pickupEnd: inDays(0, 18),
        notes: "Transport réfrigéré obligatoire",
        donorId: superette.id,
      },
    }),
    prisma.foodLot.create({
      data: {
        title: "Pâtes et conserves",
        category: "DRY",
        weightKg: "20",
        marketValueEur: "40.00",
        expirationDate: inDays(90),
        expirationType: "DDM",
        pickupStart: inDays(1, 9),
        pickupEnd: inDays(1, 12),
        status: "RESERVED",
        donorId: superette.id,
      },
    }),
    prisma.foodLot.create({
      data: {
        title: "Pains de la veille",
        category: "DRY",
        weightKg: "6",
        marketValueEur: "18.00",
        expirationDate: inDays(-2),
        expirationType: "DDM",
        pickupStart: inDays(-3, 17),
        pickupEnd: inDays(-3, 19),
        status: "CERTIFIED",
        donorId: boulangerie.id,
      },
    }),
    // Collectés, pas encore attestés : la coordination peut générer une attestation (COORD-02).
    prisma.foodLot.create({
      data: {
        title: "Baguettes et pains spéciaux",
        category: "DRY",
        weightKg: "7",
        marketValueEur: "21.00",
        expirationDate: inDays(-1),
        expirationType: "DDM",
        pickupStart: inDays(-2, 17),
        pickupEnd: inDays(-2, 19),
        status: "COLLECTED",
        donorId: boulangerie.id,
      },
    }),
    prisma.foodLot.create({
      data: {
        title: "Sandwichs et salades",
        category: "FRESH",
        weightKg: "3",
        marketValueEur: "15.00",
        expirationDate: inDays(-1),
        expirationType: "DLC",
        pickupStart: inDays(-1, 14),
        pickupEnd: inDays(-1, 16),
        status: "COLLECTED",
        donorId: boulangerie.id,
      },
    }),
  ]);

  // Date de déclaration plausible (6 h avant le créneau, jamais dans le futur) pour que
  // l'historique de la fiche lot (E-COORD-05) se lise dans l'ordre : déclaré, réservé, collecté.
  await Promise.all(
    lots.map((lot) =>
      prisma.foodLot.update({
        where: { id: lot.id },
        data: {
          createdAt: new Date(Math.min(Date.now(), lot.pickupStart.getTime() - 6 * 3600 * 1000)),
        },
      }),
    ),
  );

  const reserved = lots[3];
  await prisma.collectionVoucher.create({
    // Code de retrait fixe pour la démo : affiché au commerce, saisi par l'association.
    data: { code: "PS91-7K3QZ", pickupCode: "482915", lotId: reserved.id, associationId: asso.id },
  });

  const certified = lots[4];
  const certificate = await prisma.taxCertificate.create({
    data: {
      number: "ATT-2026-0001",
      donorId: boulangerie.id,
      periodStart: new Date(`${inDays(-3).toISOString().slice(0, 10)}T00:00:00.000Z`),
      periodEnd: new Date(`${inDays(-3).toISOString().slice(0, 10)}T00:00:00.000Z`),
      valueEur: "18.00",
      weightKg: "6.00",
      issuedAt: inDays(-2, 10),
    },
  });
  await prisma.collectionVoucher.create({
    data: {
      code: "PS91-2M8WX",
      certificateId: certificate.id,
      pickupCode: "730164",
      lotId: certified.id,
      associationId: asso.id,
      reservedAt: inDays(-3, 15),
      collectedAt: inDays(-3, 18),
      collectedWeightKg: certified.weightKg,
      collectedValueEur: "18.00",
    },
  });
  await prisma.collectionVoucher.create({
    data: {
      code: "PS91-5RTA9",
      pickupCode: "215678",
      lotId: lots[5].id,
      associationId: asso.id,
      reservedAt: inDays(-2, 15),
      collectedAt: inDays(-2, 18),
      collectedWeightKg: "6.5",
      collectedValueEur: "19.50",
    },
  });
  await prisma.collectionVoucher.create({
    data: {
      code: "PS91-9HKQ4",
      pickupCode: "604139",
      lotId: lots[6].id,
      associationId: asso.id,
      reservedAt: inDays(-1, 11),
      collectedAt: inDays(-1, 15),
    },
  });

  // Historique des 6 derniers mois (bilan d'impact de la coordination) : 2 collectes par mois,
  // valeurs fixes pour que la démonstration soit reproductible.
  const history = [
    {
      title: "Pain et viennoiseries",
      category: "DRY",
      kg: 9,
      eur: 27,
      donor: boulangerie,
      to: assoSec,
    },
    { title: "Fruits et légumes", category: "FRESH", kg: 14, eur: 28, donor: superette, to: asso },
    {
      title: "Pâtes et conserves",
      category: "DRY",
      kg: 18,
      eur: 36,
      donor: superette,
      to: assoSec,
    },
    {
      title: "Yaourts et fromages",
      category: "FRESH",
      kg: 7.5,
      eur: 30,
      donor: superette,
      to: asso,
    },
    { title: "Pain de la veille", category: "DRY", kg: 11, eur: 33, donor: boulangerie, to: asso },
    { title: "Plats surgelés", category: "FROZEN", kg: 10, eur: 40, donor: superette, to: asso },
  ] as const;
  let historyCount = 0;
  for (let month = 1; month <= 6; month++) {
    for (const [i, h] of [history[month % 6], history[(month + 3) % 6]].entries()) {
      const at = inDays(-30 * month - 7 * i - 3, 16);
      const lot = await prisma.foodLot.create({
        data: {
          title: h.title,
          category: h.category,
          weightKg: String(h.kg),
          marketValueEur: h.eur.toFixed(2),
          expirationDate: new Date(`${at.toISOString().slice(0, 10)}T00:00:00.000Z`),
          expirationType: h.category === "DRY" ? "DDM" : "DLC",
          pickupStart: inDays(-30 * month - 7 * i - 3, 14),
          pickupEnd: at,
          status: "COLLECTED",
          donorId: h.donor.id,
          createdAt: inDays(-30 * month - 7 * i - 4, 9),
        },
      });
      historyCount += 1;
      await prisma.collectionVoucher.create({
        data: {
          code: `PS91-H${String(historyCount).padStart(4, "0")}`,
          pickupCode: String(100000 + historyCount * 7919).slice(0, 6),
          lotId: lot.id,
          associationId: h.to.id,
          reservedAt: inDays(-30 * month - 7 * i - 4, 11),
          collectedAt: at,
          collectedWeightKg: String(h.kg),
          collectedValueEur: h.eur.toFixed(2),
        },
      });
    }
  }

  console.log(
    `Jeu de démonstration chargé : 7 comptes, 6 organisations, ${7 + historyCount} lots dont ${historyCount} d'historique, 2 inscriptions en attente.`,
  );
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
