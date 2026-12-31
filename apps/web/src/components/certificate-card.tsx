import { Download, FileText } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { formatPeriod, pdfHref, type Certificate } from "@/lib/certificates";
import { euro } from "@/lib/lots";

/** Carte d'attestation (E-COM-07, E-COORD-03) avec téléchargement du PDF. */
export function CertificateCard({
  certificate: c,
  showDonor = false,
}: {
  certificate: Certificate;
  showDonor?: boolean;
}) {
  return (
    <article className="flex flex-col gap-3 rounded-card bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
      <div className="flex items-start gap-3">
        <FileText aria-hidden="true" className="mt-1 size-6 shrink-0 text-primary" />
        <div className="flex flex-col gap-1">
          <h3 className="font-heading text-title-22">
            {showDonor ? `${c.donor.name} · ` : ""}
            {c.number}
          </h3>
          <p className="text-muted">Dons {formatPeriod(c.periodStart, c.periodEnd)}</p>
          <p className="text-caption text-muted">
            {c.lotCount} lot{c.lotCount > 1 ? "s" : ""} · {c.weightKg.toLocaleString("fr-FR")} kg ·{" "}
            {euro(c.valueEur)}
          </p>
        </div>
      </div>
      <a href={pdfHref(c.id)} download className={buttonVariants({ variant: "secondary" })}>
        <Download aria-hidden="true" className="size-5" />
        Télécharger le PDF<span className="sr-only"> de l&apos;attestation {c.number}</span>
      </a>
    </article>
  );
}
