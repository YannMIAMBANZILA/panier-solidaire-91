import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Mot de passe oublié" };

/** E-AUTH-02 · Mot de passe oublié (US-AUTH-04). */
export default function MotDePasseOubliePage() {
  return (
    <>
      <PageHeader title="Mot de passe oublié" backHref="/connexion" />
      <main id="contenu" className="mx-auto flex w-full max-w-xl flex-1 flex-col px-4 pt-6">
        <ForgotPasswordForm />
      </main>
    </>
  );
}
