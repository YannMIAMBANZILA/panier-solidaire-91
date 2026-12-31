"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { apiErrorMessage, NETWORK_ERROR } from "@/lib/errors";

/** « Générer l'attestation » (US-COORD-02) : document non modifiable une fois émis. */
export function GenerateButton({
  donorId,
  from,
  to,
  lotCount,
}: {
  donorId: string;
  from: string;
  to: string;
  lotCount: number;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setPending(true);
    setError(null);
    try {
      const res = await fetch("/api/v1/coordination/certificates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ donorId, from, to }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(apiErrorMessage(res, body, "Génération impossible. Réessayez."));
        setPending(false);
        return;
      }
      router.push(`/coordination/attestations?emise=${body.certificate.id}`);
      router.refresh();
    } catch {
      setError(NETWORK_ERROR);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <div role="alert" className="empty:hidden">
        {error ? <p className="font-bold text-error">{error}</p> : null}
      </div>
      <Button onClick={generate} disabled={pending || lotCount === 0}>
        {pending
          ? "Génération…"
          : `Générer l'attestation (${lotCount} lot${lotCount > 1 ? "s" : ""})`}
      </Button>
      <p className="text-caption text-muted">
        Les lots passent au statut « Attesté » et l&apos;attestation ne peut plus être modifiée.
      </p>
    </div>
  );
}
