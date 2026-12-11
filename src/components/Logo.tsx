import { ICON_VIEWBOX, LOGO_PATHS, LOGO_VIEWBOX } from "./logo-paths";

/**
 * Logotipo oficial de Rosinelda, con los trazos vectoriales del manual de marca.
 * - `Logo`: logotipo horizontal completo (nombre, lema e ícono "desde 1988").
 * - `Swirl`: solo el ícono del helado con el sello "desde 1988".
 * El nombre usa `--logo-ink`, que cambia a crema en modo oscuro; `light` lo fuerza a crema
 * para fondos oscuros (barra del sitio público).
 */
type Props = { className?: string; light?: boolean; title?: string };

export function Swirl({ className = "", title = "Rosinelda, desde 1988" }: Props) {
  return (
    <svg viewBox={ICON_VIEWBOX} className={`w-auto ${className}`} role="img" aria-label={title} xmlns="http://www.w3.org/2000/svg">
      {LOGO_PATHS.filter((p) => p.icon).map((p, i) => (
        <path key={i} d={p.d} fill={p.fill} fillRule={p.evenOdd ? "evenodd" : undefined} />
      ))}
    </svg>
  );
}

export function Logo({ className = "", light = false, title = "Rosinelda, heladería, frutería y cafetería, desde 1988" }: Props) {
  return (
    <svg
      viewBox={LOGO_VIEWBOX}
      className={`group w-auto shrink-0 ${className}`}
      role="img"
      aria-label={title}
      xmlns="http://www.w3.org/2000/svg"
      style={light ? ({ "--logo-ink": "#fff6ec", "--logo-tag": "#8fd6ee" } as React.CSSProperties) : undefined}
    >
      {LOGO_PATHS.map((p, i) => (
        <path
          key={i}
          d={p.d}
          fill={p.role === "ink" ? "var(--logo-ink)" : p.role === "tag" ? "var(--logo-tag)" : p.fill}
          fillRule={p.evenOdd ? "evenodd" : undefined}
          className={p.icon ? "origin-bottom transition-transform duration-500 group-hover:-translate-y-0.5" : undefined}
        />
      ))}
    </svg>
  );
}
