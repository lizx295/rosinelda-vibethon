"use client";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { Icon, type IconName } from "./Icon";

/* ---------------- Botón ---------------- */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "accent" | "ghost" | "outline" | "danger";
  size?: "sm" | "md" | "lg";
  icon?: IconName;
  loading?: boolean;
};
export function Button({ variant = "primary", size = "md", icon, loading, className = "", children, disabled, ...rest }: BtnProps) {
  const v = {
    primary: "bg-primary text-primary-ink hover:brightness-110 shadow-soft",
    accent: "bg-accent text-white hover:brightness-110 shadow-soft",
    ghost: "text-ink hover:bg-surface-2",
    outline: "border border-line bg-surface text-ink hover:bg-surface-2",
    danger: "bg-danger text-white hover:brightness-110",
  }[variant];
  const s = { sm: "h-8 px-3 text-sm gap-1.5", md: "h-10 px-4 gap-2", lg: "h-13 px-6 text-lg gap-2.5" }[size];
  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`inline-flex select-none items-center justify-center rounded-xl font-brand transition active:scale-[.97] disabled:cursor-not-allowed disabled:opacity-50 ${v} ${s} ${className}`}
    >
      {loading ? <Spinner /> : icon ? <Icon name={icon} className={size === "lg" ? "size-6" : "size-[1.1em]"} /> : null}
      {children}
    </button>
  );
}

export function Spinner({ className = "size-4" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`animate-spin ${className}`} aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="3" fill="none" opacity=".25" />
      <path d="M21 12a9 9 0 0 0-9-9" stroke="currentColor" strokeWidth="3" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ---------------- Contenedores ---------------- */
export function Card({ className = "", children, ...rest }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={`animate-rise rounded-2xl border border-line bg-surface shadow-soft transition-[box-shadow,transform] duration-300 hover:shadow-[0_10px_30px_-12px_rgb(92_48_13/.28)] ${className}`}>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex animate-rise flex-wrap items-end justify-between gap-3">
      <div className="border-l-[5px] pl-3" style={{ borderColor: "var(--sec, var(--accent))" }}>
        <h1 className="font-display text-3xl font-semibold tracking-tight text-primary md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-1 text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const tones = {
  neutral: "bg-surface-2 text-ink",
  ok: "bg-ok/15 text-ok",
  warn: "bg-warn/15 text-warn",
  danger: "bg-danger/15 text-danger",
  accent: "bg-accent/15 text-accent",
  info: "bg-celeste/20 text-azul dark:text-celeste",
};
export function Badge({ tone = "neutral", children, className = "" }: { tone?: keyof typeof tones; children: React.ReactNode; className?: string }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 font-brand text-xs ${tones[tone]} ${className}`}>{children}</span>;
}

/* ---------------- Formularios ---------------- */
export function Field({ label, hint, error, children, className = "" }: { label: string; hint?: string; error?: string | null; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block font-brand text-sm text-ink">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-muted">{hint}</span>}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}
export const inputCls =
  "w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-ink placeholder:text-muted/70 outline-none transition focus:border-accent focus:ring-4 focus:ring-accent/15";

export function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}
export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}
export function Textarea(props: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea {...props} className={`${inputCls} ${props.className ?? ""}`} />;
}

export function Toggle({ checked, onChange, label, disabled }: { checked: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-50 ${checked ? "bg-ok" : "bg-line"}`}
    >
      <span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-all ${checked ? "left-[22px]" : "left-0.5"}`} />
    </button>
  );
}

/* ---------------- Estados ---------------- */
export function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`skeleton ${className}`} aria-hidden />;
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="flex flex-col items-center gap-3 rounded-2xl border border-danger/30 bg-danger/5 p-8 text-center">
      <span className="grid size-12 place-items-center rounded-full bg-danger/10 text-danger">
        <Icon name="alert" className="size-6" />
      </span>
      <p className="max-w-md text-ink">{message}</p>
      {onRetry && (
        <Button variant="outline" icon="refresh" onClick={onRetry}>
          Reintentar
        </Button>
      )}
    </div>
  );
}

export function Empty({ icon = "box", title, children }: { icon?: IconName; title: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 p-10 text-center text-muted">
      <Icon name={icon} className="size-10 opacity-60" />
      <p className="font-brand text-ink">{title}</p>
      {children}
    </div>
  );
}

/* ---------------- Modal ---------------- */
export function Modal({ open, onClose, title, children, wide = false }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  // Al desmontar, cierra el diálogo para que nunca deje la pantalla bloqueada
  // (sin avisar a onClose: ese cierre no lo pidió la persona usuaria)
  const silent = useRef(false);
  useEffect(() => {
    const d = ref.current;
    return () => {
      if (d?.open) {
        silent.current = true;
        d.close();
      }
    };
  }, []);
  return (
    <dialog
      ref={ref}
      onClose={() => {
        if (silent.current) {
          silent.current = false;
          return;
        }
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
      className={`m-auto w-[calc(100%-1.5rem)] glass-surface rounded-3xl p-0 text-ink shadow-2xl backdrop:bg-black/40 backdrop:backdrop-blur-md [background:color-mix(in_oklab,var(--surface)_86%,transparent)] open:animate-pop ${wide ? "max-w-3xl" : "max-w-lg"}`}
    >
      {open && (
        <div className="max-h-[90dvh] overflow-y-auto">
          <div className="sticky top-0 z-10 flex items-center justify-between border-b border-line bg-surface/70 px-5 py-4 backdrop-blur-xl">
            <h2 className="font-display text-xl font-semibold text-primary">{title}</h2>
            <button onClick={onClose} className="grid size-9 place-items-center rounded-full hover:bg-surface-2" aria-label="Cerrar">
              <Icon name="x" />
            </button>
          </div>
          <div className="p-5">{children}</div>
        </div>
      )}
    </dialog>
  );
}

/* ---------------- Toasts ---------------- */
type Toast = { id: number; tone: "ok" | "danger" | "info"; text: string };
const ToastCtx = createContext<(text: string, tone?: Toast["tone"]) => void>(() => {});
export const useToast = () => useContext(ToastCtx);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const push = useCallback((text: string, tone: Toast["tone"] = "ok") => {
    const id = Date.now() + Math.random();
    setItems((x) => [...x, { id, tone, text }]);
    setTimeout(() => setItems((x) => x.filter((t) => t.id !== id)), 4500);
  }, []);
  return (
    <ToastCtx.Provider value={push}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
        {items.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex max-w-md animate-rise items-center gap-3 rounded-2xl px-4 py-3 text-white shadow-2xl ${
              t.tone === "ok" ? "bg-ok" : t.tone === "danger" ? "bg-danger" : "bg-azul"
            }`}
          >
            <Icon name={t.tone === "ok" ? "check" : t.tone === "danger" ? "alert" : "info"} />
            <span>{t.text}</span>
          </div>
        ))}
      </div>
    </ToastCtx.Provider>
  );
}
