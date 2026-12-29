import type { Metadata } from "next";
import { NewLotWizard } from "@/components/commerce/new-lot-wizard";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Nouveau lot" };

/** E-COM-02 à E-COM-04 · Déclarer un lot (US-COM-01). */
export default function NouveauLotPage() {
  return (
    <>
      <PageHeader title="Nouveau lot" backHref="/commerce" />
      <main id="contenu" className="flex flex-1 flex-col">
        <NewLotWizard />
      </main>
    </>
  );
}
