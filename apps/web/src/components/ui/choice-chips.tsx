import { cn } from "@/lib/utils";

type Option<T extends string> = { value: T; label: string; icon?: string };

/**
 * Groupe de choix exclusifs en « tuiles » (catégorie, créneau, DLC/DDM) :
 * de vrais boutons radio, donc flèches du clavier et lecteur d'écran natifs.
 */
export function ChoiceChips<T extends string>({
  name,
  legend,
  options,
  value,
  onChange,
  error,
  columns = 2,
}: {
  name: string;
  legend: string;
  options: Option<T>[];
  value: T | null;
  onChange: (v: T) => void;
  error?: string;
  columns?: 2 | 3;
}) {
  const errorId = error ? `${name}-erreur` : undefined;
  return (
    <fieldset aria-describedby={errorId} className="flex flex-col gap-3">
      <legend className="mb-3 font-heading text-title-22">{legend}</legend>
      <div className={cn("grid gap-3", columns === 3 ? "grid-cols-3" : "grid-cols-2")}>
        {options.map((o) => (
          <label
            key={o.value}
            className={cn(
              "flex min-h-16 cursor-pointer items-center justify-center gap-2 rounded-[28px] border-2 px-3 text-center font-bold has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus",
              value === o.value
                ? "border-primary bg-[#E3F0EE] ring-2 ring-primary"
                : "border-border bg-white hover:bg-bg",
            )}
          >
            <input
              type="radio"
              name={name}
              value={o.value}
              checked={value === o.value}
              onChange={() => onChange(o.value)}
              className="sr-only"
            />
            {o.icon ? <span aria-hidden="true">{o.icon}</span> : null}
            {o.label}
          </label>
        ))}
      </div>
      {error ? (
        <p id={errorId} className="font-bold text-error">
          ⚠ {error}
        </p>
      ) : null}
    </fieldset>
  );
}
