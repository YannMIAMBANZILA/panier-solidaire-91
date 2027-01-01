import type { Metadata } from "next";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { KpiCard, ScreenTitle, TABLE } from "@/components/coordination/screen-title";
import { CategoryBadge } from "@/components/ui/category-badge";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiGet } from "@/lib/api";
import { formatDay, formatHour } from "@/lib/lots";
import type { LotStats, NetworkLot } from "@/lib/network-lots";
import { STATUS_OPTIONS } from "@/lib/network-lots";

export const metadata: Metadata = { title: "Suivi des lots" };

type Donor = { id: string; name: string; city: string };
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const field = "min-h-14 rounded-full border-2 border-border bg-white px-6";

/**
 * E-COORD-02 · Suivi de tous les lots du réseau, triés par urgence (US-COORD-04).
 * Filtres en GET : la page fonctionne sans JavaScript et l'URL se partage.
 */
export default async function CoordinationLotsPage({
  searchParams,
}: PageProps<"/coordination/lots">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const status = one(sp.status);
  const donorId = one(sp.donorId);
  const from = ISO.test(one(sp.from)) ? one(sp.from) : "";
  const to = ISO.test(one(sp.to)) ? one(sp.to) : "";
  const periodError =
    from && to && from > to ? "La date de fin doit suivre la date de début." : null;

  const query = new URLSearchParams();
  if (STATUS_OPTIONS.some((o) => o.value === status)) query.set("status", status);
  if (donorId) query.set("donorId", donorId);
  if (!periodError) {
    if (from) query.set("from", from);
    if (to) query.set("to", to);
  }

  const [{ donors }, { lots, stats, truncated }] = await Promise.all([
    apiGet<{ donors: Donor[] }>("/coordination/donors"),
    apiGet<{ lots: NetworkLot[]; stats: LotStats; truncated: boolean }>(
      `/coordination/lots?${query}`,
    ),
  ]);
  const filtered = query.size > 0;

  const slot = (l: NetworkLot) =>
    `${formatDay(l.pickupStart)}, ${formatHour(l.pickupStart)}–${formatHour(l.pickupEnd)}`;

  return (
    <main id="contenu" className="flex flex-col gap-8 px-6 py-10 lg:px-12">
      <ScreenTitle title="Suivi des lots" />

      <section aria-labelledby="indicateurs">
        <h2 id="indicateurs" className="sr-only">
          Indicateurs des 7 derniers jours
        </h2>
        <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
          <KpiCard label="Publiés cette semaine">{stats.publishedLast7Days}</KpiCard>
          <KpiCard label="Collectés">{stats.collectedLast7Days}</KpiCard>
          <KpiCard label="Non réservés à moins de 2 h">
            {stats.atRisk > 0 ? (
              <span className="flex items-center gap-2 text-coral-text">
                <TriangleAlert aria-hidden="true" className="size-9 fill-coral text-white" />
                {stats.atRisk}
              </span>
            ) : (
              0
            )}
          </KpiCard>
          <KpiCard label="Expirés">{stats.expiredLast7Days}</KpiCard>
        </div>
      </section>

      <section aria-labelledby="liste" className="flex flex-col gap-4">
        <h2 id="liste" className="text-title-22">
          {filtered
            ? `${lots.length} lot${lots.length > 1 ? "s" : ""} correspondant aux filtres`
            : "Lots en cours, triés par urgence"}
        </h2>

        <form
          method="get"
          aria-label="Filtrer les lots"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_1fr_auto] xl:items-end"
        >
          <div className="flex flex-col gap-2">
            <label htmlFor="status" className="font-bold">
              Statut
            </label>
            <select id="status" name="status" defaultValue={status} className={field}>
              <option value="">Tous</option>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="donorId" className="font-bold">
              Commerce
            </label>
            <select id="donorId" name="donorId" defaultValue={donorId} className={field}>
              <option value="">Tous</option>
              {donors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>
          {[
            { id: "from", label: "Retrait du", value: from },
            { id: "to", label: "Au", value: to },
          ].map((f) => (
            <div key={f.id} className="flex flex-col gap-2">
              <label htmlFor={f.id} className="font-bold">
                {f.label}
              </label>
              <input id={f.id} name={f.id} type="date" defaultValue={f.value} className={field} />
            </div>
          ))}
          <div className="flex flex-wrap items-center gap-3">
            <Button type="submit" variant="secondary">
              Filtrer
            </Button>
            {filtered ? (
              <Link href="/coordination/lots" className="font-bold underline">
                Effacer
              </Link>
            ) : null}
          </div>
          {periodError ? (
            <p role="alert" className="font-bold text-error sm:col-span-2 xl:col-span-5">
              {periodError}
            </p>
          ) : null}
        </form>

        {lots.length === 0 ? (
          <p className="rounded-card bg-white p-6 text-muted">
            Aucun lot ne correspond à ces filtres.
          </p>
        ) : (
          <div className={TABLE.wrap}>
            <table className={`${TABLE.table} min-w-[820px]`}>
              <caption className="sr-only">
                Lots du réseau : les lots non réservés dont le retrait finit dans moins de 2 heures
                sont en tête, puis les lots actifs par fin de créneau
              </caption>
              <thead>
                <tr>
                  {["Commerce", "Lot", "Type", "Retrait", "Association", "Statut"].map((h) => (
                    <th key={h} scope="col" className={TABLE.th}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {lots.map((l) => (
                  <tr key={l.id}>
                    <td className={TABLE.td}>{l.donor.name}</td>
                    <td className={TABLE.td}>
                      <Link
                        href={`/coordination/lots/${l.id}`}
                        className="underline-offset-4 hover:underline"
                      >
                        {l.title} · {l.weightKg.toLocaleString("fr-FR")} kg
                      </Link>
                    </td>
                    <td className={TABLE.td}>
                      <CategoryBadge category={l.category} />
                    </td>
                    <td className={`${TABLE.td} whitespace-nowrap`}>
                      {l.atRisk ? (
                        <span className="flex items-center gap-1.5 font-bold text-coral-text">
                          <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
                          avant {formatHour(l.pickupEnd)}
                          <span className="sr-only">, non réservé</span>
                        </span>
                      ) : (
                        slot(l)
                      )}
                    </td>
                    <td className={TABLE.td}>{l.association?.name ?? "—"}</td>
                    <td className={TABLE.td}>
                      <StatusBadge status={l.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {truncated ? (
          <p className="text-caption text-muted">
            Seuls les 500 premiers lots sont affichés : affinez les filtres.
          </p>
        ) : null}
      </section>
    </main>
  );
}
