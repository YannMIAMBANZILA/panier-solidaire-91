import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import type { AccountStatus, Role } from "../src/generated/prisma/client.js";
import { prisma } from "../src/lib/prisma.js";

export const TEST_PASSWORD = "Test91!motdepasse";
const hash = bcrypt.hashSync(TEST_PASSWORD, 4);

/** Crée un utilisateur jetable (e-mail unique) ; à supprimer avec cleanupUsers(). */
export async function createUser(role: Role, status: AccountStatus = "ACTIVE") {
  return prisma.user.create({
    data: {
      email: `test-${randomUUID()}@test.panier91.test`,
      passwordHash: hash,
      firstName: "Test",
      lastName: role,
      role,
      status,
    },
  });
}

export async function cleanupUsers() {
  await prisma.user.deleteMany({ where: { email: { endsWith: "@test.panier91.test" } } });
}
