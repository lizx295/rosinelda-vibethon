/**
 * Elementos gráficos tomados de los artes de Rosinelda (carpeta del Vibe Pack):
 * cinta "100 % NATURAL", títulos con barra rosada, chorreado de helado,
 * letras huecas de fondo y la pared de palabras de café del local.
 */

/** Cinta rosada "100 % NATURAL" de los artes de producto. */
export function NaturalRibbon({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 84" className={className} role="img" aria-label="100 % natural">
      <path d="M0 0H64V84L32 70L0 84Z" fill="#e81f76" />
      <path d="M0 0H64V3H0Z" fill="#000" opacity=".12" />
      <text x="32" y="36" textAnchor="middle" fill="#fff" fontFamily="var(--font-myriad), sans-serif" fontWeight="700" fontSize="20">100%</text>
      <text x="32" y="52" textAnchor="middle" fill="#fff" fontFamily="var(--font-myriad), sans-serif" fontWeight="700" fontSize="10.5" letterSpacing="1">NATURAL</text>
    </svg>
  );
}

/** Título de sección como en los artes: barra rosada vertical a la izquierda. */
export function BrandTitle({ eyebrow, title, children, light = false }: { eyebrow?: string; title: string; children?: React.ReactNode; light?: boolean }) {
  return (
    <div className="reveal-left mb-10 max-w-2xl">
      {eyebrow && <p className={`mb-3 font-brand text-sm uppercase tracking-[0.22em] ${light ? "text-amarillo" : "text-accent"}`}>{eyebrow}</p>}
      <h2 className={`border-l-[5px] border-rosa pl-4 font-display text-4xl font-semibold leading-[1.05] md:text-5xl ${light ? "text-crema" : "text-primary"}`}>{title}</h2>
      {children && <p className={`mt-4 text-lg ${light ? "text-crema/80" : "text-muted"}`}>{children}</p>}
    </div>
  );
}

/** Píldora "El placer de saborear…" de los artes. */
export function SaborearPill({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center rounded-full bg-white/85 px-4 py-1.5 font-brand text-sm text-cafe shadow-sm backdrop-blur ${className}`}>
      El placer de saborear…
    </span>
  );
}

/** Borde de chorreado (helado o chocolate) que cae desde arriba. Determinista: mismo dibujo en servidor y cliente. */
export function Drip({ color, className = "", seed = 3 }: { color: string; className?: string; seed?: number }) {
  const W = 1440;
  const base = 26;
  let x = 0;
  let r = seed;
  const rand = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  let d = `M0 0H${W}V${base}`;
  // Se dibuja de derecha a izquierda para cerrar la figura
  const pts: string[] = [];
  x = W;
  while (x > 0) {
    const gap = 40 + rand() * 70;
    const hw = 10 + rand() * 14;
    const len = 18 + rand() * 62;
    const c = Math.max(hw, x - gap);
    pts.push(`L${(c + hw).toFixed(0)} ${base}`);
    pts.push(`C${(c + hw).toFixed(0)} ${(base + len).toFixed(0)} ${(c - hw).toFixed(0)} ${(base + len).toFixed(0)} ${(c - hw).toFixed(0)} ${base}`);
    x = c - hw;
  }
  d += pts.join("") + `L0 ${base}Z`;
  return (
    <svg viewBox={`0 0 ${W} 110`} preserveAspectRatio="none" className={`block h-12 w-full md:h-20 ${className}`} aria-hidden>
      <path d={d} fill={color} />
    </svg>
  );
}

/** Palabra gigante en letras huecas de fondo, como "NATURALES · DELICIOSOS" en la portada. */
export function OutlineWord({ children, className = "" }: { children: string; className?: string }) {
  return (
    <span
      aria-hidden
      className={`pointer-events-none select-none whitespace-nowrap font-brand uppercase leading-none tracking-[0.06em] text-transparent [-webkit-text-stroke:1.5px_currentColor] ${className}`}
    >
      {children}
    </span>
  );
}

const COFFEE_WORDS = ["Cappuccino", "Latte", "Mocaccino", "Espresso", "Affogato", "Frappuccino", "Café mocha", "Americano", "Cortado", "Coffee milk", "Macchiato", "Irish coffee"];

/** Pared de palabras de café del local (fondo tipográfico muy suave). */
export function CoffeeWall({ className = "" }: { className?: string }) {
  const rows = Array.from({ length: 9 }, (_, i) => [...COFFEE_WORDS.slice(i % COFFEE_WORDS.length), ...COFFEE_WORDS].slice(0, 9));
  return (
    <div aria-hidden className={`pointer-events-none absolute inset-0 -z-10 overflow-hidden ${className}`}>
      <div className="absolute -inset-x-20 -top-10 flex rotate-[-4deg] flex-col gap-3 opacity-[0.045] dark:opacity-[0.05]">
        {rows.map((r, i) => (
          <p key={i} className={`whitespace-nowrap font-display text-primary ${i % 2 ? "pl-24 text-5xl" : "text-7xl font-semibold"}`}>
            {r.join("  ·  ")}
          </p>
        ))}
      </div>
    </div>
  );
}
