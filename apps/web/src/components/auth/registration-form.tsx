"use client";

import { CircleAlert, CircleCheck, Search } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { ChoiceChips } from "@/components/ui/choice-chips";
import { Field } from "@/components/ui/field";
import { apiErrorMessage, NETWORK_ERROR } from "@/lib/errors";

type Kind = "COMMERCE" | "ASSOCIATION";
type Errors = Record<string, string | undefined>;

const FIELD_ORDER = [
  "kind",
  "siret",
  "rnaNumber",
  "organizationName",
  "address",
  "postalCode",
  "city",
  "phone",
  "firstName",
  "lastName",
  "email",
  "password",
  "privacyConsent",
];

type Company = {
  name: string;
  address: string;
  postalCode: string;
  city: string;
  active: boolean;
  inEssonne: boolean;
};

type Lookup =
  | { state: "idle" }
  | { state: "pending" }
  | { state: "found"; company: Company }
  | { state: "error"; message: string };

/** Remplit un champ non contrôlé (l'utilisateur peut ensuite le corriger). */
function fill(id: string, value: string) {
  const input = document.getElementById(id) as HTMLInputElement | null;
  if (input && value) input.value = value;
}

/** Contrôles immédiats, repris à l'identique par l'API (qui reste la référence). */
function localErrors(kind: Kind | null, d: Record<string, string>, consent: boolean): Errors {
  const e: Errors = {};
  if (!kind) e.kind = "Indiquez si vous êtes un commerce ou une association.";
  if (!d.organizationName) e.organizationName = "Indiquez le nom de la structure.";
  const id = (kind === "ASSOCIATION" ? d.rnaNumber : d.siret)?.replace(/[\s.]/g, "") ?? "";
  if (kind === "COMMERCE" && !/^\d{14}$/.test(id)) e.siret = "Le SIRET compte 14 chiffres.";
  if (kind === "ASSOCIATION" && !/^W\d{9}$/i.test(id))
    e.rnaNumber = "Le numéro RNA commence par W, suivi de 9 chiffres.";
  if (!d.address) e.address = "Indiquez l'adresse.";
  if (!/^91\d{3}$/.test(d.postalCode ?? ""))
    e.postalCode = "Le Panier Solidaire 91 couvre l'Essonne : code postal en 91.";
  if (!d.city) e.city = "Indiquez la commune.";
  if (!d.firstName) e.firstName = "Indiquez votre prénom.";
  if (!d.lastName) e.lastName = "Indiquez votre nom.";
  if (!/^\S+@\S+\.\S+$/.test(d.email ?? "")) e.email = "Saisissez une adresse e-mail valide.";
  if ((d.password ?? "").length < 12) e.password = "Le mot de passe compte au moins 12 caractères.";
  if (!consent) e.privacyConsent = "Acceptez la politique de confidentialité pour continuer.";
  return e;
}

/** E-AUTH-03 · Demande d'inscription d'un commerce ou d'une association (US-AUTH-02). */
export function RegistrationForm() {
  const [kind, setKind] = useState<Kind | null>("COMMERCE");
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [lookup, setLookup] = useState<Lookup>({ state: "idle" });

  /**
   * Recherche dans l'annuaire des entreprises (API Recherche d'entreprises, via notre API) et
   * pré-remplit nom et adresse. En cas d'échec, la saisie manuelle reste possible.
   */
  async function searchDirectory() {
    const field = kind === "ASSOCIATION" ? "rnaNumber" : "siret";
    const raw = (document.getElementById(field) as HTMLInputElement | null)?.value ?? "";
    const id = raw.replace(/[\s.]/g, "").toUpperCase();
    const valid = kind === "ASSOCIATION" ? /^W\d{9}$/.test(id) : /^\d{14}$/.test(id);
    if (!valid) {
      setErrors((e) => ({
        ...e,
        [field]:
          kind === "ASSOCIATION"
            ? "Le numéro RNA commence par W, suivi de 9 chiffres."
            : "Le SIRET compte 14 chiffres.",
      }));
      setLookup({ state: "idle" });
      document.getElementById(field)?.focus();
      return;
    }
    setErrors((e) => ({ ...e, [field]: undefined }));
    setLookup({ state: "pending" });
    try {
      const param = kind === "ASSOCIATION" ? "rna" : "siret";
      const res = await fetch(`/api/v1/lookup/company?${param}=${encodeURIComponent(id)}`);
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setLookup({
          state: "error",
          message:
            res.status >= 500 && !body.message
              ? "L'annuaire ne répond pas pour le moment. Remplissez les champs à la main."
              : (body.message ?? "Recherche impossible. Remplissez les champs à la main."),
        });
        return;
      }
      const company = body.company as Company | null;
      if (!company) {
        setLookup({
          state: "error",
          message:
            kind === "ASSOCIATION"
              ? "Association introuvable dans l'annuaire (c'est fréquent pour celles qui n'ont pas de SIREN). Remplissez les champs à la main."
              : "Aucun établissement trouvé avec ce SIRET. Vérifiez-le, ou remplissez les champs à la main.",
        });
        return;
      }
      fill("organizationName", company.name);
      fill("address", company.address);
      fill("postalCode", company.postalCode);
      fill("city", company.city);
      setErrors((e) => ({
        ...e,
        organizationName: undefined,
        address: undefined,
        postalCode: undefined,
        city: undefined,
      }));
      setLookup({ state: "found", company });
    } catch {
      setLookup({ state: "error", message: NETWORK_ERROR });
    }
  }

  function focusFirst(found: Errors) {
    const first = FIELD_ORDER.find((f) => found[f]);
    if (!first) return;
    const el =
      first === "kind"
        ? document.querySelector<HTMLInputElement>('input[name="kind"]')
        : document.getElementById(first);
    el?.focus();
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const d = Object.fromEntries(
      [...form.entries()].map(([k, v]) => [k, String(v).trim()]),
    ) as Record<string, string>;
    const consent = form.get("privacyConsent") === "on";
    const found = localErrors(kind, d, consent);
    setErrors(found);
    if (Object.keys(found).length > 0) return focusFirst(found);

    setPending(true);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          organizationName: d.organizationName,
          ...(kind === "COMMERCE"
            ? { siret: d.siret }
            : { rnaNumber: d.rnaNumber, hasColdVehicle: form.get("hasColdVehicle") === "on" }),
          address: d.address,
          postalCode: d.postalCode,
          city: d.city,
          phone: d.phone || undefined,
          firstName: d.firstName,
          lastName: d.lastName,
          email: d.email,
          password: String(form.get("password") ?? ""),
          privacyConsent: consent,
        }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fields: Errors = Object.fromEntries(
          Object.entries((body.fields ?? {}) as Record<string, string[]>).map(([k, v]) => [
            k,
            v[0],
          ]),
        );
        const next = {
          ...fields,
          form: apiErrorMessage(res, body, "Envoi impossible. Réessayez."),
        };
        setErrors(next);
        if (Object.keys(fields).length > 0) focusFirst(fields);
        else document.getElementById("erreur-formulaire")?.focus();
        return;
      }
      setSentTo(d.email);
    } catch {
      setErrors({ form: NETWORK_ERROR });
    } finally {
      setPending(false);
    }
  }

  if (sentTo) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-4 rounded-card bg-white p-6 text-center"
      >
        <CircleCheck aria-hidden="true" className="size-12 text-status-collecte" />
        <h2 className="text-title-22">Demande envoyée</h2>
        <p>
          La coordination vérifie chaque demande sous 48 h. Vous recevrez la réponse à{" "}
          <strong>{sentTo}</strong>.
        </p>
        <Link href="/connexion" className={buttonVariants({ variant: "secondary" })}>
          Retour à la connexion
        </Link>
      </div>
    );
  }

  const legalId = kind === "ASSOCIATION" ? "rnaNumber" : "siret";
  return (
    <form method="post" noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <div role="alert" aria-live="assertive" className="empty:hidden">
        {errors.form ? (
          <p
            id="erreur-formulaire"
            tabIndex={-1}
            className="rounded-card border-2 border-error bg-white p-4 font-bold text-error"
          >
            {errors.form}
          </p>
        ) : null}
      </div>

      <ChoiceChips<Kind>
        name="kind"
        legend="Vous êtes"
        value={kind}
        onChange={(next) => {
          setKind(next);
          setLookup({ state: "idle" });
        }}
        error={errors.kind}
        options={[
          { value: "COMMERCE", label: "Un commerce" },
          { value: "ASSOCIATION", label: "Une association" },
        ]}
      />

      <Field
        key={legalId}
        id={legalId}
        name={legalId}
        label={kind === "ASSOCIATION" ? "N° RNA" : "N° SIRET"}
        hint={
          kind === "ASSOCIATION"
            ? "W suivi de 9 chiffres, sur le récépissé de déclaration en préfecture. « Rechercher » remplit le nom et l'adresse si l'association figure dans l'annuaire des entreprises."
            : "14 chiffres, sur votre extrait Kbis. « Rechercher » remplit le nom et l'adresse de votre établissement."
        }
        inputMode={kind === "ASSOCIATION" ? "text" : "numeric"}
        required
        error={errors[legalId]}
        onKeyDown={(event) => {
          // Entrée dans ce champ lance la recherche au lieu d'envoyer tout le formulaire.
          if (event.key === "Enter") {
            event.preventDefault();
            void searchDirectory();
          }
        }}
        onChange={() => lookup.state !== "idle" && setLookup({ state: "idle" })}
        trailing={
          <button
            type="button"
            onClick={() => void searchDirectory()}
            disabled={lookup.state === "pending"}
            className="inline-flex min-h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-4 font-bold text-white hover:bg-primary-hover disabled:opacity-50"
          >
            <Search aria-hidden="true" className="size-5" />
            {lookup.state === "pending" ? "Recherche…" : "Rechercher"}
            <span className="sr-only"> dans l&apos;annuaire des entreprises</span>
          </button>
        }
      />
      <div role="status" aria-live="polite" className="empty:hidden">
        {lookup.state === "found" ? (
          <div className="flex flex-col gap-2 rounded-card bg-status-collecte-bg p-4 text-status-collecte">
            <p className="flex items-center gap-3 font-bold">
              <CircleCheck aria-hidden="true" className="size-6 shrink-0" />
              Établissement trouvé : {lookup.company.name}
            </p>
            <p>
              {lookup.company.address}, {lookup.company.postalCode} {lookup.company.city}. Le nom et
              l&apos;adresse sont remplis : vérifiez-les, vous pouvez les modifier.
            </p>
            {!lookup.company.active ? (
              <p className="font-bold text-error">
                ⚠ Cet établissement est indiqué comme fermé dans le répertoire Sirene.
              </p>
            ) : null}
            {!lookup.company.inEssonne ? (
              <p className="font-bold text-error">
                ⚠ Cet établissement n&apos;est pas en Essonne : le Panier Solidaire 91 accepte les
                structures du département (code postal en 91).
              </p>
            ) : null}
          </div>
        ) : lookup.state === "error" ? (
          <p className="flex items-center gap-3 rounded-card border-2 border-border bg-white p-4">
            <CircleAlert aria-hidden="true" className="size-6 shrink-0 text-primary" />
            {lookup.message}
          </p>
        ) : null}
      </div>
      {kind === "ASSOCIATION" ? (
        <label className="flex min-h-touch items-center gap-3 font-bold">
          <input type="checkbox" name="hasColdVehicle" className="size-6 accent-primary" />
          Nous disposons d&apos;un véhicule frigorifique
        </label>
      ) : null}

      <Field
        id="organizationName"
        name="organizationName"
        label="Nom de la structure"
        autoComplete="organization"
        required
        error={errors.organizationName}
      />
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 font-heading text-title-22">Adresse</legend>
        <Field
          id="address"
          name="address"
          label="N° et rue"
          autoComplete="street-address"
          required
          error={errors.address}
        />
        <div className="grid gap-4 sm:grid-cols-[10rem_1fr]">
          <Field
            id="postalCode"
            name="postalCode"
            label="Code postal"
            autoComplete="postal-code"
            inputMode="numeric"
            maxLength={5}
            required
            error={errors.postalCode}
          />
          <Field
            id="city"
            name="city"
            label="Commune"
            autoComplete="address-level2"
            required
            error={errors.city}
          />
        </div>
      </fieldset>

      <fieldset className="flex flex-col gap-4">
        <legend className="mb-3 font-heading text-title-22">Responsable du compte</legend>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            id="firstName"
            name="firstName"
            label="Prénom"
            autoComplete="given-name"
            required
            error={errors.firstName}
          />
          <Field
            id="lastName"
            name="lastName"
            label="Nom"
            autoComplete="family-name"
            required
            error={errors.lastName}
          />
        </div>
        <Field
          id="email"
          name="email"
          type="email"
          label="Adresse e-mail professionnelle"
          autoComplete="email"
          inputMode="email"
          required
          error={errors.email}
        />
        <Field
          id="phone"
          name="phone"
          type="tel"
          label="Téléphone (facultatif)"
          autoComplete="tel"
          error={errors.phone}
        />
        <Field
          id="password"
          name="password"
          type={showPassword ? "text" : "password"}
          label="Mot de passe"
          hint="12 caractères minimum. Une phrase de passe est plus facile à retenir."
          autoComplete="new-password"
          required
          error={errors.password}
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              aria-pressed={showPassword}
              className="min-h-12 shrink-0 rounded-full px-4 font-bold text-primary hover:bg-bg"
            >
              {showPassword ? "Masquer" : "Afficher"}
              <span className="sr-only"> le mot de passe</span>
            </button>
          }
        />
      </fieldset>

      <div className="flex flex-col gap-2">
        <label className="flex items-start gap-3 font-bold">
          <input
            id="privacyConsent"
            type="checkbox"
            name="privacyConsent"
            aria-invalid={errors.privacyConsent ? true : undefined}
            aria-describedby={errors.privacyConsent ? "privacyConsent-erreur" : undefined}
            className="mt-1 size-6 shrink-0 accent-primary"
          />
          <span>
            J&apos;accepte la{" "}
            <Link href="/confidentialite" target="_blank" className="text-primary underline">
              politique de confidentialité
              <span className="sr-only"> (nouvel onglet)</span>
            </Link>
          </span>
        </label>
        {errors.privacyConsent ? (
          <p id="privacyConsent-erreur" className="font-bold text-error">
            ⚠ {errors.privacyConsent}
          </p>
        ) : null}
      </div>

      <p className="text-muted">La coordination vérifie chaque demande sous 48 h.</p>
      <Button type="submit" block disabled={pending}>
        {pending ? "Envoi…" : "Envoyer la demande"}
      </Button>
    </form>
  );
}
