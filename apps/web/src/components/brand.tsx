import Image from "next/image";
import { cn } from "@/lib/utils";

/**
 * Logo + nom avec la pastille ronde « 91 » (maquette E-AUTH-01).
 * Pastille en corail foncé : le blanc sur le corail d'aplat ne donnait que 4,3:1 (audit RGAA 3.2).
 */
export function Brand({ size = 120, className }: { size?: number; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center gap-4 text-center", className)}>
      <Image src="/brand/logo5-couleur.svg" alt="" width={size} height={size} priority />
      <p className="font-heading text-title-28">
        Le Panier
        <br />
        Solidaire{" "}
        <span className="inline-flex size-9 items-center justify-center rounded-full bg-coral-text align-middle text-lg text-white">
          91
        </span>
      </p>
    </div>
  );
}
