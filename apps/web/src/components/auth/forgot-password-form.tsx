"use client";

import { useState, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { apiErrorMessage, NETWORK_ERROR } from "@/lib/errors";

type Errors = { email?: string; form?: string };

/**
 * E-AUTH-02 : demande d'un lien de réinitialisation. La confirmation est la même que le
 * compte existe ou non, pour ne pas révéler les adresses inscrites.
 */
export function ForgotPasswordForm() {
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const email = String(new FormData(event.currentTarget).get("email") ?? "").trim();
    if (!email) {
      setErrors({ email: "Saisissez l'adresse e-mail de votre compte." });
      document.getElementById("email")?.focus();
      return;
    }

    setPending(true);
    setErrors({});
    try {
      const res = await fetch("/api/v1/auth/password/forgot", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.status === 400 && body.fields?.email) {
        setSent(false);
        setErrors({ email: "Adresse e-mail invalide. Exemple : nom@domaine.fr" });
        document.getElementById("email")?.focus();
        return;
      }
      if (!res.ok) {
        setSent(false);
        setErrors({ form: apiErrorMessage(res, body, "Envoi impossible. Réessayez.") });
        return;
      }
      setSent(true);
    } catch {
      setErrors({ form: NETWORK_ERROR });
    } finally {
      setPending(false);
    }
  }

  return (
    <form method="post" noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-6">
      <p>
        Saisissez l&apos;adresse e-mail de votre compte. Nous vous enverrons un lien valable
        30&nbsp;minutes.
      </p>

      <div role="alert" aria-live="assertive" className="empty:hidden">
        {errors.form ? (
          <p className="rounded-card border-2 border-error bg-white p-4 font-bold text-error">
            {errors.form}
          </p>
        ) : null}
      </div>

      <Field
        id="email"
        name="email"
        type="email"
        label="Adresse e-mail"
        autoComplete="email"
        inputMode="email"
        required
        error={errors.email}
      />

      <div role="status" className="flex flex-col gap-3 empty:hidden">
        {sent ? (
          <>
            <p className="flex items-center gap-3 rounded-card bg-status-collecte-bg p-4 font-bold text-status-collecte">
              <CircleCheck aria-hidden="true" className="size-6 shrink-0" />
              Si un compte existe, un e-mail vient d&apos;être envoyé.
            </p>
            <p className="text-caption text-muted">
              Le message est identique que le compte existe ou non, pour ne pas révéler les adresses
              inscrites. Pensez à vérifier vos courriers indésirables.
            </p>
          </>
        ) : null}
      </div>

      <div className="sticky bottom-0 -mx-4 mt-auto rounded-t-card bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button type="submit" block disabled={pending}>
          {pending ? "Envoi…" : sent ? "Renvoyer le lien" : "Envoyer le lien"}
        </Button>
      </div>
    </form>
  );
}
