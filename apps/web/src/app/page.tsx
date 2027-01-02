import Image from "next/image";
import { LotCard } from "@/components/lot-card";
import Link from "next/link";
import { LegalFooter } from "@/components/legal-footer";
import { buttonVariants } from "@/components/ui/button";
import { StatusBadge, type LotStatus } from "@/components/ui/status-badge";

const STATUSES: LotStatus[] = [
  "AVAILABLE",
  "RESERVED",
  "COLLECTED",
  "CANCELLED",
  "EXPIRED",
  "CERTIFIED",
];

const PROFILES = [
  {
    title: "Commerce donateur",
    text: "Déclarer un lot en moins d'une minute et suivre ses attestations.",
  },
  {
    title: "Association",
    text: "Voir les lots disponibles près de chez soi et réserver un créneau.",
  },
  { title: "Coordination", text: "Valider les inscriptions et piloter les flux du département." },
];

export default function Home() {
  return (
    <>
      <main id="contenu" className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 py-8">
        <header className="flex flex-col items-center gap-4 rounded-card bg-primary px-6 py-8 text-center text-white">
          <Image src="/brand/logo5-blanc-sur-vert.svg" alt="" width={120} height={120} priority />
          <h1 className="text-title-28">Le Panier Solidaire 91</h1>
          <p className="max-w-xl">
            Les invendus des commerces de l&apos;Essonne, collectés par les associations d&apos;aide
            alimentaire.
          </p>
          <Link href="/connexion" className={buttonVariants({ variant: "secondary" })}>
            Se connecter
          </Link>
        </header>

        <section aria-labelledby="profils" className="flex flex-col gap-4">
          <h2 id="profils" className="text-title-22">
            Trois profils, une seule plateforme
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {PROFILES.map((p) => (
              <li key={p.title} className="rounded-card bg-white p-6">
                <h3 className="text-title-22 text-primary">{p.title}</h3>
                <p className="mt-2 text-muted">{p.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="apercu" className="flex flex-col gap-4">
          <h2 id="apercu" className="text-title-22">
            Aperçu du design system
          </h2>
          <ul className="flex flex-wrap gap-2" aria-label="Statuts d'un lot">
            {STATUSES.map((s) => (
              <li key={s}>
                <StatusBadge status={s} />
              </li>
            ))}
          </ul>
          <div className="grid gap-4 sm:grid-cols-2">
            <LotCard
              title="Yaourts et fromages frais"
              donor="Supérette Les Halles · Évry-Courcouronnes"
              category="FRESH"
              weightKg={12}
              pickup="Aujourd'hui 14 h – 18 h"
              status="AVAILABLE"
              urgent="À collecter avant 18 h"
            />
            <LotCard
              title="Pâtes et conserves"
              donor="Supérette Les Halles · Évry-Courcouronnes"
              category="DRY"
              weightKg={20}
              pickup="Demain 9 h – 12 h"
              status="RESERVED"
            />
          </div>
        </section>
      </main>
      <LegalFooter />
    </>
  );
}
