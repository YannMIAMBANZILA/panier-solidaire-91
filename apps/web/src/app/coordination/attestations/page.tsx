import type { Metadata } from "next";
import { CircleCheck } from "lucide-react";
import { CertificateCard } from "@/components/certificate-card";
import { GenerateButton } from "@/components/coordination/generate-button";
import { ScreenTitle, TABLE } from "@/components/coordination/screen-title";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import type { Certificate, CertificatePreview } from "@/lib/certificates";
import { formatPeriod, pdfHref } from "@/lib/certificates";
import { CATEGORY_LABEL, euro } from "@/lib/lots";

export const metadata: Metadata = { title: "Attestations de dons" };

type Donor = { id: string; name: string; city: string; siret: string | null };

const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const ISO = /^\d{4}-\d{2}-\d{2}$/;

/**
 * E-COORD-03 · Produire l'attestation de dons d'un commerce sur une période (US-COORD-02).
 * Le formulaire est en GET : l'aperçu fonctionne même sans JavaScript.
 */
export default async function CoordinationCertificatesPage({
  searchParams,
}: PageProps<"/coordination/attestations">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const max = today();
  const donorId = one(sp.donorId);
  const from = one(sp.from) || `${max.slice(0, 8)}01`;
  const to = one(sp.to) || max;
  const issuedId = one(sp.emise);

  const [{ donors }, { certificates }] = await Promise.all([
    apiGet<{ donors: Donor[] }>("/coordination/donors"),
    apiGet<{ certificates: Certificate[] }>("/coordination/certificates"),
  ]);

  let periodError: string | null = null;
  if (donorId) {
    if (!ISO.test(from) || !ISO.test(to)) periodError = "Indiquez des dates valides.";
    else if (from > to) periodError = "La date de fin doit suivre la date de début.";
    else if (to > max) periodError = "La période ne peut pas dépasser aujourd'hui.";
  }
  const preview =
    donorId && !periodError && donors.some((d) => d.id === donorId)
      ? await apiGet<CertificatePreview>(
          `/coordination/certificates/preview?${new URLSearchParams({ donorId, from, to })}`,
        )
      : null;
  const issued = issuedId ? certificates.find((c) => c.id === issuedId) : undefined;

  return (
    <main id="contenu" className="flex flex-col gap-8 px-6 py-10 lg:px-12">
      <ScreenTitle title="Produire une attestation" />
      <div role="status" className="empty:hidden">
        {issued ? (
          <div className="flex flex-col gap-2 rounded-card bg-status-collecte-bg p-4 text-status-collecte sm:flex-row sm:items-center sm:justify-between">
            <p className="flex items-center gap-2 font-bold">
              <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
              Attestation {issued.number} émise pour {issued.donor.name}.
            </p>
            <a href={pdfHref(issued.id)} download className="font-bold underline">
              Télécharger le PDF
            </a>
          </div>
        ) : null}
      </div>

      <form
        method="get"
        aria-label="Choisir le commerce et la période"
        className="flex flex-col gap-4"
      >
        <div className="grid gap-4 lg:grid-cols-3">
          <div className="flex flex-col gap-2">
            <label htmlFor="donorId" className="font-bold">
              Commerce donateur
            </label>
            <select
              id="donorId"
              name="donorId"
              defaultValue={donorId}
              required
              className="min-h-14 rounded-full border-2 border-border bg-white px-6"
            >
              <option value="">Choisir un commerce</option>
              {donors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.city})
                </option>
              ))}
            </select>
          </div>
          {[
            { id: "from", label: "Du", value: from },
            { id: "to", label: "Au", value: to },
          ].map((f) => (
            <div key={f.id} className="flex flex-col gap-2">
              <label htmlFor={f.id} className="font-bold">
                {f.label}
              </label>
              <input
                id={f.id}
                name={f.id}
                type="date"
                defaultValue={f.value}
                max={max}
                required
                className="min-h-14 rounded-full border-2 border-border bg-white px-6"
              />
            </div>
          ))}
        </div>
        {periodError ? (
          <p role="alert" className="font-bold text-error">
            {periodError}
          </p>
        ) : null}
        <Button type="submit" variant="secondary" className="self-start">
          Voir les lots inclus
        </Button>
      </form>

      {preview ? (
        <section aria-labelledby="apercu" className="flex flex-col gap-4">
          <h2 id="apercu" className="text-title-22">
            Lots collectés sur la période
            <span className="block text-body font-normal text-muted">
              {preview.donor.name} · {formatPeriod(preview.from, preview.to)}
            </span>
          </h2>
          {preview.lines.length === 0 ? (
            <p className="rounded-card bg-white p-6 text-muted">
              Aucun lot collecté et non encore attesté pour ce commerce sur cette période.
            </p>
          ) : (
            <div className={TABLE.wrap}>
              <table className={TABLE.table}>
                <caption className="sr-only">Lots inclus dans l&apos;attestation</caption>
                <thead>
                  <tr>
                    <th scope="col" className={TABLE.th}>
                      Collecté le
                    </th>
                    <th scope="col" className={TABLE.th}>
                      Lot
                    </th>
                    <th scope="col" className={TABLE.th}>
                      Association
                    </th>
                    <th scope="col" className={`${TABLE.th} text-right`}>
                      Poids réel
                    </th>
                    <th scope="col" className={`${TABLE.th} text-right`}>
                      Valeur réelle
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {preview.lines.map((l) => (
                    <tr key={l.voucherId}>
                      <td className={TABLE.td}>
                        {new Intl.DateTimeFormat("fr-FR", {
                          timeZone: "Europe/Paris",
                          dateStyle: "short",
                        }).format(new Date(l.collectedAt))}
                      </td>
                      <td className={TABLE.td}>
                        {l.title}{" "}
                        <span className="text-caption text-muted">
                          ({CATEGORY_LABEL[l.category]})
                        </span>
                      </td>
                      <td className={TABLE.td}>{l.associationName}</td>
                      <td className={`${TABLE.td} text-right`}>
                        {l.weightKg.toLocaleString("fr-FR")} kg
                      </td>
                      <td className={`${TABLE.td} text-right`}>{euro(l.valueEur)}</td>
                    </tr>
                  ))}
                </tbody>
                <tfoot>
                  <tr className="font-bold">
                    <th scope="row" colSpan={3} className={TABLE.td}>
                      Total
                    </th>
                    <td className={`${TABLE.td} text-right`}>
                      {preview.weightKg.toLocaleString("fr-FR")} kg
                    </td>
                    <td className={`${TABLE.td} text-right`}>{euro(preview.valueEur)}</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
          <GenerateButton
            donorId={preview.donor.id}
            from={preview.from}
            to={preview.to}
            lotCount={preview.lines.length}
          />
        </section>
      ) : null}

      <section aria-labelledby="emises" className="flex flex-col gap-3">
        <h2 id="emises" className="text-title-22">
          Attestations émises
        </h2>
        {certificates.length === 0 ? (
          <p className="rounded-card bg-white p-6 text-muted">Aucune attestation émise.</p>
        ) : (
          certificates.map((c) => <CertificateCard key={c.id} certificate={c} showDonor />)
        )}
      </section>
    </main>
  );
}
