"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { CATEGORY_LABEL, euro, type Reservation } from "@/lib/lots";
import { apiErrorMessage, NETWORK_ERROR } from "@/lib/errors";

type Errors = { code?: string; weightKg?: string; marketValueEur?: string; form?: string };

const toNumber = (v: string) => Number(v.replace(",", ".").trim());

/**
 * Formulaire E-ASSO-06 / 07 : récapitulatif du lot, code de retrait donné par le commerçant,
 * poids et valeur réels modifiables en cas d'écart (US-ASSO-03).
 */
export function CollectForm({ reservation }: { reservation: Reservation }) {
  const router = useRouter();
  const { lot } = reservation;
  const [code, setCode] = useState("");
  const [weight, setWeight] = useState(String(lot.weightKg).replace(".", ","));
  const [value, setValue] = useState(String(lot.marketValueEur).replace(".", ","));
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    const next: Errors = {};
    const digits = code.replace(/\s/g, "");
    if (!/^\d{6}$/.test(digits)) next.code = "Saisissez les 6 chiffres affichés chez le commerçant";
    const weightKg = toNumber(weight);
    if (!(weightKg > 0)) next.weightKg = "Indiquez un poids supérieur à 0";
    const marketValueEur = toNumber(value);
    if (!(marketValueEur >= 0)) next.marketValueEur = "Indiquez une valeur positive ou nulle";
    setErrors(next);
    if (Object.keys(next).length) return;

    setPending(true);
    try {
      const res = await fetch(`/api/v1/lots/${lot.id}/collect`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: digits, weightKg, marketValueEur }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields = body.fields ?? {};
        setErrors({
          code: res.status === 422 ? body.message : fields.code?.[0],
          weightKg: fields.weightKg?.[0],
          marketValueEur: fields.marketValueEur?.[0],
          form:
            res.status === 422 || res.status === 400
              ? undefined
              : apiErrorMessage(res, body, "Confirmation impossible. Réessayez."),
        });
        setPending(false);
        return;
      }
      router.push(`/association/reservations/${reservation.id}?collecte=1`);
      router.refresh();
    } catch {
      setErrors({ form: NETWORK_ERROR });
      setPending(false);
    }
  }

  return (
    <form method="post" noValidate onSubmit={submit} className="flex flex-col gap-4">
      <section aria-labelledby="recap" className="flex flex-col gap-1 rounded-card bg-white p-6">
        <h2 id="recap" className="font-heading text-title-22">
          {lot.title}
        </h2>
        <p className="text-muted">
          {lot.donor.name} · {CATEGORY_LABEL[lot.category]} · bon {reservation.code}
        </p>
        <p className="text-caption text-muted">
          Déclaré : ≈ {lot.weightKg.toLocaleString("fr-FR")} kg · {euro(lot.marketValueEur)}
        </p>
      </section>

      <div role="alert" className="empty:hidden">
        {errors.form ? (
          <p className="rounded-card border-2 border-error bg-white p-4 font-bold text-error">
            {errors.form}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-4 rounded-card bg-white p-6">
        <Field
          id="code"
          label="Code de retrait"
          hint="6 chiffres, affichés sur l'écran « Mes lots » du commerçant"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          error={errors.code}
          className="tracking-widest"
        />
        <Field
          id="weightKg"
          label="Poids réel (kg)"
          hint="Corrigez-le si la pesée diffère de la déclaration"
          inputMode="decimal"
          value={weight}
          onChange={(e) => setWeight(e.target.value)}
          error={errors.weightKg}
        />
        <Field
          id="marketValueEur"
          label="Valeur réelle (€)"
          hint="Sert à l'attestation de don du commerce"
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          error={errors.marketValueEur}
        />
      </div>

      <Button type="submit" block disabled={pending}>
        {pending ? "Confirmation…" : "Confirmer la collecte"}
      </Button>
    </form>
  );
}
