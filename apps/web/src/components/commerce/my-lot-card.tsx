"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiErrorMessage } from "@/lib/errors";
import {
  CATEGORY_LABEL,
  euro,
  formatHour,
  formatPickupCode,
  formatSlot,
  type Lot,
} from "@/lib/lots";

function subtitle(lot: Lot): string {
  if (lot.voucher && lot.status === "RESERVED") {
    return `${lot.voucher.association.name} · retrait ${formatSlot(lot.pickupStart, lot.pickupEnd)}`;
  }
  if (lot.voucher && lot.status === "COLLECTED") {
    const kg = lot.voucher.collectedWeightKg;
    const real =
      kg !== null && kg !== lot.weightKg ? ` · ${kg.toLocaleString("fr-FR")} kg pesés` : "";
    return `Collecté par ${lot.voucher.association.name}${real}`;
  }
  if (lot.status === "AVAILABLE") {
    return `Publié à ${formatHour(lot.createdAt)} · en attente d'une association`;
  }
  return `Retrait prévu ${formatSlot(lot.pickupStart, lot.pickupEnd)}`;
}

/** Carte « Mes lots du jour » (E-COM-01) avec annulation d'un lot non réservé (US-COM-02). */
export function MyLotCard({ lot }: { lot: Lot }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function cancel() {
    setPending(true);
    setError(null);
    const res = await fetch(`/api/v1/lots/${lot.id}/cancel`, { method: "POST" });
    setPending(false);
    if (!res.ok) {
      const body = await res.json().catch(() => ({}));
      setError(apiErrorMessage(res, body, "Annulation impossible."));
      setConfirming(false);
      return;
    }
    router.refresh();
  }

  return (
    <article className="flex flex-col gap-2 rounded-card bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-heading text-title-22">{lot.title}</h3>
        <StatusBadge status={lot.status} />
      </div>
      <p className="text-muted">{subtitle(lot)}</p>
      <p className="text-caption text-muted">
        {CATEGORY_LABEL[lot.category]} · ≈ {lot.weightKg.toLocaleString("fr-FR")} kg ·{" "}
        {euro(lot.marketValueEur)}
      </p>
      {lot.voucher && lot.status === "RESERVED" ? (
        <div className="mt-2 flex flex-col items-center gap-1 rounded-card bg-bg p-4 text-center">
          <p className="font-bold">Code de retrait à donner au bénévole</p>
          <p className="font-heading text-[2rem] leading-tight tracking-widest">
            {formatPickupCode(lot.voucher.pickupCode)}
          </p>
          <p className="text-caption text-muted">Il le saisit pour confirmer la collecte.</p>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="font-bold text-error">
          {error}
        </p>
      ) : null}
      {lot.status === "AVAILABLE" ? (
        confirming ? (
          <div
            role="group"
            aria-label="Confirmer l'annulation"
            className="mt-2 flex flex-col gap-2 sm:flex-row"
          >
            <Button variant="destructive" onClick={cancel} disabled={pending} autoFocus>
              {pending ? "Annulation…" : "Oui, annuler ce lot"}
            </Button>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Non, le garder
            </Button>
          </div>
        ) : (
          <Button variant="ghost" className="self-start px-0" onClick={() => setConfirming(true)}>
            Annuler ce lot<span className="sr-only"> : {lot.title}</span>
          </Button>
        )
      ) : null}
    </article>
  );
}
