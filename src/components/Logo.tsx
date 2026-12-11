/**
 * Logotipo PROVISIONAL de Rosinelda en SVG (inspirado en el manual de marca:
 * remolino de helado en capas + sello "desde 1988"). Se reemplaza por el SVG
 * oficial del Vibe Pack cuando se publique.
 */
type Props = { className?: string; withText?: boolean; animated?: boolean; light?: boolean };

export function Swirl({ className = "", animated = false }: { className?: string; animated?: boolean }) {
  return (
    <svg viewBox="0 0 120 120" className={className} role="img" aria-label="Rosinelda" xmlns="http://www.w3.org/2000/svg">
      <g className={animated ? "[&>path]:transition-transform [&>path]:duration-500 group-hover:[&>path:nth-child(5)]:-translate-y-1 group-hover:[&>path:nth-child(4)]:-translate-y-0.5" : ""}>
        <path d="M14 80 Q60 62 106 80 Q109 92 96 94 L24 94 Q11 92 14 80Z" fill="#F3E6CF" stroke="#5C3317" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M23 66 Q60 50 97 66 Q100 77 89 80 Q60 70 31 80 Q20 77 23 66Z" fill="#7A4A2A" stroke="#5C3317" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M32 53 Q60 39 88 53 Q91 62 82 65 Q60 56 38 65 Q29 62 32 53Z" fill="#F5CE3E" stroke="#5C3317" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M41 41 Q60 31 79 41 Q81 49 74 52 Q60 45 46 52 Q39 49 41 41Z" fill="#FFF6EC" stroke="#5C3317" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M49 33 Q60 30 66 20 Q70 12 63 4 Q76 9 77 22 Q76 34 62 38 Q52 40 49 33Z" fill="#C8162F" stroke="#5C3317" strokeWidth="2.5" strokeLinejoin="round" />
      </g>
      <rect x="22" y="94" width="76" height="20" rx="5" fill="#5C3317" />
      <text x="60" y="108.5" textAnchor="middle" fontSize="11" fontFamily="var(--font-myriad), sans-serif" fontWeight="700" fill="#FFF6EC" letterSpacing=".5">
        desde 1988
      </text>
    </svg>
  );
}

export function Logo({ className = "", withText = true, animated = true, light = false }: Props) {
  return (
    <span className={`group inline-flex items-center gap-2 ${className}`}>
      <Swirl className="h-full w-auto shrink-0" animated={animated} />
      {withText && (
        <span className="flex flex-col leading-none">
          <span className={`font-logo text-[1.6em] font-bold tracking-wide ${light ? "text-crema" : "text-cafe dark:text-primary"}`} style={{ color: light ? undefined : "var(--primary)" }}>
            Rosinelda
          </span>
          <span className="mt-0.5 font-brand text-[0.55em] tracking-wide text-celeste">heladería · frutería · cafetería</span>
        </span>
      )}
    </span>
  );
}
