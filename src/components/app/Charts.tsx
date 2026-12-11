"use client";
import { useState } from "react";

/**
 * Gráficos SVG propios. Una sola serie por gráfico → un solo color (var(--accent)),
 * barras finas (≤24px) con extremo redondeado de 4px, rejilla tenue, tooltip al pasar
 * el cursor y vista de tabla para accesibilidad.
 */
type Datum = { label: string; value: number; display: string; hint?: string };

function niceMax(v: number) {
  if (v <= 0) return 100;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Path de columna con extremo superior redondeado (4px) y base recta. */
function colPath(x: number, y: number, w: number, h: number) {
  const r = Math.min(4, h, w / 2);
  return `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;
}

export function ColumnChart({ data, height = 220, format, title }: { data: Datum[]; height?: number; format: (v: number) => string; title: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const [table, setTable] = useState(false);
  const W = 640, H = height, padL = 52, padB = 28, padT = 16;
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const plotW = W - padL - 8, plotH = H - padB - padT;
  const band = plotW / Math.max(1, data.length);
  const bw = Math.min(24, band * 0.6);
  const ticks = [0, 0.5, 1].map((t) => t * max);

  return (
    <div>
      <div className="mb-2 flex justify-end">
        <button onClick={() => setTable(!table)} className="text-xs text-muted underline-offset-2 hover:underline">
          {table ? "Ver gráfico" : "Ver tabla"}
        </button>
      </div>
      {table ? (
        <table className="w-full text-sm">
          <caption className="sr-only">{title}</caption>
          <tbody>
            {data.map((d) => (
              <tr key={d.label} className="border-b border-line last:border-0">
                <th className="py-1.5 text-left font-normal text-muted">{d.label}</th>
                <td className="tabular py-1.5 text-right">{d.display}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div className="relative">
          <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label={title} onMouseLeave={() => setHover(null)}>
            {ticks.map((t) => {
              const y = padT + plotH - (t / max) * plotH;
              return (
                <g key={t}>
                  <line x1={padL} x2={W - 8} y1={y} y2={y} stroke="var(--line)" strokeWidth="1" />
                  <text x={padL - 8} y={y + 4} textAnchor="end" fontSize="11" fill="var(--muted)">{format(t)}</text>
                </g>
              );
            })}
            {data.map((d, i) => {
              const h = (d.value / max) * plotH;
              const x = padL + i * band + (band - bw) / 2;
              const y = padT + plotH - h;
              const showLabel = data.length <= 14 || i % 2 === 0;
              return (
                <g key={d.label} onMouseEnter={() => setHover(i)}>
                  <rect x={padL + i * band} y={padT} width={band} height={plotH + padB} fill="transparent" />
                  {d.value > 0 && <path d={colPath(x, y, bw, h)} fill="var(--accent)" opacity={hover === null || hover === i ? 1 : 0.45} style={{ transition: "opacity .15s" }} />}
                  {showLabel && (
                    <text x={x + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="var(--muted)">{d.label}</text>
                  )}
                </g>
              );
            })}
          </svg>
          {hover !== null && data[hover] && (
            <div
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-surface px-2.5 py-1.5 text-xs shadow-soft"
              style={{ left: `${((padL + hover * band + band / 2) / W) * 100}%`, top: `${(padT / H) * 100}%` }}
            >
              <p className="text-muted">{data[hover].hint ?? data[hover].label}</p>
              <p className="tabular font-brand text-ink">{data[hover].display}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Barras horizontales (ranking). Valor en la punta; nombre en la fila. */
export function BarList({ data, title }: { data: Datum[]; title: string }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2.5" aria-label={title}>
      {data.map((d) => (
        <li key={d.label} className="group" title={d.hint ?? `${d.label}: ${d.display}`}>
          <div className="mb-1 flex justify-between gap-2 text-sm">
            <span className="truncate">{d.label}</span>
            <span className="tabular shrink-0 font-brand">{d.display}</span>
          </div>
          <div className="h-2.5 rounded-full bg-surface-2">
            <div className="h-full rounded-full bg-accent transition-all duration-700 group-hover:brightness-110" style={{ width: `${(d.value / max) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
