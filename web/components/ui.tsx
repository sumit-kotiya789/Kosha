import type { ComponentProps, ReactNode } from "react";

const BUTTON = "inline-flex min-h-11 items-center justify-center rounded-md border px-4 py-2 font-semibold transition-colors disabled:cursor-not-allowed disabled:border-line disabled:bg-zone disabled:text-soft";

export function Button({ tone = "main", className = "", ...props }: ComponentProps<"button"> & { tone?: "main" | "plain" }) {
  const colors = tone === "main" ? "border-cloth bg-cloth text-white enabled:hover:bg-[#7f1522]" : "border-line bg-card text-ink enabled:hover:border-active";
  return <button type="button" className={`${BUTTON} ${colors} ${className}`} {...props} />;
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-lg border border-line bg-card p-5 sm:p-6">
      <h2 className="mb-4 text-2xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export function Ledger({ children }: { children: ReactNode }) {
  return <dl className="border-t border-line">{children}</dl>;
}

export function Entry({ label, note, total, children }: { label: string; note?: string; total?: boolean; children: ReactNode }) {
  return (
    <div className={`grid grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] ${total ? "border-b-4 border-double border-ink" : "border-b border-line"}`}>
      <dt className="py-2.5 pr-3">
        {label}
        {note && <span className="block text-sm leading-snug text-soft">{note}</span>}
      </dt>
      <dd className={`border-l border-active/50 py-2.5 pl-3 text-right font-head text-lg tabular-nums wrap-anywhere ${total ? "font-semibold" : ""}`}>{children}</dd>
    </div>
  );
}

type FieldProps = ComponentProps<"input"> & { id: string; label: string; hint?: ReactNode; problem?: string | null; onMax?: () => void };

export function Field({ id, label, hint, problem, onMax, ...props }: FieldProps) {
  return (
    <div>
      <label htmlFor={id} className="font-semibold">
        {label}
      </label>
      <div className="mt-1 flex gap-2">
        <input
          id={id}
          autoComplete="off"
          aria-invalid={Boolean(problem)}
          aria-describedby={`${id}-hint ${id}-problem`}
          className="min-h-12 w-full min-w-0 rounded-md border border-soft bg-page px-3 text-lg tabular-nums aria-invalid:border-active"
          {...props}
        />
        {onMax && (
          <Button tone="plain" onClick={onMax} aria-label={`Use the maximum for ${label.toLowerCase()}`}>
            Max
          </Button>
        )}
      </div>
      <p id={`${id}-hint`} className="mt-1 text-sm text-soft">
        {hint}
      </p>
      <p id={`${id}-problem`} role="status" className="text-sm font-semibold text-active">
        {problem}
      </p>
    </div>
  );
}

type ChoiceProps<T extends string> = { label: string; options: Record<T, string>; value: T; onChange: (value: T) => void };

export function Choice<T extends string>({ label, options, value, onChange }: ChoiceProps<T>) {
  return (
    <div role="group" aria-label={label} className="mb-5 grid grid-cols-2 gap-1 rounded-md bg-zone p-1">
      {(Object.keys(options) as T[]).map((name) => (
        <button
          key={name}
          type="button"
          aria-pressed={value === name}
          onClick={() => onChange(name)}
          className="min-h-11 rounded aria-pressed:bg-card aria-pressed:font-semibold aria-pressed:text-active aria-pressed:shadow-sm"
        >
          {options[name]}
        </button>
      ))}
    </div>
  );
}
