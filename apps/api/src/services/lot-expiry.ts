import { prisma } from "../lib/prisma.js";

/**
 * Passe en EXPIRED les lots encore disponibles dont le créneau de retrait est terminé
 * (US-COORD-04). Calcul à la lecture : appelé avant chaque liste qui affiche des statuts,
 * plutôt qu'une tâche planifiée qui ajouterait un processus à surveiller en MVP.
 * Idempotent : une seule requête UPDATE … WHERE status = 'AVAILABLE' AND pickup_end < now().
 */
export async function expireOverdueLots(now: Date = new Date()): Promise<number> {
  const { count } = await prisma.foodLot.updateMany({
    where: { status: "AVAILABLE", pickupEnd: { lt: now } },
    data: { status: "EXPIRED" },
  });
  return count;
}
