"use client";

import { LoaderCircle, ShieldCheck, Users, X } from "lucide-react";
import { useEffect, useId, useRef, type ReactNode, type SelectHTMLAttributes } from "react";
import { common } from "@/i18n/common";
import { BLOOD_TYPES, showType, type BloodType } from "@/lib/blood";
import { pad2 } from "@/lib/geo";
import { pick } from "@/lib/locale";
import type { WilayaView } from "@/lib/types";
import { useApp } from "./providers";

export const Spinner = ({ className = "size-5" }: { className?: string }) => (
  <LoaderCircle className={`${className} animate-spin`} aria-hidden="true" />
);

export function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: ReactNode;
  error?: string;
  children: (id: string) => ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-semibold">
        {label}
      </label>
      {children(id)}
      {error ? (
        <p className="mt-1.5 text-sm font-medium text-crimson-deep">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-sm text-ink-3">{hint}</p>
      )}
    </div>
  );
}

export function WilayaSelect({
  wilayas,
  all,
  ...props
}: { wilayas: WilayaView[]; all?: string } & SelectHTMLAttributes<HTMLSelectElement>) {
  const { locale } = useApp();
  return (
    <select {...props} className={`control ${props.className ?? ""}`}>
      {all !== undefined && <option value="">{all}</option>}
      {wilayas.map((w) => (
        <option key={w.id} value={w.id}>
          {pad2(w.id)} {pick(locale, w.ar, w.fr)}
        </option>
      ))}
    </select>
  );
}

/** Eight big targets: the most important answer on every form. */
export function TypePicker({
  value,
  onChange,
  label,
  optional,
}: {
  value: BloodType | null;
  onChange: (t: BloodType | null) => void;
  label: string;
  optional?: boolean;
}) {
  return (
    <div role="group" aria-label={label} dir="ltr" className="grid grid-cols-4 gap-2 sm:grid-cols-8">
      {BLOOD_TYPES.map((t) => {
        const on = value === t;
        return (
          <button
            key={t}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(on && optional ? null : t)}
            className={`num grid h-14 place-items-center rounded-xl text-lg font-bold transition-colors ${
              on ? "bg-crimson text-white" : "bg-rose text-crimson hover:bg-rose-2"
            }`}
          >
            {showType(t)}
          </button>
        );
      })}
    </div>
  );
}

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" aria-pressed={value === o.value} onClick={() => onChange(o.value)} className="chip">
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Toggle({
  checked,
  onChange,
  label,
  hint,
  disabled,
}: {
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
  hint?: string;
  disabled?: boolean;
}) {
  return (
    <label className="flex cursor-pointer items-start gap-4">
      <input
        type="checkbox"
        role="switch"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
      />
      <span className="relative mt-1 h-7 w-12 shrink-0 rounded-full bg-[#cdbabf] transition-colors after:absolute after:start-1 after:top-1 after:size-5 after:rounded-full after:bg-white after:transition-transform peer-checked:bg-teal peer-checked:after:translate-x-5 peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-teal rtl:peer-checked:after:-translate-x-5" />
      <span>
        <span className="font-semibold">{label}</span>
        {hint && <span className="block text-sm text-ink-3">{hint}</span>}
      </span>
    </label>
  );
}

/** Who stands behind a case. Shape and words differ, not only colour. */
export function TrustBadge({ verified, by }: { verified: boolean; by?: string | null }) {
  const { locale } = useApp();
  const t = common[locale];
  return verified ? (
    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal" title={by ?? undefined}>
      <ShieldCheck className="size-[18px]" aria-hidden="true" />
      {t.verified}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink-3">
      <Users className="size-4" aria-hidden="true" />
      {t.community}
    </span>
  );
}

export function Dialog({
  open,
  onClose,
  title,
  children,
  wide,
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  wide?: boolean;
}) {
  const { locale } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) el.showModal();
    if (!open && el.open) el.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto max-h-[92dvh] w-[calc(100%-2rem)] overflow-y-auto rounded-3xl bg-white p-0 text-ink ${wide ? "max-w-3xl" : "max-w-lg"}`}
    >
      {open && (
        <div className="p-5 sm:p-7">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 className="text-xl">{title}</h2>
            <button
              type="button"
              onClick={onClose}
              className="-me-2 -mt-1 grid size-11 shrink-0 place-items-center rounded-full hover:bg-rose"
              aria-label={common[locale].close}
            >
              <X className="size-5" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Empty({ title, body, children }: { title: string; body?: string; children?: ReactNode }) {
  return (
    <div className="rounded-3xl bg-mint px-6 py-10 text-center sm:py-14">
      <p className="font-display text-xl font-bold">{title}</p>
      {body && <p className="mx-auto mt-2 max-w-md text-ink-2">{body}</p>}
      {children && <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>}
    </div>
  );
}
