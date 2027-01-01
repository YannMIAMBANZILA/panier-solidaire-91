import type { Metadata } from "next";
import { CircleCheck } from "lucide-react";
import { RegistrationActions } from "@/components/coordination/registration-actions";
import { ScreenTitle, TABLE } from "@/components/coordination/screen-title";
import { apiGet } from "@/lib/api";
import { formatSiret, type Registration } from "@/lib/registrations";

export const metadata: Metadata = { title: "Inscriptions à valider" };

const receivedOn = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "short" }).format(
    new Date(iso),
  );

/** E-COORD-01 · Inscriptions à valider (US-COORD-01). */
export default async function InscriptionsPage({
  searchParams,
}: PageProps<"/coordination/inscriptions">) {
  const sp = await searchParams;
  const done =
    typeof sp.validee === "string"
      ? `Inscription de ${sp.validee} validée : la structure peut se connecter.`
      : typeof sp.refusee === "string"
        ? `Demande de ${sp.refusee} refusée : le motif lui a été envoyé.`
        : null;
  const { registrations } = await apiGet<{ registrations: Registration[] }>(
    "/coordination/registrations",
  );

  return (
    <main id="contenu" className="flex flex-col gap-8 px-6 py-10 lg:px-12">
      <ScreenTitle title="Inscriptions à valider" />
      <div role="status" className="empty:hidden">
        {done ? (
          <p className="flex items-center gap-2 rounded-card bg-status-collecte-bg p-4 font-bold text-status-collecte">
            <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
            {done}
          </p>
        ) : null}
      </div>

      <section aria-labelledby="demandes" className="flex flex-col gap-4">
        <h2 id="demandes" className="text-title-22">
          {registrations.length === 0
            ? "Aucune demande en attente"
            : `${registrations.length} demande${registrations.length > 1 ? "s" : ""} en attente`}
        </h2>
        {registrations.length > 0 ? (
          <div className={TABLE.wrap}>
            <table className={`${TABLE.table} min-w-[760px]`}>
              <caption className="sr-only">Demandes d&apos;inscription à instruire</caption>
              <thead>
                <tr>
                  {["Structure", "Profil", "Équipement déclaré", "Reçue le", "Actions"].map((h) => (
                    <th key={h} scope="col" className={TABLE.th}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {registrations.map((r) => {
                  const org = r.organization;
                  const isAsso = r.role === "ASSOCIATION";
                  const id = isAsso ? org?.rnaNumber : org?.siret ? formatSiret(org.siret) : null;
                  return (
                    <tr key={r.id}>
                      <th scope="row" className={`${TABLE.td} font-normal`}>
                        {org?.name ?? "Structure inconnue"}
                        <span className="block text-caption text-muted">
                          {isAsso ? "RNA" : "SIRET"} {id ?? "—"} · {org?.postalCode} {org?.city}
                        </span>
                        <span className="block text-caption text-muted">
                          {r.firstName} {r.lastName} · {r.email}
                          {org?.phone ? ` · ${org.phone}` : ""}
                        </span>
                      </th>
                      <td className={TABLE.td}>{isAsso ? "Association" : "Commerce"}</td>
                      <td className={TABLE.td}>
                        {isAsso
                          ? org?.hasColdVehicle
                            ? "Véhicule frigorifique"
                            : "Véhicule sans froid"
                          : "—"}
                      </td>
                      <td className={TABLE.td}>{receivedOn(r.createdAt)}</td>
                      <td className={`${TABLE.td} whitespace-nowrap`}>
                        <RegistrationActions id={r.id} structure={org?.name ?? "cette structure"} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : null}
        <p className="text-muted">
          Un refus demande un motif, envoyé par e-mail à la structure. Avant de valider, vérifiez le
          SIRET sur annuaire-entreprises.data.gouv.fr ou le RNA au Journal officiel des
          associations.
        </p>
      </section>
    </main>
  );
}
