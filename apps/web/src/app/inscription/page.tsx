import type { Metadata } from "next";
import { RegistrationForm } from "@/components/auth/registration-form";
import { PageHeader } from "@/components/page-header";
import { LegalFooter } from "@/components/legal-footer";

export const metadata: Metadata = { title: "Demande d'inscription" };

/** E-AUTH-03 · Demande d'inscription (US-AUTH-02). */
export default function InscriptionPage() {
  return (
    <>
      <PageHeader title="Demande d'inscription" backHref="/connexion" />
      <main id="contenu" className="mx-auto w-full max-w-xl px-4 py-6">
        <RegistrationForm />
      </main>
      <LegalFooter />
    </>
  );
}
