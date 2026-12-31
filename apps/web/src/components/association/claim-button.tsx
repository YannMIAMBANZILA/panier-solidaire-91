"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiErrorMessage, NETWORK_ERROR } from "@/lib/errors";

/** Bouton « Réserver ce lot » (US-ASSO-02) : 409 si une autre structure a été plus rapide. */
export function ClaimButton({ lotId, title }: { lotId: string; title: string }) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function claim() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/lots/${lotId}/claim`, { method: "POST" });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(apiErrorMessage(res, body, "Réservation impossible. Réessayez."));
        setPending(false);
        return;
      }
      router.push(`/association/reservations/${body.reservation.id}?nouvelle=1`);
    } catch {
      setError(NETWORK_ERROR);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div role="alert" className="empty:hidden">
        {error ? (
          <div className="flex flex-col gap-2 rounded-card border-2 border-error bg-white p-4">
            <p className="font-bold text-error">{error}</p>
            <Link href="/association" className="font-bold text-primary underline">
              Voir les autres lots disponibles
            </Link>
          </div>
        ) : null}
      </div>
      {error ? null : (
        <Button onClick={claim} disabled={pending} className="w-full">
          {pending ? "Réservation…" : "Réserver ce lot"}
          <span className="sr-only"> : {title}</span>
        </Button>
      )}
    </div>
  );
}
