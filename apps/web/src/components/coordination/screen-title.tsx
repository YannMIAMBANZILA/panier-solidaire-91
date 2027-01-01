import Link from "next/link";
import { Undo2 } from "lucide-react";

/** Titre d'un écran coordination, dans la zone de contenu (retour éventuel en cercle de 48 px). */
export function ScreenTitle({ title, backHref }: { title: string; backHref?: string }) {
  return (
    <div className="flex items-center gap-4">
      {backHref ? (
        <Link
          href={backHref}
          className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border-2 border-border text-primary hover:bg-white"
        >
          <Undo2 aria-hidden="true" className="size-6" />
          <span className="sr-only">Retour</span>
        </Link>
      ) : null}
      <h1 className="font-heading text-[32px] leading-10">{title}</h1>
    </div>
  );
}

/** Carte d'indicateur (KPI) : libellé au-dessus, valeur en grand. */
export function KpiCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-1 rounded-card bg-white px-6 py-5">
      <span className="text-muted">{label}</span>
      <span className="font-heading text-[32px] leading-10">{children}</span>
    </div>
  );
}

/** Classes communes des tableaux arrondis en haut (maquettes v2). */
export const TABLE = {
  // relative : sinon les textes sr-only (position absolue) des cellules sortent du conteneur
  // défilant et élargissent toute la page (RGAA 10.11, reflow à 320 px).
  wrap: "relative overflow-x-auto rounded-card bg-white",
  table: "w-full text-left",
  th: "bg-line px-6 py-4 font-bold",
  td: "border-t border-line px-6 py-4 align-middle",
};

/**
 * Champs des filtres coordination. w-full + min-w-0 : un select ou un champ date garde sinon sa
 * largeur intrinsèque et déborde à 320 px. focus: (et pas seulement focus-visible) car Chrome
 * n'applique pas :focus-visible aux champs date atteints au clavier (RGAA 10.7).
 */
export const FIELD =
  "min-h-14 w-full min-w-0 rounded-full border-2 border-border bg-white px-6 focus:outline-3 focus:outline-offset-2 focus:outline-focus";
