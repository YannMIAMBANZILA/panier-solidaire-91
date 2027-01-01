"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { ChoiceChips } from "@/components/ui/choice-chips";
import { Field } from "@/components/ui/field";
import { apiErrorMessage } from "@/lib/errors";
import {
  CATEGORY_LABEL,
  SUGGESTED_EUR_PER_KG,
  euro,
  formatExpiration,
  formatSlot,
  type FoodCategory,
} from "@/lib/lots";

type Step = 1 | 2 | 3;
type Errors = Partial<Record<string, string>>;
type SlotChoice = "tonight" | "tomorrow" | "custom";

const SUGGESTIONS = ["Pain, baguettes", "Viennoiseries", "Sandwichs", "Fruits et légumes"];

/** Date locale AAAA-MM-JJ (le navigateur est à l'heure de Paris pour nos utilisateurs). */
function localDate(d: Date) {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
function at(dayOffset: number, hour: number) {
  const d = new Date();
  d.setDate(d.getDate() + dayOffset);
  d.setHours(hour, 0, 0, 0);
  return d;
}

/** Parcours de déclaration en 3 écrans : E-COM-02 « Quoi », E-COM-03 « Combien », E-COM-04 « Quand ». */
export function NewLotWizard() {
  const router = useRouter();
  const headingRef = useRef<HTMLHeadingElement>(null);
  const [step, setStep] = useState<Step>(1);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);

  const [category, setCategory] = useState<FoodCategory | null>(null);
  const [title, setTitle] = useState("");
  const [weight, setWeight] = useState(5);
  const [value, setValue] = useState<string>("");
  const [valueTouched, setValueTouched] = useState(false);
  const [expirationType, setExpirationType] = useState<"DLC" | "DDM">("DLC");
  const [expirationDate, setExpirationDate] = useState(() => localDate(at(1, 12)));
  const [slot, setSlot] = useState<SlotChoice | null>(null);
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const tonightAvailable = new Date().getHours() < 19;
  const slotOptions = useMemo(
    () =>
      [
        tonightAvailable ? { value: "tonight" as const, label: "Ce soir 19 h – 20 h" } : null,
        { value: "tomorrow" as const, label: "Demain 9 h – 11 h" },
        { value: "custom" as const, label: "Autre créneau" },
      ].filter((o): o is { value: SlotChoice; label: string } => o !== null),
    [tonightAvailable],
  );

  // Valeur proposée à partir du poids et de la catégorie, tant que l'utilisateur ne l'a pas saisie.
  const suggested = category ? Math.round(weight * SUGGESTED_EUR_PER_KG[category]) : null;
  const effectiveValue = valueTouched ? value : suggested !== null ? String(suggested) : "";

  // À chaque étape, le focus va au titre : le lecteur d'écran annonce le nouvel écran.
  useEffect(() => {
    headingRef.current?.focus();
  }, [step]);

  function pickupRange(): { start: Date; end: Date } | null {
    if (slot === "tonight") return { start: at(0, 19), end: at(0, 20) };
    if (slot === "tomorrow") return { start: at(1, 9), end: at(1, 11) };
    if (slot === "custom" && customStart && customEnd) {
      return { start: new Date(customStart), end: new Date(customEnd) };
    }
    return null;
  }

  function validate(s: Step): Errors {
    const e: Errors = {};
    if (s === 1) {
      if (!category) e.category = "Choisissez une catégorie.";
      if (title.trim().length < 2) e.title = "Décrivez le lot (ex. « Pain, baguettes »).";
    }
    if (s === 2) {
      if (!(weight > 0)) e.weightKg = "Le poids doit être supérieur à 0.";
      if (!(Number(effectiveValue.replace(",", ".")) > 0))
        e.marketValueEur = "Indiquez une valeur supérieure à 0 €.";
      if (!expirationDate) e.expirationDate = "Indiquez la date limite.";
      else if (expirationDate < localDate(new Date()))
        e.expirationDate = "La date limite est déjà passée.";
    }
    if (s === 3) {
      const range = pickupRange();
      if (!slot) e.slot = "Choisissez un créneau de retrait.";
      else if (!range) e.pickupEnd = "Indiquez le début et la fin du créneau.";
      else if (range.end <= range.start) e.pickupEnd = "La fin doit être après le début.";
      else if (range.end <= new Date()) e.pickupEnd = "Ce créneau est déjà passé.";
    }
    return e;
  }

  function next() {
    const e = validate(step);
    setErrors(e);
    if (Object.keys(e).length === 0) setStep((s) => (s < 3 ? ((s + 1) as Step) : s));
  }

  async function publish() {
    const e = validate(3);
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    const range = pickupRange()!;
    setPending(true);
    try {
      const res = await fetch("/api/v1/lots", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          category,
          title: title.trim(),
          weightKg: weight,
          marketValueEur: Number(effectiveValue.replace(",", ".")),
          expirationType,
          expirationDate,
          pickupStart: range.start.toISOString(),
          pickupEnd: range.end.toISOString(),
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields: Record<string, string[]> = body.fields ?? {};
        const serverErrors: Errors = {
          form: apiErrorMessage(res, body, "Publication impossible."),
        };
        for (const [k, v] of Object.entries(fields)) serverErrors[k] = v[0];
        setErrors(serverErrors);
        if (fields.title || fields.category) setStep(1);
        else if (fields.weightKg || fields.marketValueEur || fields.expirationDate) setStep(2);
        return;
      }
      router.push("/commerce?publie=1");
      router.refresh();
    } catch {
      setErrors({ form: "Serveur injoignable. Vos saisies sont conservées : réessayez." });
    } finally {
      setPending(false);
    }
  }

  const range = pickupRange();
  const headings: Record<Step, string> = {
    1: "Quelle catégorie ?",
    2: "Combien ?",
    3: "Créneau de retrait",
  };

  return (
    <>
      {/* Un seul retour (choix de Yann après test) : la flèche revient d'une étape, et ne
          quitte l'assistant qu'à l'étape 1. Pas de bouton « Précédent » en bas d'écran. */}
      {step > 1 ? (
        <PageHeader
          title="Nouveau lot"
          onBack={() => setStep((s) => (s - 1) as Step)}
          backLabel={`Revenir à l'étape ${step - 1}`}
        />
      ) : (
        <PageHeader
          title="Nouveau lot"
          backHref="/commerce"
          backLabel="Quitter et revenir à l'accueil"
        />
      )}
      <main id="contenu" className="flex flex-1 flex-col">
        <div className="flex flex-1 flex-col gap-6 px-4 pt-6">
          <div>
            <p className="text-caption text-muted" id="etape">
              Étape {step} sur 3
            </p>
            <div aria-hidden="true" className="mt-2 h-2 rounded-full bg-[#D5E0DF]">
              <div
                className="h-2 rounded-full bg-teal transition-[width]"
                style={{ width: `${(step / 3) * 100}%` }}
              />
            </div>
          </div>

          <h2 ref={headingRef} tabIndex={-1} className="sr-only focus:outline-none">
            Étape {step} sur 3 : {headings[step]}
          </h2>

          <div role="alert" className="empty:hidden">
            {errors.form ? (
              <p className="rounded-card border-2 border-error bg-white p-4 font-bold text-error">
                {errors.form}
              </p>
            ) : null}
          </div>

          {step === 1 ? (
            <>
              <ChoiceChips
                name="category"
                legend={headings[1]}
                value={category}
                onChange={setCategory}
                error={errors.category}
                options={[
                  { value: "DRY", label: "Sec", icon: "🥖" },
                  { value: "FRESH", label: "Frais", icon: "🧀" },
                  { value: "FROZEN", label: "Surgelé", icon: "❄️" },
                ]}
              />
              <Field
                id="title"
                label="Nature du lot"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                error={errors.title}
                maxLength={120}
                autoComplete="off"
              />
              <div className="-mt-3 flex flex-wrap items-center gap-2">
                <span className="text-caption text-muted">Suggestions :</span>
                {SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setTitle(s)}
                    className="min-h-10 rounded-full border border-border bg-white px-3 text-caption hover:bg-bg"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </>
          ) : null}

          {step === 2 ? (
            <>
              <p className="font-heading text-title-22">{headings[2]}</p>
              <div className="flex flex-col gap-2">
                <label htmlFor="weight" className="font-bold">
                  Poids estimé (kg)
                </label>
                <div className="flex min-h-16 items-center justify-between rounded-full border-2 border-border bg-white p-1">
                  <button
                    type="button"
                    onClick={() => setWeight((w) => Math.max(0.5, Math.round((w - 0.5) * 2) / 2))}
                    className="inline-flex size-12 items-center justify-center rounded-full bg-[#E3F0EE] text-primary"
                  >
                    <Minus aria-hidden="true" className="size-5" />
                    <span className="sr-only">Retirer 0,5 kg</span>
                  </button>
                  <input
                    id="weight"
                    type="number"
                    inputMode="decimal"
                    min={0.5}
                    step={0.5}
                    value={weight}
                    onChange={(e) => setWeight(Number(e.target.value))}
                    aria-invalid={errors.weightKg ? true : undefined}
                    className="w-24 bg-transparent text-center text-title-22 font-bold outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setWeight((w) => Math.round((w + 0.5) * 2) / 2)}
                    className="inline-flex size-12 items-center justify-center rounded-full bg-[#E3F0EE] text-primary"
                  >
                    <Plus aria-hidden="true" className="size-5" />
                    <span className="sr-only">Ajouter 0,5 kg</span>
                  </button>
                </div>
                {errors.weightKg ? (
                  <p className="font-bold text-error">⚠ {errors.weightKg}</p>
                ) : null}
              </div>
              <Field
                id="value"
                label="Valeur estimée (€ HT)"
                hint="Proposée à partir du poids et de la catégorie, modifiable."
                inputMode="decimal"
                value={effectiveValue}
                onChange={(e) => {
                  setValueTouched(true);
                  setValue(e.target.value);
                }}
                error={errors.marketValueEur}
              />
              <ChoiceChips
                name="expirationType"
                legend="Type de date limite"
                value={expirationType}
                onChange={setExpirationType}
                options={[
                  { value: "DLC", label: "DLC (à consommer jusqu'au)" },
                  { value: "DDM", label: "DDM (de préférence avant)" },
                ]}
              />
              <Field
                id="expirationDate"
                type="date"
                label={`Date limite (${expirationType})`}
                value={expirationDate}
                min={localDate(new Date())}
                onChange={(e) => setExpirationDate(e.target.value)}
                error={errors.expirationDate}
              />
            </>
          ) : null}

          {step === 3 ? (
            <>
              <ChoiceChips
                name="slot"
                legend={headings[3]}
                value={slot}
                onChange={setSlot}
                error={errors.slot}
                options={slotOptions}
              />
              {slot === "custom" ? (
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field
                    id="pickupStart"
                    type="datetime-local"
                    label="Début du retrait"
                    value={customStart}
                    onChange={(e) => setCustomStart(e.target.value)}
                  />
                  <Field
                    id="pickupEnd"
                    type="datetime-local"
                    label="Fin du retrait"
                    value={customEnd}
                    onChange={(e) => setCustomEnd(e.target.value)}
                    error={errors.pickupEnd}
                  />
                </div>
              ) : errors.pickupEnd ? (
                <p className="font-bold text-error">⚠ {errors.pickupEnd}</p>
              ) : null}

              <section aria-labelledby="recap" className="rounded-card bg-white p-6 shadow-sm">
                <h3 id="recap" className="mb-3 font-bold">
                  Récapitulatif
                </h3>
                <dl className="grid grid-cols-[auto_1fr_auto] items-center gap-x-4 gap-y-3">
                  <dt className="text-muted">Lot</dt>
                  <dd className="font-bold">
                    {title}{" "}
                    <span className="ml-1 rounded-full border-2 border-muted px-2 text-caption">
                      {category ? CATEGORY_LABEL[category] : ""}
                    </span>
                  </dd>
                  <dd>
                    <button
                      type="button"
                      onClick={() => setStep(1)}
                      className="font-bold text-primary underline"
                    >
                      Modifier<span className="sr-only"> le lot</span>
                    </button>
                  </dd>
                  <dt className="text-muted">Quantité</dt>
                  <dd className="font-bold">
                    ≈ {weight.toLocaleString("fr-FR")} kg ·{" "}
                    {euro(Number(effectiveValue.replace(",", ".")) || 0)}
                  </dd>
                  <dd>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="font-bold text-primary underline"
                    >
                      Modifier<span className="sr-only"> la quantité</span>
                    </button>
                  </dd>
                  <dt className="text-muted">{expirationType}</dt>
                  <dd className="font-bold">{formatExpiration(expirationDate)}</dd>
                  <dd>
                    <button
                      type="button"
                      onClick={() => setStep(2)}
                      className="font-bold text-primary underline"
                    >
                      Modifier<span className="sr-only"> la date limite</span>
                    </button>
                  </dd>
                  {range && range.end > range.start ? (
                    <>
                      <dt className="text-muted">Retrait</dt>
                      <dd className="col-span-2 font-bold">
                        {formatSlot(range.start.toISOString(), range.end.toISOString())}
                      </dd>
                    </>
                  ) : null}
                </dl>
              </section>
            </>
          ) : null}

          <div className="sticky bottom-0 mt-auto -mx-4 flex gap-3 rounded-t-card bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            {step < 3 ? (
              <Button block onClick={next}>
                Suivant
              </Button>
            ) : (
              <Button block onClick={publish} disabled={pending}>
                {pending ? "Publication…" : "Publier le lot"}
              </Button>
            )}
          </div>
        </div>
      </main>
    </>
  );
}
