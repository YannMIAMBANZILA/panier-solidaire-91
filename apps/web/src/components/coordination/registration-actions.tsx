"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { apiErrorMessage, NETWORK_ERROR } from "@/lib/errors";

/** Valider ou refuser une demande (US-COORD-01). Le refus demande un motif, envoyé par e-mail. */
export function RegistrationActions({ id, structure }: { id: string; structure: string }) {
  const router = useRouter();
  const reasonId = useId();
  const [refusing, setRefusing] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function decide(action: "approve" | "reject") {
    if (action === "reject" && reason.trim().length < 10) {
      setError("Expliquez le motif du refus (10 caractères minimum).");
      document.getElementById(reasonId)?.focus();
      return;
    }
    setPending(true);
    setError(null);
    try {
      const res = await fetch(`/api/v1/coordination/registrations/${id}/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: action === "reject" ? JSON.stringify({ reason: reason.trim() }) : "{}",
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(apiErrorMessage(res, body, "Action impossible. Réessayez."));
        setPending(false);
        return;
      }
      router.replace(
        `/coordination/inscriptions?${action === "approve" ? "validee" : "refusee"}=${encodeURIComponent(structure)}`,
      );
      router.refresh();
    } catch {
      setError(NETWORK_ERROR);
      setPending(false);
    }
  }

  return (
    <div className="flex flex-col gap-3">
      {refusing ? (
        <div className="flex flex-col gap-2">
          <label htmlFor={reasonId} className="font-bold">
            Motif du refus, envoyé à la structure
          </label>
          <textarea
            id={reasonId}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={3}
            maxLength={500}
            aria-invalid={error ? true : undefined}
            className="rounded-[24px] border-2 border-border bg-white p-4 focus:outline-3 focus:outline-offset-2 focus:outline-focus"
          />
          <div className="flex flex-wrap gap-2">
            <Button variant="destructive" disabled={pending} onClick={() => decide("reject")}>
              Confirmer le refus
            </Button>
            <Button variant="ghost" disabled={pending} onClick={() => setRefusing(false)}>
              Annuler
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button className="min-w-28" disabled={pending} onClick={() => decide("approve")}>
            Valider<span className="sr-only"> {structure}</span>
          </Button>
          <Button
            variant="secondary"
            className="min-w-28"
            disabled={pending}
            onClick={() => setRefusing(true)}
          >
            Refuser<span className="sr-only"> {structure}</span>
          </Button>
        </div>
      )}
      <div role="alert" className="empty:hidden">
        {error ? <p className="font-bold text-error">{error}</p> : null}
      </div>
    </div>
  );
}
