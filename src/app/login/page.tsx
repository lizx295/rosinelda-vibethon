import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";
import { Logo } from "@/components/Logo";

export const metadata: Metadata = { title: "Iniciar sesión", robots: { index: false, follow: false } };

/** Formas que flotan de fondo: bolas, chispitas, cerezas, tazas y waffles. */
const SHAPES: { k: "scoop" | "cherry" | "cup" | "sprinkle" | "heart"; x: string; y: string; s: number; c?: string; d: number; r: number }[] = [
  { k: "scoop", x: "6%", y: "12%", s: 70, c: "#f5a3c7", d: 0, r: -12 },
  { k: "cup", x: "84%", y: "10%", s: 64, d: 1.2, r: 8 },
  { k: "cherry", x: "14%", y: "72%", s: 46, d: 2.1, r: -6 },
  { k: "scoop", x: "88%", y: "64%", s: 80, c: "#fff3d9", d: 0.6, r: 10 },
  { k: "sprinkle", x: "30%", y: "8%", s: 26, c: "#71c7e2", d: 1.6, r: 30 },
  { k: "sprinkle", x: "70%", y: "88%", s: 26, c: "#f5c242", d: 0.4, r: -40 },
  { k: "heart", x: "76%", y: "34%", s: 30, c: "#e81f76", d: 2.4, r: 12 },
  { k: "scoop", x: "4%", y: "44%", s: 44, c: "#a8693a", d: 1.8, r: 0 },
  { k: "heart", x: "22%", y: "90%", s: 24, c: "#f5a3c7", d: 0.9, r: -14 },
  { k: "sprinkle", x: "94%", y: "40%", s: 22, c: "#8bc34a", d: 2.8, r: 60 },
];

function Shape({ k, c }: { k: string; c?: string }) {
  if (k === "scoop")
    return (
      <svg viewBox="0 0 60 56">
        <path d="M6 32 A24 24 0 0 1 54 32 q-4 6 -8 0 q-4 6 -8 0 q-4 6 -8 0 q-4 6 -8 0 q-4 6 -8 0 q-4 6 -8 0Z" fill={c} stroke="#5c300d" strokeWidth="2.5" strokeLinejoin="round" />
        <ellipse cx="20" cy="20" rx="6" ry="3" fill="#fff" opacity=".55" transform="rotate(-25 20 20)" />
      </svg>
    );
  if (k === "cherry")
    return (
      <svg viewBox="0 0 50 56">
        <path d="M20 30 q4 -20 18 -26 M32 34 q2 -16 6 -30" stroke="#3f7d2c" strokeWidth="3" fill="none" strokeLinecap="round" />
        <circle cx="18" cy="40" r="12" fill="#c8102e" stroke="#7a0a1c" strokeWidth="2" />
        <circle cx="34" cy="42" r="11" fill="#e0213a" stroke="#7a0a1c" strokeWidth="2" />
        <circle cx="14" cy="36" r="3" fill="#fff" opacity=".6" />
      </svg>
    );
  if (k === "cup")
    return (
      <svg viewBox="0 0 64 56">
        <path d="M24 6 q-4 6 0 10 M34 4 q-4 6 0 10" stroke="#a8693a" strokeWidth="2.5" fill="none" strokeLinecap="round" opacity=".7" />
        <path d="M8 20 H48 V34 a14 14 0 0 1 -14 14 H22 A14 14 0 0 1 8 34Z" fill="#fff" stroke="#5c300d" strokeWidth="2.5" />
        <path d="M48 24 h4 a7 7 0 0 1 0 14 h-5" fill="none" stroke="#5c300d" strokeWidth="2.5" />
        <path d="M10 22 H46" stroke="#7a4520" strokeWidth="4" />
        <path d="M4 52 H56" stroke="#5c300d" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    );
  if (k === "heart")
    return (
      <svg viewBox="0 0 24 22">
        <path d="M12 21 C4 15 1 11 1 7 a5.5 5.5 0 0 1 11 -1 a5.5 5.5 0 0 1 11 1 c0 4 -3 8 -11 14Z" fill={c} />
      </svg>
    );
  return (
    <svg viewBox="0 0 30 10">
      <rect width="30" height="10" rx="5" fill={c} />
    </svg>
  );
}

export default function LoginPage() {
  return (
    <main className="login-bg relative isolate grid min-h-dvh place-items-center overflow-hidden px-4 py-16">
      {SHAPES.map((sh, i) => (
        <span
          key={i}
          className="float pointer-events-none absolute -z-10 opacity-80 dark:opacity-40"
          style={{ left: sh.x, top: sh.y, width: sh.s, "--r": `${sh.r}deg`, "--d": `${5 + sh.d}s`, animationDelay: `-${sh.d}s` } as React.CSSProperties}
          aria-hidden
        >
          <Shape k={sh.k} c={sh.c} />
        </span>
      ))}
      {/* chorreado de fresa desde arriba */}
      <svg viewBox="0 0 1440 90" preserveAspectRatio="none" className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-16 w-full md:h-20" aria-hidden>
        <path d="M0 0 H1440 V30 q-30 0 -40 30 q-8 24 -20 0 q-10 -26 -60 -20 q-40 6 -50 34 q-8 22 -18 0 q-14 -36 -90 -24 q-60 10 -70 40 q-8 26 -20 0 q-12 -30 -80 -30 q-70 0 -84 22 q-10 16 -22 -2 q-20 -24 -110 -20 q-70 4 -80 36 q-8 24 -20 0 q-14 -30 -90 -26 q-50 4 -60 26 q-8 18 -18 -2 q-18 -26 -100 -24 q-80 2 -90 30 q-8 22 -18 0 q-16 -26 -90 -26 q-60 0 -70 24 q-8 18 -18 0 q-14 -22 -70 -22 q-50 0 -60 20 q-8 14 -16 0 q-10 -18 -48 -18Z" fill="#e81f76" opacity=".9" />
      </svg>

      <div className="mt-16 w-full max-w-md animate-pop">
        <div className="relative rounded-[2.5rem] border border-white/70 bg-white/80 p-6 pt-16 shadow-[0_30px_60px_-30px_rgb(92_48_13/.45)] backdrop-blur-xl dark:border-white/10 dark:bg-surface/85 sm:p-8 sm:pt-16">
          <div className="text-center">
            <Link href="/" className="inline-block h-12" aria-label="Volver al sitio">
              <Logo className="h-12" />
            </Link>
            <h1 className="mt-3 font-display text-3xl font-semibold text-primary">¡Hola de nuevo!</h1>
            <p className="mb-6 mt-1 text-muted">Ingresa para empezar a servir helados.</p>
          </div>
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-5 text-center text-sm text-muted">
          <Link href="/" className="inline-flex items-center gap-1 hover:text-rosa">‹ Volver al sitio de Rosinelda</Link>
        </p>
      </div>
    </main>
  );
}
