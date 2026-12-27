import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

// La connexion n'est ouverte qu'à la première requête : importer ce module sans
// DATABASE_URL (tests de la sonde de santé, build) ne plante pas.
export const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});
