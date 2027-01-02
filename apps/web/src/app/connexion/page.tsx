import type { Metadata } from "next";
import { Brand } from "@/components/brand";
import { LoginForm } from "@/components/auth/login-form";
import { LegalFooter } from "@/components/legal-footer";

export const metadata: Metadata = { title: "Connexion" };

/** E-AUTH-01 · Connexion (US-AUTH-01). */
export default async function ConnexionPage({ searchParams }: PageProps<"/connexion">) {
  const { suite, session } = await searchParams;
  return (
    <>
      <main
        id="contenu"
        className="mx-auto flex w-full max-w-md flex-1 flex-col items-center gap-6 px-6 py-10"
      >
        <h1 className="sr-only">Connexion au Panier Solidaire 91</h1>
        <Brand />
        <p className="text-center text-muted">
          Ensemble contre le gaspillage alimentaire en Essonne
        </p>
        <LoginForm
          next={typeof suite === "string" ? suite : null}
          notice={
            session === "invalide"
              ? "Votre session a expiré ou n'est plus valide. Reconnectez-vous."
              : null
          }
        />
      </main>
      <LegalFooter />
    </>
  );
}
