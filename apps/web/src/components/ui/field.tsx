import type { ComponentProps, ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

type FieldProps = ComponentProps<"input"> & {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  /** Élément affiché dans le champ, à droite (ex. bouton « Afficher »). */
  trailing?: ReactNode;
};

/**
 * Champ du design system D : libellé visible, aide et erreur reliées par
 * aria-describedby, erreur signalée par une icône et un texte (RGAA 11.10).
 */
export function Field({ id, label, hint, error, trailing, className, ...props }: FieldProps) {
  const hintId = hint ? `${id}-aide` : undefined;
  const errorId = error ? `${id}-erreur` : undefined;
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="font-bold">
        {label}
      </label>
      {hint ? (
        <p id={hintId} className="text-caption text-muted">
          {hint}
        </p>
      ) : null}
      <div
        className={cn(
          "flex min-h-14 items-center rounded-full border-2 bg-white pr-2 pl-6 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-focus",
          error ? "border-error" : "border-border",
        )}
      >
        <input
          id={id}
          aria-invalid={error ? true : undefined}
          aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
          className={cn(
            "min-h-12 w-full min-w-0 bg-transparent text-body outline-none placeholder:text-muted",
            className,
          )}
          {...props}
        />
        {trailing}
      </div>
      {error ? (
        <p id={errorId} className="flex items-center gap-1.5 font-bold text-error">
          <CircleAlert aria-hidden="true" className="size-4 shrink-0" />
          {error}
        </p>
      ) : null}
    </div>
  );
}
