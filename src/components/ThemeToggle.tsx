"use client";
import { useEffect, useState } from "react";

/**
 * Micro-interacción del Vibe Pack (provisional): modo oscuro con
 * un sol que se transforma en luna y un círculo que revela el nuevo tema
 * desde la posición del botón (View Transitions API, con respaldo sin animación).
 */
export function ThemeToggle({ className = "" }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => setDark(document.documentElement.dataset.theme === "dark"), []);

  function toggle(e: React.MouseEvent<HTMLButtonElement>) {
    const next = dark ? "light" : "dark";
    const r = e.currentTarget.getBoundingClientRect();
    const root = document.documentElement;
    root.style.setProperty("--tx", `${r.left + r.width / 2}px`);
    root.style.setProperty("--ty", `${r.top + r.height / 2}px`);
    const apply = () => {
      root.dataset.theme = next;
      localStorage.setItem("theme", next);
      setDark(!dark);
    };
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown };
    if (doc.startViewTransition && !matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(apply);
    else apply();
  }

  return (
    <button
      onClick={toggle}
      aria-label={dark ? "Activar modo claro" : "Activar modo oscuro"}
      title={dark ? "Modo claro" : "Modo oscuro"}
      className={`relative grid size-10 place-items-center rounded-full border border-line bg-surface text-primary transition hover:rotate-12 hover:bg-surface-2 ${className}`}
    >
      <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
        <mask id="moon-mask">
          <rect width="24" height="24" fill="white" />
          <circle cx={dark ? 17 : 30} cy={dark ? 7 : 0} r="7" fill="black" style={{ transition: "all .5s cubic-bezier(.4,0,.2,1)" }} />
        </mask>
        <circle cx="12" cy="12" r={dark ? 8 : 4.5} fill="currentColor" mask="url(#moon-mask)" style={{ transition: "r .5s cubic-bezier(.4,0,.2,1)" }} />
        <g style={{ transition: "all .5s", transformOrigin: "12px 12px", transform: dark ? "rotate(90deg) scale(0)" : "none", opacity: dark ? 0 : 1 }}>
          <path d="M12 1.5v2M12 20.5v2M4.6 4.6 6 6M18 18l1.4 1.4M1.5 12h2M20.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4" />
        </g>
      </svg>
    </button>
  );
}
