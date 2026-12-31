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
  await prisma.taxCertificate.deleteMany();
  await prisma.collectionVoucher.deleteMany();
  await prisma.foodLot.deleteMany();
  await prisma.user.deleteMany();
  await prisma.organization.deleteMany();

  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 12);

  const boulangerie = await prisma.organization.create({
    data: {
      name: "Boulangerie du Marché",
      type: "DONOR_COMMERCE",
      siret: "12345678900011",
      address: "12 place du Marché",
      postalCode: "91100",
      city: "Corbeil-Essonnes",
    },
  });
  const superette = await prisma.organization.create({
    data: {
      name: "Supérette Les Halles",
      type: "DONOR_COMMERCE",
      siret: "98765432100022",
      address: "3 rue des Halles",
      postalCode: "91000",
      city: "Évry-Courcouronnes",
    },
  });
  const asso = await prisma.organization.create({
    data: {
      name: "Entraide Alimentaire Essonne",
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
      {
        email: "en-attente@demo.panier91.test",
        passwordHash,
        firstName: "Aïcha",
        lastName: "Benali",
        role: "ASSOCIATION",
        status: "PENDING",
      },
    ],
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
  ]);

  const reserved = lots[3];
  await prisma.collectionVoucher.create({
    // Code de retrait fixe pour la démo : affiché au commerce, saisi par l'association.
    data: { code: "PS91-7K3QZ", pickupCode: "482915", lotId: reserved.id, associationId: asso.id },
  });

  const certified = lots[4];
  const voucher = await prisma.collectionVoucher.create({
    data: {
      code: "PS91-2M8WX",
      pickupCode: "730164",
      lotId: certified.id,
      associationId: asso.id,
      reservedAt: inDays(-3, 15),
      collectedAt: inDays(-3, 18),
      collectedWeightKg: certified.weightKg,
      collectedValueEur: "18.00",
    },
  });
  await prisma.taxCertificate.create({
    data: {
      number: "ATT-2026-0001",
      voucherId: voucher.id,
      donorId: boulangerie.id,
      valueEur: "18.00",
    },
  });

  console.log("Jeu de démonstration chargé : 6 comptes, 4 organisations, 5 lots.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
