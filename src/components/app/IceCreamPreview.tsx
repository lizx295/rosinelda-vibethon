/**
 * Vista previa ilustrada del helado mientras se arma: base, bolas apiladas con el color
 * de cada sabor y cada topping dibujado a su manera. Todo en SVG, sin imágenes externas.
 * Cada pieza nueva entra con una animación corta (respeta "reducir movimiento").
 */

type Part = { id: number; slug: string; color: string | null };

const W = 200;
const RIM = 150; // altura del borde de la base
const R = 33; // radio de cada bola

function shade(hex: string | null, f: number) {
  const h = (hex ?? "#f6e7b8").replace("#", "");
  const n = parseInt(h.length === 3 ? h.split("").map((c) => c + c).join("") : h, 16);
  const ch = (s: number) => Math.max(0, Math.min(255, Math.round(((n >> s) & 255) * f)));
  return `rgb(${ch(16)} ${ch(8)} ${ch(0)})`;
}

/** Generador pseudoaleatorio fijo: el mismo dibujo en cada render. */
function rng(seed: number) {
  let s = seed % 2147483647 || 1;
  return () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
}

/** Contorno de bola servida con cuchara: casi esférica, con la base rugosa donde se raspó. */
function scoopPath(cx: number, cy: number, r: number, seed: number) {
  const rand = rng(seed * 97 + 13);
  const n = 34;
  const pts = Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2; // 0 = derecha, PI/2 = abajo
    const bottom = Math.max(0, Math.sin(a)); // 1 en la base, 0 arriba
    const rough = bottom > 0.45 ? (rand() - 0.35) * 0.16 * bottom : (rand() - 0.5) * 0.035;
    const rr = r * (1 + rough) * (1 - bottom * 0.1);
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * 0.94] as const;
  });
  // Curva suave que pasa por todos los puntos (Catmull-Rom → Bézier)
  let d = `M${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n], p1 = pts[i], p2 = pts[(i + 1) % n], p3 = pts[(i + 2) % n];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d + "Z";
}

function scoopCenters(n: number, base: string | null) {
  const offs = [0, 6, -5];
  // La bola de abajo asoma por encima del borde del recipiente y el resto queda dentro
  const first = base === "canasta" ? 116 : base === "vaso" ? 118 : 124;
  return Array.from({ length: n }, (_, i) => ({ cx: W / 2 + offs[i], cy: first - i * (R * 0.8) }));
}

function Base({ slug }: { slug: string | null }) {
  if (slug === "vaso") {
    return (
      <g className="ic-pop">
        <path d="M58 146 H142 L130 246 Q100 252 70 246 Z" fill="#fffaf3" stroke="#5c300d" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M61 168 H139 L137 186 H63 Z" fill="#e81f76" />
        <path d="M55 140 H145 Q147 146 145 150 H55 Q53 146 55 140Z" fill="#fff" stroke="#5c300d" strokeWidth="2.5" />
        <text x="100" y="214" textAnchor="middle" fontSize="11" fontFamily="var(--font-myriad), sans-serif" fontWeight="700" fill="#5c300d">Rosinelda</text>
      </g>
    );
  }
  if (slug === "canasta") {
    return (
      <g className="ic-pop">
        <defs>
          <clipPath id="ic-canasta">
            <path d="M48 146 Q100 136 152 146 L138 206 Q100 222 62 206 Z" />
          </clipPath>
        </defs>
        <path d="M48 146 Q100 136 152 146 L138 206 Q100 222 62 206 Z" fill="#e2a65a" />
        <g clipPath="url(#ic-canasta)" stroke="#b87a34" strokeWidth="2" opacity=".8">
          {Array.from({ length: 12 }, (_, i) => <path key={`a${i}`} d={`M${30 + i * 12} 130 l60 100`} />)}
          {Array.from({ length: 12 }, (_, i) => <path key={`b${i}`} d={`M${30 + i * 12} 230 l60 -100`} />)}
        </g>
        <path d="M48 146 Q100 136 152 146 L138 206 Q100 222 62 206 Z" fill="none" stroke="#5c300d" strokeWidth="2.5" strokeLinejoin="round" />
        <path d="M44 146 q8 -8 16 0 q8 -8 16 0 q8 -8 16 0 q8 -8 16 0 q8 -8 16 0 q8 -8 16 0 q8 -8 16 0" fill="#eab468" stroke="#5c300d" strokeWidth="2" />
      </g>
    );
  }
  const waffle = slug === "cono-waffle";
  const known = slug === "cono-galleta" || waffle;
  return (
    <g className={known ? "ic-pop" : ""}>
      <defs>
        <clipPath id="ic-cono">
          <path d="M62 148 H138 L102 250 Q100 254 98 250 Z" />
        </clipPath>
      </defs>
      <path d="M62 148 H138 L102 250 Q100 254 98 250 Z" fill={known ? (waffle ? "#d48a3c" : "#ebbd73") : "none"} />
      {known && (
        <g clipPath="url(#ic-cono)" stroke={waffle ? "#9c5d1f" : "#c99146"} strokeWidth={waffle ? 2.5 : 1.6} opacity={waffle ? 0.9 : 0.6}>
          {Array.from({ length: waffle ? 10 : 6 }, (_, i) => <path key={`a${i}`} d={`M${40 + i * (waffle ? 14 : 22)} 140 l70 120`} />)}
          {Array.from({ length: waffle ? 10 : 6 }, (_, i) => <path key={`b${i}`} d={`M${40 + i * (waffle ? 14 : 22)} 260 l70 -120`} />)}
        </g>
      )}
      <path
        d="M62 148 H138 L102 250 Q100 254 98 250 Z"
        fill="none"
        stroke="#5c300d"
        strokeWidth="2.5"
        strokeLinejoin="round"
        strokeDasharray={known ? undefined : "6 6"}
        opacity={known ? 1 : 0.5}
      />
      {known && <path d="M60 146 Q100 156 140 146" fill="none" stroke="#5c300d" strokeWidth="2.5" />}
    </g>
  );
}

function Scoop({ cx, cy, color, seed, above }: { cx: number; cy: number; color: string | null; seed: number; above?: { cx: number; cy: number } }) {
  const fill = color ?? "#f6e7b8";
  const id = `ic-s${seed}`;
  const rand = rng(seed * 31 + 7);
  const d = scoopPath(cx, cy, R, seed);
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${cy + R}px` }}>
      <defs>
        <radialGradient id={`${id}-g`} cx="0.36" cy="0.3" r="0.78">
          <stop offset="0" stopColor={shade(fill, 1.16)} />
          <stop offset="0.55" stopColor={fill} />
          <stop offset="1" stopColor={shade(fill, 0.68)} />
        </radialGradient>
        <clipPath id={`${id}-c`}>
          <path d={d} />
        </clipPath>
      </defs>
      {/* sombra que la bola proyecta sobre lo que tiene debajo */}
      <path d={d} fill={`url(#${id}-g)`} />
      <g clipPath={`url(#${id}-c)`}>
        {/* textura cremosa: pequeños surcos y burbujas como helado recién servido */}
        {Array.from({ length: 14 }, (_, i) => {
          const a = rand() * Math.PI * 2;
          const dist = R * Math.sqrt(rand()) * 0.85;
          const x = cx + Math.cos(a) * dist, y = cy + Math.sin(a) * dist;
          const len = 4 + rand() * 7;
          return <path key={`s${i}`} d={`M${x} ${y} q${len / 2} ${-2 - rand() * 2} ${len} 0`} fill="none" stroke={shade(fill, 0.8)} strokeWidth="1.3" strokeLinecap="round" opacity=".5" />;
        })}
        {Array.from({ length: 9 }, (_, i) => (
          <circle key={`b${i}`} cx={cx + (rand() - 0.5) * R * 1.5} cy={cy + (rand() - 0.3) * R * 1.2} r={0.8 + rand() * 1.3} fill={shade(fill, 0.72)} opacity=".45" />
        ))}
        {/* sombra suave donde se apoya la bola de arriba (contacto natural, sin bordes duros) */}
        {above && <ellipse cx={above.cx} cy={above.cy + R * 0.78} rx={R * 0.95} ry={R * 0.42} fill="rgb(70 35 12 / .32)" filter="url(#ic-soft)" />}
        {/* sombreado inferior suave */}
        <ellipse cx={cx + R * 0.15} cy={cy + R * 0.95} rx={R * 1.1} ry={R * 0.55} fill={shade(fill, 0.7)} opacity=".35" filter="url(#ic-soft)" />
        {/* brillo principal y reflejo suave */}
        <ellipse cx={cx - R * 0.38} cy={cy - R * 0.48} rx={R * 0.34} ry={R * 0.17} fill="#fff" opacity=".5" transform={`rotate(-30 ${cx - R * 0.38} ${cy - R * 0.48})`} />
        <circle cx={cx - R * 0.12} cy={cy - R * 0.66} r={R * 0.06} fill="#fff" opacity=".7" />
      </g>
      <path d={d} fill="none" stroke={shade(fill, 0.6)} strokeWidth="1.2" opacity=".45" />
    </g>
  );
}

function Sauce({ cx, cy, color, seed }: { cx: number; cy: number; color: string; seed: number }) {
  const r = rng(seed);
  const y = cy - R * 0.32;
  const drips = [-0.55, -0.05, 0.45].map((k) => ({ x: cx + k * R + (r() - 0.5) * 6, len: 10 + r() * 16 }));
  return (
    <g className="ic-draw" fill="none" stroke={color} strokeLinecap="round" strokeLinejoin="round">
      <path d={`M${cx - R * 0.95} ${y + 6} Q${cx - R * 0.5} ${y - 10} ${cx} ${y} T${cx + R * 0.95} ${y + 4}`} strokeWidth="7" pathLength={1} />
      {drips.map((d, i) => (
        <path key={i} d={`M${d.x} ${y + 2} v${d.len}`} strokeWidth="6" pathLength={1} />
      ))}
    </g>
  );
}

function Cheese({ centers }: { centers: { cx: number; cy: number }[] }) {
  const r = rng(77);
  return (
    <g className="ic-pop" stroke="#fffdf6" strokeWidth="2.4" strokeLinecap="round">
      {centers.flatMap((c, k) =>
        Array.from({ length: 16 }, (_, i) => {
          const a = Math.PI * (1.05 + r() * 0.9);
          const d = R * (0.25 + r() * 0.65);
          const x = c.cx + Math.cos(a) * d;
          const y = c.cy + Math.sin(a) * d;
          const rot = r() * 180;
          return <path key={`${k}-${i}`} d={`M${x} ${y} l${Math.cos(rot) * 5} ${Math.sin(rot) * 5}`} />;
        }),
      )}
    </g>
  );
}

function Bits({ cx, cy, kind }: { cx: number; cy: number; kind: "granola" | "mani" | "gomitas" }) {
  const r = rng(kind === "granola" ? 11 : kind === "mani" ? 23 : 37);
  const colors = kind === "gomitas" ? ["#ff4d6d", "#ffd23f", "#3bceac", "#7b61ff", "#ff8c42"] : kind === "granola" ? ["#c8893d", "#a8682a", "#e0b062"] : ["#d9a35f", "#c48a45"];
  return (
    <g className="ic-pop">
      {Array.from({ length: kind === "gomitas" ? 11 : 14 }, (_, i) => {
        const a = Math.PI * (1.08 + r() * 0.84);
        const d = R * (0.2 + r() * 0.72);
        const x = cx + Math.cos(a) * d;
        const y = cy + Math.sin(a) * d;
        const c = colors[i % colors.length];
        const rot = r() * 180;
        if (kind === "gomitas") return <rect key={i} x={x - 4} y={y - 2.5} width="8" height="5" rx="2.5" fill={c} stroke="rgb(0 0 0 / .15)" transform={`rotate(${rot} ${x} ${y})`} />;
        if (kind === "mani") return <ellipse key={i} cx={x} cy={y} rx="3.2" ry="2.3" fill={c} stroke="#8a5a26" strokeWidth=".8" transform={`rotate(${rot} ${x} ${y})`} />;
        return <path key={i} d={`M${x - 3} ${y} l2.5 -2.6 l3.4 .8 l.6 3 l-3.2 1.6 Z`} fill={c} transform={`rotate(${rot} ${x} ${y})`} />;
      })}
    </g>
  );
}

function Strawberries({ cx, cy }: { cx: number; cy: number }) {
  const slices = [
    { x: cx - R * 0.95, y: cy + 4, rot: -35 },
    { x: cx + R * 0.95, y: cy + 2, rot: 30 },
    { x: cx + R * 0.15, y: cy - R * 0.85, rot: 8 },
  ];
  return (
    <g className="ic-pop">
      {slices.map((s, i) => (
        <g key={i} transform={`translate(${s.x} ${s.y}) rotate(${s.rot})`}>
          <path d="M0 -12 C9 -12 12 -2 8 6 C5 11 2 13 0 14 C-2 13 -5 11 -8 6 C-12 -2 -9 -12 0 -12Z" fill="#e2384d" stroke="#9e1b2e" strokeWidth="1.2" />
          <path d="M0 -8 C5 -8 7 -2 5 4 C3 8 1 9 0 10 C-1 9 -3 8 -5 4 C-7 -2 -5 -8 0 -8Z" fill="#ff8a8f" opacity=".8" />
          {[[-3, -3], [3, -2], [0, 2], [-2, 6], [2.5, 5]].map(([x, y], k) => <circle key={k} cx={x} cy={y} r=".9" fill="#ffe08a" />)}
        </g>
      ))}
    </g>
  );
}

function Wafers({ cx, cy }: { cx: number; cy: number }) {
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${cy}px` }}>
      {[{ x: cx - 14, rot: -20 }, { x: cx + 16, rot: 18 }].map((w, i) => (
        <g key={i} transform={`translate(${w.x} ${cy - R * 0.3}) rotate(${w.rot})`}>
          <rect x="-5" y="-62" width="10" height="64" rx="5" fill="#f0c66a" stroke="#b9822c" strokeWidth="1.5" />
          {[-52, -40, -28, -16].map((y) => <path key={y} d={`M-5 ${y} l10 -5`} stroke="#c9913a" strokeWidth="1.4" />)}
        </g>
      ))}
    </g>
  );
}

function Chantilly({ cx, top }: { cx: number; top: number }) {
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${top + 6}px` }} fill="#fffaf2" stroke="#e6d5bf" strokeWidth="1.6">
      <path d={`M${cx - 24} ${top + 6} q24 -16 48 0 q-6 8 -24 8 q-18 0 -24 -8Z`} />
      <path d={`M${cx - 17} ${top - 3} q17 -13 34 0 q-5 7 -17 7 q-12 0 -17 -7Z`} />
      <path d={`M${cx - 10} ${top - 11} q10 -10 20 0 q-4 6 -10 6 q-6 0 -10 -6Z`} />
      <path d={`M${cx - 3} ${top - 16} q3 -9 8 -12 q-1 7 -2 12Z`} />
    </g>
  );
}

function Cherry({ cx, top }: { cx: number; top: number }) {
  return (
    <g className="ic-pop" style={{ transformOrigin: `${cx}px ${top}px` }}>
      <path d={`M${cx + 1} ${top - 8} q2 -14 12 -20`} fill="none" stroke="#3f7d2c" strokeWidth="2.2" strokeLinecap="round" />
      <circle cx={cx} cy={top} r="9" fill="#c8102e" stroke="#7a0a1c" strokeWidth="1.4" />
      <ellipse cx={cx - 3} cy={top - 3} rx="2.6" ry="1.6" fill="#fff" opacity=".6" />
    </g>
  );
}

export function IceCreamPreview({ base, flavors, toppings, className = "" }: { base: Part | null; flavors: Part[]; toppings: Part[]; className?: string }) {
  const baseSlug = base?.slug ?? null;
  const centers = scoopCenters(flavors.length, baseSlug);
  const top = centers.at(-1) ?? { cx: W / 2, cy: RIM - 16 };
  const has = (slug: string) => toppings.some((t) => t.slug === slug);
  const topY = flavors.length ? top.cy - R : RIM - 4;
  const creamTop = has("top-chantilly") ? topY - 20 : topY;

  return (
    <svg viewBox={`0 -40 ${W} 302`} className={className} role="img" aria-label="Vista previa del helado">
      <defs>
        <filter id="ic-soft" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="3.5" />
        </filter>
      </defs>
      <ellipse cx="100" cy={baseSlug === "canasta" ? 216 : 254} rx="46" ry="5" fill="rgb(0 0 0 / .12)" />
      {/* Los barquillos van detrás de la bola de arriba, como clavados */}
      {has("top-barquillo") && flavors.length > 0 && <Wafers cx={top.cx} cy={top.cy} />}
      {flavors.map((f, i) => (
        <Scoop key={`${i}-${f.id}`} cx={centers[i].cx} cy={centers[i].cy} color={f.color} seed={i * 50 + f.id} above={centers[i + 1]} />
      ))}
      {/* El recipiente va delante: la bola de abajo queda dentro, tapada por el borde */}
      <Base slug={baseSlug} />
      {flavors.length > 0 && (
        <>
          {has("top-chocolate") && <Sauce cx={top.cx} cy={top.cy} color="#4a230c" seed={5} />}
          {has("top-mora") && <Sauce cx={top.cx} cy={top.cy + 6} color="#8a1538" seed={9} />}
          {has("top-queso") && <Cheese centers={centers} />}
          {has("top-granola") && <Bits cx={top.cx} cy={top.cy} kind="granola" />}
          {has("top-mani") && <Bits cx={top.cx} cy={top.cy + 4} kind="mani" />}
          {has("top-gomitas") && <Bits cx={top.cx} cy={top.cy - 2} kind="gomitas" />}
          {has("top-fresas") && <Strawberries cx={top.cx} cy={top.cy} />}
          {has("top-chantilly") && <Chantilly cx={top.cx} top={topY} />}
          {has("top-cereza") && <Cherry cx={top.cx + 2} top={creamTop - 6} />}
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
