import type { Metadata } from "next";
import { CircleCheck } from "lucide-react";
import { RegistrationActions } from "@/components/coordination/registration-actions";
import { PageHeader } from "@/components/page-header";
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
    <>
      <PageHeader title="Inscriptions à valider" backHref="/coordination" />
      <main id="contenu" className="mx-auto flex w-full max-w-5xl flex-col gap-6 px-4 py-6">
        <div role="status" className="empty:hidden">
          {done ? (
            <p className="flex items-center gap-2 rounded-card bg-status-collecte-bg p-4 font-bold text-status-collecte">
              <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
              {done}
            </p>
          ) : null}
        </div>

        <h2 className="text-title-22">
          {registrations.length === 0
            ? "Aucune demande en attente"
            : `${registrations.length} demande${registrations.length > 1 ? "s" : ""} en attente`}
        </h2>

        {registrations.map((r) => {
          const org = r.organization;
          const isAsso = r.role === "ASSOCIATION";
          return (
            <article
              key={r.id}
              aria-labelledby={`demande-${r.id}`}
              className="flex flex-col gap-4 rounded-card bg-white p-6 md:flex-row md:justify-between"
            >
              <div className="flex flex-col gap-2">
                <h3 id={`demande-${r.id}`} className="text-title-22">
                  {org?.name ?? "Structure inconnue"}
                </h3>
                <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1">
                  <dt className="text-muted">Profil</dt>
                  <dd>{isAsso ? "Association" : "Commerce"}</dd>
                  <dt className="text-muted">{isAsso ? "RNA" : "SIRET"}</dt>
                  <dd className="font-bold">
                    {isAsso ? org?.rnaNumber : org?.siret ? formatSiret(org.siret) : "—"}
                  </dd>
                  {isAsso ? (
                    <>
                      <dt className="text-muted">Équipement</dt>
                      <dd>
                        {org?.hasColdVehicle ? "Véhicule frigorifique" : "Véhicule sans froid"}
                      </dd>
                    </>
                  ) : null}
                  <dt className="text-muted">Adresse</dt>
                  <dd>
                    {org?.address}, {org?.postalCode} {org?.city}
                  </dd>
                  <dt className="text-muted">Contact</dt>
                  <dd>
                    {r.firstName} {r.lastName} · {r.email}
                    {org?.phone ? ` · ${org.phone}` : ""}
                  </dd>
                  <dt className="text-muted">Reçue le</dt>
                  <dd>{receivedOn(r.createdAt)}</dd>
                </dl>
              </div>
              <div className="md:w-80">
                <RegistrationActions id={r.id} structure={org?.name ?? "cette structure"} />
              </div>
            </article>
          );
        })}

        <p className="text-muted">
          Avant de valider, vérifiez le SIRET sur annuaire-entreprises.data.gouv.fr ou le numéro RNA
          sur le Journal officiel des associations. Un refus demande un motif, envoyé par e-mail.
        </p>
      </main>
    </>
  );
}
