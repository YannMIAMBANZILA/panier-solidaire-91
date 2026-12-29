/** Fuseau de référence du service : l'Essonne. */
export const TIME_ZONE = "Europe/Paris";

/** Date du jour à Paris au format AAAA-MM-JJ (indépendant du fuseau du serveur). */
export function todayInParis(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

/** Décalage de Paris à une date donnée, ex. « +01:00 » en hiver, « +02:00 » en été. */
export function parisOffset(at: Date = new Date()): string {
  const name = new Intl.DateTimeFormat("en-US", { timeZone: TIME_ZONE, timeZoneName: "longOffset" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value;
  const offset = name?.replace("GMT", "") ?? "";
  return offset === "" ? "+00:00" : offset;
}

/** Minuit (heure de Paris) du jour en cours, en instant UTC. */
export function startOfTodayInParis(now: Date = new Date()): Date {
  return new Date(`${todayInParis(now)}T00:00:00${parisOffset(now)}`);
}
