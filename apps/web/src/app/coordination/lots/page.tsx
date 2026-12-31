import type { Metadata } from "next";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiGet } from "@/lib/api";
import { CATEGORY_LABEL, formatDay, formatHour } from "@/lib/lots";
import type { LotStats, NetworkLot } from "@/lib/network-lots";
import { STATUS_OPTIONS, formatDate } from "@/lib/network-lots";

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

  const kpis = [
    { label: "Publiés cette semaine", value: stats.publishedLast7Days },
    { label: "Collectés cette semaine", value: stats.collectedLast7Days },
    { label: "Non réservés, retrait dans moins de 2 h", value: stats.atRisk, alert: true },
    { label: "Expirés cette semaine", value: stats.expiredLast7Days },
  ];

  return (
    <>
      <PageHeader title="Suivi des lots" backHref="/coordination" />
      <main id="contenu" className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6">
        <section aria-labelledby="indicateurs">
          <h2 id="indicateurs" className="sr-only">
            Indicateurs des 7 derniers jours
          </h2>
          <ul className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {kpis.map((k) => (
              <li
                key={k.label}
                className={`flex flex-col gap-1 rounded-card p-4 ${
                  k.alert && k.value > 0 ? "bg-status-expire-bg text-status-expire" : "bg-white"
                }`}
              >
                <span className="flex items-center gap-2 text-title-28 font-bold">
                  {k.alert && k.value > 0 ? (
                    <TriangleAlert aria-hidden="true" className="size-6 shrink-0" />
                  ) : null}
                  {k.value}
                </span>
                <span className="text-caption">{k.label}</span>
              </li>
            ))}
          </ul>
        </section>

        <form
          method="get"
          aria-label="Filtrer les lots"
          className="grid gap-4 rounded-card bg-white p-6 sm:grid-cols-2 lg:grid-cols-5 lg:items-end"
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
            { id: "to", label: "au (inclus)", value: to },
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
            <p role="alert" className="font-bold text-error sm:col-span-2 lg:col-span-5">
              {periodError}
            </p>
          ) : null}
        </form>

        <section aria-labelledby="liste" className="flex flex-col gap-3 rounded-card bg-white p-6">
          <h2 id="liste" className="text-title-22">
            {lots.length} lot{lots.length > 1 ? "s" : ""}
            {filtered ? " correspondant aux filtres" : ""}
          </h2>
          <p className="text-caption text-muted">
            Les lots à risque sont en tête, puis les lots actifs par fin de créneau.
          </p>
          {lots.length === 0 ? (
            <p className="text-muted">Aucun lot ne correspond à ces filtres.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left">
                <caption className="sr-only">Lots du réseau triés par urgence</caption>
                <thead className="text-caption text-muted">
                  <tr>
                    <th scope="col" className="py-2 pr-4">
                      Commerce
                    </th>
                    <th scope="col" className="py-2 pr-4">
                      Lot · kg
                    </th>
                    <th scope="col" className="py-2 pr-4">
                      Type
                    </th>
                    <th scope="col" className="py-2 pr-4">
                      Retrait
                    </th>
                    <th scope="col" className="py-2 pr-4">
                      Association
                    </th>
                    <th scope="col" className="py-2 pr-4">
                      Péremption
                    </th>
                    <th scope="col" className="py-2">
                      Statut
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {lots.map((l) => (
                    <tr key={l.id} className="border-t border-border align-top">
                      <td className="py-3 pr-4">
                        {l.donor.name}
                        <span className="block text-caption text-muted">{l.donor.city}</span>
                      </td>
                      <td className="py-3 pr-4">
                        <Link href={`/coordination/lots/${l.id}`} className="font-bold underline">
                          {l.title}
                        </Link>
                        <span className="block text-caption text-muted">
                          {l.weightKg.toLocaleString("fr-FR")} kg
                        </span>
                      </td>
                      <td className="py-3 pr-4">{CATEGORY_LABEL[l.category]}</td>
                      <td className="py-3 pr-4">
                        {formatDay(l.pickupStart)}, {formatHour(l.pickupStart)} à{" "}
                        {formatHour(l.pickupEnd)}
                        {l.atRisk ? (
                          <span className="mt-1 flex items-center gap-1 text-caption font-bold text-status-expire">
                            <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
                            Non réservé, moins de 2 h
                          </span>
                        ) : null}
                      </td>
                      <td className="py-3 pr-4">
                        {l.association?.name ?? <span className="text-muted">—</span>}
                      </td>
                      <td className="py-3 pr-4">{formatDate(l.expirationDate)}</td>
                      <td className="py-3">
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
    </>
  );
}
