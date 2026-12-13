/**
 * Vista previa ilustrada del helado mientras se arma, en estilo plano (sin contornos):
 * bolas de dos tonos con brillo y puntitos agrupadas sobre el recipiente, una de ellas
 * derritiéndose, y cada topping dibujado a su manera. Todo en SVG, sin imágenes externas.
 * Cada pieza nueva entra con una animación corta (respeta "reducir movimiento").
 */

type Part = { id: number; slug: string; color: string | null };
type Pt = { cx: number; cy: number };

const W = 200;
const RIM = 150; // borde superior del recipiente
const R = 34; // radio de cada bola

function rgb(hex: string | null) {
  const h = (hex ?? "#f6e7b8").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
/** Oscurece (k < 1). */
function shade(hex: string | null, k: number) {
  const [r, g, b] = rgb(hex).map((v) => Math.max(0, Math.min(255, Math.round(v * k))));
  return `rgb(${r} ${g} ${b})`;
}
/** Aclara hacia el blanco (k entre 0 y 1). */
function tint(hex: string | null, k: number) {
  const [r, g, b] = rgb(hex).map((v) => Math.round(v + (255 - v) * k));
  return `rgb(${r} ${g} ${b})`;
}

/** Generador pseudoaleatorio fijo: el mismo dibujo en cada render. */
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/**
 * Posición de cada bola, en el orden en que se eligieron:
 * 1 → al centro · 2 → lado a lado · 3 → dos abajo y la tercera arriba, por detrás.
 */
function layout(n: number): Pt[] {
  const y = RIM - 12;
  if (n === 1) return [{ cx: 100, cy: y }];
  if (n === 2) return [{ cx: 79, cy: y - 2 }, { cx: 122, cy: y }];
  if (n >= 3) return [{ cx: 77, cy: y }, { cx: 124, cy: y + 2 }, { cx: 101, cy: y - 40 }];
  return [];
}

/* ---------------------------------------------------------------- recipientes */

function Lattice({ clip, color, step, width }: { clip: string; color: string; step: number; width: number }) {
  return (
    <g clipPath={`url(#${clip})`} stroke={color} strokeWidth={width} opacity=".85">
      {Array.from({ length: 14 }, (_, i) => <path key={`a${i}`} d={`M${10 + i * step} 130 l90 140`} />)}
      {Array.from({ length: 14 }, (_, i) => <path key={`b${i}`} d={`M${10 + i * step} 270 l90 -140`} />)}
    </g>
  );
}

function Base({ slug }: { slug: string | null }) {
  if (slug === "vaso") {
    return (
      <g className="ic-pop">
        <path d="M56 146 H144 L133 248 Q100 254 67 248 Z" fill="#fffaf3" />
        <path d="M118 146 H144 L133 248 Q124 250 112 251 Z" fill="#f1e7da" />
        <path d="M61 176 H139 L137 196 H63 Z" fill="#e81f76" />
        <path d="M52 140 H148 V152 H52 Z" fill="#f6ede1" />
        <text x="100" y="225" textAnchor="middle" fontSize="11" fontFamily="var(--font-myriad), sans-serif" fontWeight="700" fill="#5c300d">Rosinelda</text>
      </g>
    );
  }
  if (slug === "canasta") {
    const d = "M48 146 H152 L138 232 Q100 242 62 232 Z";
    return (
      <g className="ic-pop">
        <defs>
          <clipPath id="ic-canasta"><path d={d} /></clipPath>
        </defs>
        <path d={d} fill="#f5c873" />
        <Lattice clip="ic-canasta" color="#e7a648" step={13} width={4} />
        <path d="M122 146 H152 L138 232 Q130 236 118 238 Z" fill="#000" opacity=".06" />
      </g>
    );
  }
  const waffle = slug === "cono-waffle";
  const known = slug === "cono-galleta" || waffle;
  const d = "M56 146 H144 L104 252 Q100 258 96 252 Z";
  if (!known) {
    return <path d={d} fill="none" stroke="currentColor" strokeWidth="2.5" strokeDasharray="6 6" opacity=".3" strokeLinejoin="round" />;
  }
  return (
    <g className="ic-pop">
      <defs>
        <clipPath id="ic-cono"><path d={d} /></clipPath>
      </defs>
      <path d={d} fill={waffle ? "#f1b862" : "#f7d595"} />
      <Lattice clip="ic-cono" color={waffle ? "#d9913a" : "#e9b867"} step={waffle ? 12 : 18} width={waffle ? 4 : 3} />
      <path d="M118 146 H144 L104 252 Q102 255 100 256 Z" fill="#000" opacity=".06" />
    </g>
  );
}

function floorY(slug: string | null) {
  return slug === "canasta" ? 240 : slug === "vaso" ? 254 : 260;
}

/* --------------------------------------------------------------------- bolas */

function Scoop({ cx, cy, color, seed }: Pt & { color: string | null; seed: number }) {
  const c = color ?? "#f6e7b8";
  const id = `ic-s${seed}`;
  const rand = rng(seed * 31 + 7);
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${cy + R}px` }}>
      <defs>
        <clipPath id={id}><circle cx={cx} cy={cy} r={R} /></clipPath>
      </defs>
      {/* tono oscuro de fondo: queda como media luna abajo a la derecha */}
      <circle cx={cx} cy={cy} r={R} fill={shade(c, 0.84)} />
      <g clipPath={`url(#${id})`}>
        <circle cx={cx - R * 0.08} cy={cy - R * 0.1} r={R * 0.93} fill={c} />
        {/* borde de la base, donde la cuchara la aplastó */}
        <ellipse cx={cx} cy={cy + R * 0.95} rx={R} ry={R * 0.3} fill={shade(c, 0.86)} />
        {/* luz suave arriba a la izquierda */}
        <circle cx={cx - R * 0.32} cy={cy - R * 0.38} r={R * 0.5} fill={tint(c, 0.4)} opacity=".45" />
        {/* puntitos de fruta o cacao */}
        {Array.from({ length: 9 }, (_, i) => {
          const a = rand() * Math.PI * 2;
          const dist = R * (0.15 + rand() * 0.65);
          return <circle key={i} cx={cx + Math.cos(a) * dist} cy={cy + Math.sin(a) * dist * 0.8} r={0.9 + rand() * 0.9} fill={shade(c, 0.62)} opacity=".7" />;
        })}
      </g>
      {/* brillo */}
      <ellipse cx={cx - R * 0.45} cy={cy - R * 0.42} rx={R * 0.17} ry={R * 0.1} fill="#fff" opacity=".8" transform={`rotate(-35 ${cx - R * 0.45} ${cy - R * 0.42})`} />
    </g>
  );
}

/** Helado derritiéndose: gotas que caen de la bola sobre el recipiente. */
function Melt({ cx, cy, color }: Pt & { color: string | null }) {
  const c = shade(color, 0.93);
  const y = cy + R * 0.5;
  const drops = [
    { x: cx + R * 0.7, w: 11, len: 18 },
    { x: cx + R * 0.36, w: 13, len: 34 },
    { x: cx + R * 0.04, w: 10, len: 22 },
  ];
  let d = `M${cx - R * 0.3} ${y - 12} L${cx + R * 0.95} ${y - 12} L${cx + R * 0.92} ${y}`;
  for (const { x, w, len } of drops) d += ` L${x + w / 2} ${y} V${y + len} a${w / 2} ${w / 2} 0 0 1 ${-w} 0 V${y}`;
  d += ` L${cx - R * 0.3} ${y} Z`;
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${y}px` }}>
      <path d={d} fill={c} />
      {drops.map(({ x, w, len }, i) => (
        <rect key={i} x={x - w / 2 + 2} y={y + len * 0.35} width="2.2" height={len * 0.45} rx="1.1" fill="#fff" opacity=".35" />
      ))}
    </g>
  );
}

/* ------------------------------------------------------------------ toppings */

/** Salsa en capa sobre la bola de arriba, con chorreados. */
function Sauce({ cx, cy, color, gloss, seed }: Pt & { color: string; gloss: string; seed: number }) {
  const r = R + 1.5;
  const rand = rng(seed);
  const y = cy - 4;
  const drops = [0.62, 0.22, -0.2, -0.58].map((k) => ({ x: cx + k * R, w: 7 + rand() * 3, len: 6 + rand() * 16 }));
  let d = `M${cx - r} ${y} A${r} ${r} 0 0 1 ${cx + r} ${y}`;
  for (const { x, w, len } of drops) d += ` L${x + w / 2} ${y + 2} V${y + len} a${w / 2} ${w / 2} 0 0 1 ${-w} 0 V${y + 2}`;
  d += ` L${cx - r} ${y} Z`;
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${cy - R}px` }}>
      <defs>
        <clipPath id={`ic-sauce-${seed}`}><circle cx={cx} cy={cy} r={R + 14} /></clipPath>
      </defs>
      <path d={d} fill={color} clipPath={`url(#ic-sauce-${seed})`} />
      <path d={`M${cx - R * 0.6} ${cy - R * 0.62} q${R * 0.3} -${R * 0.28} ${R * 0.7} -${R * 0.26}`} stroke={gloss} strokeWidth="4" fill="none" strokeLinecap="round" opacity=".8" />
    </g>
  );
}

function Cream({ cx, top }: { cx: number; top: number }) {
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${top}px` }}>
      {[0, 1, 2].map((k) => {
        const w = 22 - k * 7;
        const y = top + 4 - k * 9;
        return (
          <g key={k}>
            <path d={`M${cx - w} ${y} q0 -10 ${w} -10 q${w} 0 ${w} 10 q-${w} 7 -${w * 2} 0Z`} fill="#fffdf8" />
            <path d={`M${cx + w * 0.15} ${y + 3.4} q${w * 0.6} -0.6 ${w * 0.85} -3.4 q0 -6 -${w * 0.4} -8.6 q${w * 0.7} 4 ${w * 0.55} 12Z`} fill="#eee3d3" />
          </g>
        );
      })}
      <path d={`M${cx - 2} ${top - 20} q2 -9 9 -12 q-3 6 -3 12Z`} fill="#fffdf8" />
    </g>
  );
}

function Cherry({ cx, top }: { cx: number; top: number }) {
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${top}px` }}>
      <path d={`M${cx + 1} ${top - 9} q-1 -20 16 -34`} stroke="#6f9a3c" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d={`M${cx + 13} ${top - 40} q2 -2 6 -3`} stroke="#7a4a2a" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d={`M${cx} ${top + 9} c-10 0 -14 -7 -13 -12 c1 -6 7 -8 11 -5 c1 1 3 1 4 0 c4 -3 10 -1 11 5 c1 5 -3 12 -13 12Z`} fill="#d92a30" />
      <path d={`M${cx + 3} ${top - 6} c4 -2 8 0 9 4 c1 5 -2 10 -9 11 c4 -3 5 -9 0 -15Z`} fill="#b81d25" />
      <ellipse cx={cx - 6} cy={top - 3} rx="3.2" ry="2" fill="#fff" opacity=".85" transform={`rotate(-30 ${cx - 6} ${top - 3})`} />
    </g>
  );
}

/** Barquillo a rayas clavado en una bola. */
function Wafer({ cx, cy, color }: Pt & { color: string | null }) {
  const bx = cx + R * 0.3;
  const by = cy - R * 0.45;
  return (
    <g className="ic-pop" style={{ transformOrigin: `${bx}px ${by}px` }}>
      <g transform={`translate(${bx} ${by}) rotate(28)`}>
        <defs>
          <clipPath id="ic-wafer"><rect x="-6.5" y="-78" width="13" height="80" rx="3" /></clipPath>
        </defs>
        <rect x="-6.5" y="-78" width="13" height="80" rx="3" fill="#f6cf72" />
        <g clipPath="url(#ic-wafer)" stroke="#6e3a1a" strokeWidth="6">
          {Array.from({ length: 8 }, (_, i) => <path key={i} d={`M-12 ${-70 + i * 12} l24 -12`} />)}
        </g>
        <ellipse cx="0" cy="-78" rx="6.5" ry="3" fill="#5a2e12" />
      </g>
      {/* montoncito de helado donde entra el barquillo */}
      <ellipse cx={bx} cy={by + 1} rx="8" ry="4.5" fill={color ?? "#f6e7b8"} />
    </g>
  );
}

function Strawberries({ cx, cy }: Pt) {
  const halves = [
    { x: cx - R * 0.78, y: cy - R * 0.32, rot: -32 },
    { x: cx + R * 0.82, y: cy - R * 0.2, rot: 30 },
  ];
  return (
    <g className="ic-pop">
      {halves.map((s, i) => (
        <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.rot})`}>
          <path d="M0 -12 C9 -12 12 -3 9 5 C6 11 2 13 0 13 C-2 13 -6 11 -9 5 C-12 -3 -9 -12 0 -12Z" fill="#e8384f" />
          <path d="M0 -7 C5 -7 7 -2 5 3 C3 7 1 8 0 8 C-1 8 -3 7 -5 3 C-7 -2 -5 -7 0 -7Z" fill="#ff99a2" />
          {[[-3, -2], [3, -1], [0, 3], [-2, 6], [2.5, 5.5]].map(([x, y], k) => <ellipse key={k} cx={x} cy={y} rx=".8" ry="1.2" fill="#ffe7a6" />)}
          <path d="M-6 -12 q3 -5 6 -1 q3 -4 6 1 q-6 2 -12 0Z" fill="#5aa13c" />
        </g>
      ))}
    </g>
  );
}

function Cheese({ pts }: { pts: Pt[] }) {
  const rand = rng(77);
  return (
    <g className="ic-pop" strokeLinecap="round">
      {pts.flatMap((c, k) =>
        Array.from({ length: 12 }, (_, i) => {
          const a = Math.PI * (1.1 + rand() * 0.8);
          const d = R * (0.2 + rand() * 0.6);
          const x = c.cx + Math.cos(a) * d;
          const y = c.cy + Math.sin(a) * d;
          const dx = (rand() - 0.5) * 9;
          const dy = (rand() - 0.5) * 5;
          return (
            <g key={`${k}-${i}`}>
              <path d={`M${x + 0.8} ${y + 1} l${dx} ${dy}`} stroke="#e6dac2" strokeWidth="2.6" />
              <path d={`M${x} ${y} l${dx} ${dy}`} stroke="#fffdf6" strokeWidth="2.6" />
            </g>
          );
        }),
      )}
    </g>
  );
}

function Bits({ cx, cy, kind }: Pt & { kind: "granola" | "mani" | "gomitas" }) {
  const rand = rng(kind === "granola" ? 11 : kind === "mani" ? 23 : 37);
  const colors = kind === "gomitas" ? ["#ff4d6d", "#ffd23f", "#3bceac", "#7b61ff", "#ff8c42"] : kind === "granola" ? ["#c8893d", "#a8682a", "#e0b062"] : ["#e2b06e", "#c98f4c"];
  return (
    <g className="ic-pop">
      {Array.from({ length: kind === "gomitas" ? 10 : 13 }, (_, i) => {
        const a = Math.PI * (1.08 + rand() * 0.84);
        const d = R * (0.2 + rand() * 0.7);
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        const c = colors[i % colors.length];
        const rot = rand() * 180;
        if (kind === "gomitas") return <rect key={i} x={x - 4} y={y - 2.5} width="8" height="5" rx="2.5" fill={c} transform={`rotate(${rot} ${x} ${y})`} />;
        if (kind === "mani") return <ellipse key={i} cx={x} cy={y} rx="3.2" ry="2.3" fill={c} transform={`rotate(${rot} ${x} ${y})`} />;
        return <path key={i} d={`M${x - 3} ${y} l2.5 -2.6 l3.4 .8 l.6 3 l-3.2 1.6 Z`} fill={c} transform={`rotate(${rot} ${x} ${y})`} />;
      })}
    </g>
  );
}

/* ------------------------------------------------------------------ conjunto */

export function IceCreamPreview({ base, flavors, toppings, className = "" }: { base: Part | null; flavors: Part[]; toppings: Part[]; className?: string }) {
  const baseSlug = base?.slug ?? null;
  const pts = layout(Math.min(flavors.length, 3));
  const scoops = flavors.slice(0, 3).map((f, i) => ({ ...pts[i], f, i }));
  // La bola de arriba se dibuja primero (queda detrás de las de abajo)
  const drawOrder = [...scoops].sort((a, b) => a.cy - b.cy);
  const top = drawOrder[0];
  const right = [...scoops].sort((a, b) => b.cx - a.cx)[0];
  // Se derrite la bola de abajo a la derecha (o la única)
  const melting = [...scoops].filter((s) => s !== top || scoops.length === 1).sort((a, b) => b.cx - a.cx)[0];
  const has = (slug: string) => toppings.some((t) => t.slug === slug);
  const topY = top ? top.cy - R : RIM;
  const creamTop = has("top-chantilly") ? topY - 22 : topY;

  return (
    <svg viewBox={`0 -50 ${W} 316`} className={className} role="img" aria-label="Vista previa del helado">
      <ellipse cx="100" cy={floorY(baseSlug)} rx="50" ry="5" fill="rgb(0 0 0 / .08)" />
      <Base slug={baseSlug} />
      {melting && <Melt key={`m-${melting.f.id}-${melting.i}`} cx={melting.cx} cy={melting.cy} color={melting.f.color} />}
      {drawOrder.map((s) => (
        <Scoop key={`${s.i}-${s.f.id}`} cx={s.cx} cy={s.cy} color={s.f.color} seed={s.i * 50 + s.f.id} />
      ))}
      {top && (
        <>
          {has("top-chocolate") && <Sauce cx={top.cx} cy={top.cy} color="#4a230c" gloss="#8a5a3a" seed={5} />}
          {has("top-mora") && <Sauce cx={top.cx} cy={top.cy + 5} color="#7d1340" gloss="#c0507f" seed={9} />}
          {has("top-queso") && <Cheese pts={scoops} />}
          {has("top-granola") && <Bits cx={top.cx} cy={top.cy} kind="granola" />}
          {has("top-mani") && <Bits cx={top.cx} cy={top.cy + 4} kind="mani" />}
          {has("top-gomitas") && <Bits cx={top.cx} cy={top.cy - 2} kind="gomitas" />}
          {has("top-fresas") && <Strawberries cx={top.cx} cy={top.cy} />}
          {has("top-barquillo") && right && <Wafer cx={right.cx} cy={right.cy} color={right.f.color} />}
          {has("top-chantilly") && <Cream cx={top.cx} top={topY} />}
          {has("top-cereza") && <Cherry cx={top.cx + 1} top={creamTop - 4} />}
        </>
      )}
      {!flavors.length && toppings.length > 0 && (
        <text x="100" y="40" textAnchor="middle" fontSize="11" fill="currentColor" opacity=".6">
          Elige un sabor para ver los toppings
        </text>
      )}
    </svg>
  );
}
