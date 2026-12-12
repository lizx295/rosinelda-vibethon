/**
 * Pantalla de espera temática: un cono al que le van cayendo bolas de helado,
 * con un mensaje que cambia. Solo CSS (sin JavaScript), así aparece al instante.
 */
export function Loader({ label = "Preparando tu helado", full = false }: { label?: string; full?: boolean }) {
  return (
    <div className={`grid place-items-center ${full ? "min-h-dvh bg-bg" : "min-h-[60vh]"}`} role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-5">
        <svg viewBox="0 0 120 170" className="loader-cone h-36 w-auto" aria-hidden>
          <ellipse cx="60" cy="164" rx="26" ry="4" fill="rgb(0 0 0 / .1)" className="loader-shadow" />
          <g className="loader-scoop loader-s3">
            <circle cx="60" cy="38" r="22" fill="#fff3d9" stroke="#5c300d" strokeWidth="3" />
            <ellipse cx="52" cy="30" rx="6" ry="3" fill="#fff" opacity=".7" />
          </g>
          <g className="loader-scoop loader-s2">
            <circle cx="60" cy="60" r="25" fill="#7a4520" stroke="#5c300d" strokeWidth="3" />
            <ellipse cx="51" cy="51" rx="7" ry="3.5" fill="#fff" opacity=".35" />
          </g>
          <g className="loader-scoop loader-s1">
            <circle cx="60" cy="82" r="28" fill="#f5a3c7" stroke="#5c300d" strokeWidth="3" />
            <ellipse cx="50" cy="72" rx="8" ry="4" fill="#fff" opacity=".5" />
          </g>
          <path d="M30 92 H90 L62 160 Q60 164 58 160 Z" fill="#d48a3c" stroke="#5c300d" strokeWidth="3" strokeLinejoin="round" />
          <path d="M38 100 l34 46 M50 96 l28 38 M82 100 l-34 46 M70 96 l-28 38" stroke="#9c5d1f" strokeWidth="2" />
          <circle cx="62" cy="14" r="6" fill="#c8102e" className="loader-scoop loader-s4" />
        </svg>
        <p className="font-display text-lg text-primary">
          {label}
          <span className="loader-dots" aria-hidden>
            <span>.</span><span>.</span><span>.</span>
          </span>
        </p>
      </div>
    </div>
  );
}
