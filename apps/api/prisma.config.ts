import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    // Valeur de repli : `prisma generate` n'a pas besoin de base (CI, build Docker).
    url: process.env.DATABASE_URL ?? "postgresql://localhost:5432/placeholder",
  },
});
