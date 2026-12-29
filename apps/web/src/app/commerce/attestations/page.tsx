import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Mes attestations" };

/** E-COM-06 · Mes attestations : contenu livré avec PS91-25 (sprint 2). */
export default function AttestationsPage() {
  return (
    <>
      <PageHeader title="Mes attestations" />
      <main id="contenu" className="px-4 py-6">
        <p className="rounded-card bg-white p-6 text-muted">
          Vos attestations de don apparaîtront ici dès qu&apos;une collecte aura été confirmée.
        </p>
      </main>
    </>
  );
}
