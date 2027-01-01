"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { CircleCheck } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { apiErrorMessage, NETWORK_ERROR } from "@/lib/errors";

type Errors = { password?: string; confirm?: string; form?: string };

const MIN_LENGTH = 12;

/** Choix du nouveau mot de passe (même règle qu'à l'inscription : 12 caractères minimum). */
export function ResetPasswordForm({ token }: { token: string }) {
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState(false);
  const [expired, setExpired] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");

    const found: Errors = {};
    if (password.length < MIN_LENGTH) {
      found.password = `Le mot de passe compte au moins ${MIN_LENGTH} caractères.`;
    } else if (confirm !== password) {
      found.confirm = "Les deux mots de passe ne sont pas identiques.";
    }
    setErrors(found);
    if (found.password || found.confirm) {
      document.getElementById(found.password ? "password" : "confirm")?.focus();
      return;
    }

    setPending(true);
    try {
      const res = await fetch("/api/v1/auth/password/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password }),
      });
      const body = await res.json().catch(() => ({}));
      if (res.ok) {
        setDone(true);
        return;
      }
      if (body.error === "INVALID_RESET_LINK") setExpired(true);
      setErrors(
        body.fields?.password
          ? { password: body.fields.password[0] }
          : { form: apiErrorMessage(res, body, "Enregistrement impossible. Réessayez.") },
      );
    } catch {
      setErrors({ form: NETWORK_ERROR });
    } finally {
      setPending(false);
    }
  }

  if (done) {
    return (
      <div
        role="status"
        className="flex flex-col items-center gap-4 rounded-card bg-white p-6 text-center"
      >
        <CircleCheck aria-hidden="true" className="size-12 text-status-collecte" />
        <h2 className="text-title-22">Mot de passe modifié</h2>
        <p>Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.</p>
        <Link href="/connexion" className={buttonVariants()}>
          Se connecter
        </Link>
      </div>
    );
  }

  return (
    <form method="post" noValidate onSubmit={onSubmit} className="flex flex-1 flex-col gap-6">
      <div role="alert" aria-live="assertive" className="empty:hidden">
        {errors.form ? (
          <div className="flex flex-col gap-3 rounded-card border-2 border-error bg-white p-4">
            <p className="font-bold text-error">{errors.form}</p>
            {expired ? (
              <Link
                href="/mot-de-passe-oublie"
                className="font-bold text-primary underline underline-offset-4"
              >
                Recevoir un nouveau lien
              </Link>
            ) : null}
          </div>
        ) : null}
      </div>

      <Field
        id="password"
        name="password"
        type={showPassword ? "text" : "password"}
        label="Nouveau mot de passe"
        hint={`${MIN_LENGTH} caractères minimum. Une phrase facile à retenir fonctionne bien.`}
        autoComplete="new-password"
        required
        minLength={MIN_LENGTH}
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
      <Field
        id="confirm"
        name="confirm"
        type={showPassword ? "text" : "password"}
        label="Confirmer le nouveau mot de passe"
        autoComplete="new-password"
        required
        error={errors.confirm}
      />

      <div className="sticky bottom-0 -mx-4 mt-auto rounded-t-card bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
        <Button type="submit" block disabled={pending}>
          {pending ? "Enregistrement…" : "Enregistrer le mot de passe"}
        </Button>
      </div>
    </form>
  );
}
