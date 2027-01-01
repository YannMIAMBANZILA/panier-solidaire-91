import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["test/**/*.test.ts"],
    fileParallelism: false,
    coverage: {
      provider: "v8",
      include: ["src/**/*.ts"],
      // Code généré par Prisma et point d'entrée du serveur : hors périmètre des tests.
      exclude: ["src/generated/**", "src/server.ts"],
      reporter: ["text-summary", "text", "html"],
      reportsDirectory: "coverage",
      // Seuil du ticket PS91-27 : la CI échoue sous 70 %.
      thresholds: { lines: 70, statements: 70, functions: 70, branches: 60 },
    },
  },
});
