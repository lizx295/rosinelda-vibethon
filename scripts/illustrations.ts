/**
 * Ilustraciones SVG para productos que no tienen fotografía
 * (sabores, conos, toppings y algunas bebidas). Sin emojis: solo vectores.
 */

const BG = "#FFF6EC";
const BROWN = "#5C3317";

function frame(inner: string, accent = "#F9E3EC"): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300" width="800" height="600">
  <rect width="400" height="300" fill="${BG}"/>
  <circle cx="200" cy="150" r="118" fill="${accent}"/>
  <g fill="none" stroke="${BROWN}" stroke-opacity=".08" stroke-width="2">
    <circle cx="200" cy="150" r="134"/><circle cx="200" cy="150" r="146"/>
  </g>
  ${inner}
</svg>`;
}

function shade(hex: string, amt: number): string {
  const n = parseInt(hex.slice(1), 16);
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v + amt)));
  const r = c(n >> 16), g = c((n >> 8) & 255), b = c(n & 255);
  return "#" + ((r << 16) | (g << 8) | b).toString(16).padStart(6, "0");
}

/** Bola de helado en un vasito */
export function scoop(color: string, accent?: string): string {
  const dark = shade(color, -38);
  const light = shade(color, 40);
  return frame(
    `
  <path d="M138 176 L262 176 L246 252 Q200 266 154 252 Z" fill="#FFFFFF" stroke="${BROWN}" stroke-width="5" stroke-linejoin="round"/>
  <path d="M148 200 H252" stroke="#E81F76" stroke-width="6"/>
  <path d="M128 176 Q122 150 146 138 Q150 98 200 92 Q250 98 254 138 Q278 150 272 176 Q260 186 246 178 Q232 190 216 180 Q200 192 184 180 Q168 190 154 178 Q140 186 128 176 Z" fill="${color}" stroke="${dark}" stroke-width="4" stroke-linejoin="round"/>
  <path d="M164 122 Q178 106 198 104" stroke="${light}" stroke-width="9" stroke-linecap="round" fill="none"/>
  <circle cx="232" cy="130" r="5" fill="${dark}" opacity=".5"/><circle cx="214" cy="150" r="4" fill="${dark}" opacity=".45"/><circle cx="176" cy="148" r="4" fill="${dark}" opacity=".4"/>`,
    accent ?? shade(color, 70),
  );
}

export function cone(kind: "galleta" | "waffle" | "canasta" | "vaso"): string {
  if (kind === "vaso") {
    return frame(
      `<path d="M140 96 H260 L246 246 Q200 258 154 246 Z" fill="#FFFFFF" stroke="${BROWN}" stroke-width="5" stroke-linejoin="round"/>
       <path d="M146 140 H254" stroke="#E81F76" stroke-width="8"/><path d="M150 168 H250" stroke="#6BC4E8" stroke-width="6"/>
       <rect x="132" y="84" width="136" height="16" rx="6" fill="#F5CE3E" stroke="${BROWN}" stroke-width="4"/>`,
      "#DDF1FA",
    );
  }
  if (kind === "canasta") {
    return frame(
      `<path d="M120 120 Q200 100 280 120 L256 220 Q200 240 144 220 Z" fill="#E2A65A" stroke="${BROWN}" stroke-width="5" stroke-linejoin="round"/>
       <path d="M132 150 Q200 136 268 150 M140 180 Q200 168 260 180 M150 206 Q200 198 250 206" stroke="${BROWN}" stroke-width="3" fill="none" opacity=".55"/>
       <path d="M170 112 L178 226 M200 106 V232 M230 112 L222 226" stroke="${BROWN}" stroke-width="3" opacity=".45"/>
       <path d="M114 122 Q132 104 150 120 Q168 102 186 116 Q204 100 222 116 Q240 102 256 120 Q272 106 286 122" fill="none" stroke="${BROWN}" stroke-width="5" stroke-linecap="round"/>`,
      "#FDEBC8",
    );
  }
  const fill = kind === "waffle" ? "#D9944A" : "#E8B36B";
  const grid =
    kind === "waffle"
      ? `<path d="M166 112 L214 236 M196 112 L226 196 M226 112 L238 150 M234 112 L186 236 M204 112 L174 196 M174 112 L162 150" stroke="${BROWN}" stroke-width="3" opacity=".5"/>`
      : `<path d="M170 130 L230 130 M176 160 L224 160 M184 190 L216 190" stroke="${BROWN}" stroke-width="3" opacity=".45"/>`;
  return frame(
    `<path d="M150 104 H250 L204 256 Q200 262 196 256 Z" fill="${fill}" stroke="${BROWN}" stroke-width="5" stroke-linejoin="round"/>${grid}
     <rect x="142" y="92" width="116" height="20" rx="10" fill="${shade(fill, -20)}" stroke="${BROWN}" stroke-width="5"/>`,
    "#FDEBC8",
  );
}

export function topping(kind: string): string {
  const shapes: Record<string, string> = {
    chantilly: `<path d="M150 220 H250 Q252 196 230 190 Q244 168 222 158 Q230 132 200 112 Q170 132 178 158 Q156 168 170 190 Q148 196 150 220 Z" fill="#FFFFFF" stroke="${BROWN}" stroke-width="4" stroke-linejoin="round"/><ellipse cx="200" cy="224" rx="64" ry="12" fill="#6BC4E8" opacity=".5"/>`,
    chocolate: `<path d="M120 120 Q200 96 280 120 Q276 150 256 152 Q250 196 238 160 Q226 150 214 156 Q206 214 194 160 Q180 150 166 158 Q156 186 148 156 Q124 150 120 120 Z" fill="#5C3317" stroke="#3B1F0C" stroke-width="4" stroke-linejoin="round"/>`,
    mora: `<path d="M120 120 Q200 96 280 120 Q276 150 256 152 Q250 196 238 160 Q226 150 214 156 Q206 214 194 160 Q180 150 166 158 Q156 186 148 156 Q124 150 120 120 Z" fill="#8E1F4F" stroke="#5E1033" stroke-width="4" stroke-linejoin="round"/>`,
    queso: `<g stroke="${BROWN}" stroke-width="3" stroke-linecap="round" fill="none">${Array.from({ length: 22 }, (_, i) => {
      const x = 140 + ((i * 37) % 120), y = 110 + ((i * 53) % 100);
      return `<path d="M${x} ${y} q8 -6 16 0" stroke="#F5CE3E"/>`;
    }).join("")}</g><path d="M140 220 Q200 200 260 220" stroke="${BROWN}" stroke-width="4" fill="none" opacity=".3"/>`,
    fresas: `<g>${[[170, 150], [226, 142], [198, 196]]
      .map(([x, y]) => `<path d="M${x} ${y - 30} Q${x + 34} ${y - 26} ${x + 22} ${y + 10} Q${x} ${y + 40} ${x - 22} ${y + 10} Q${x - 34} ${y - 26} ${x} ${y - 30} Z" fill="#F32735" stroke="#A3121D" stroke-width="3"/><path d="M${x - 14} ${y - 30} L${x} ${y - 42} L${x + 14} ${y - 30} Z" fill="#3E9A4A"/><circle cx="${x - 6}" cy="${y - 8}" r="2" fill="#F5CE3E"/><circle cx="${x + 8}" cy="${y + 4}" r="2" fill="#F5CE3E"/>`)
      .join("")}</g>`,
    barquillo: `<g transform="rotate(-24 200 150)"><rect x="186" y="70" width="28" height="160" rx="12" fill="#F5CE3E" stroke="${BROWN}" stroke-width="4"/><path d="M186 100 L214 112 M186 130 L214 142 M186 160 L214 172 M186 190 L214 202" stroke="${BROWN}" stroke-width="3" opacity=".5"/></g>`,
    granola: `<g>${Array.from({ length: 26 }, (_, i) => {
      const x = 140 + ((i * 41) % 120), y = 112 + ((i * 29) % 96);
      const c = ["#C98A3E", "#A86B2D", "#E2B56B"][i % 3];
      return `<ellipse cx="${x}" cy="${y}" rx="9" ry="6" fill="${c}" stroke="${BROWN}" stroke-width="2" transform="rotate(${i * 23} ${x} ${y})"/>`;
    }).join("")}</g>`,
    mani: `<g>${Array.from({ length: 14 }, (_, i) => {
      const x = 146 + ((i * 47) % 110), y = 116 + ((i * 31) % 90);
      return `<path d="M${x - 12} ${y} q0 -12 12 -10 q12 -2 12 10 q0 12 -12 10 q-12 2 -12 -10 Z" fill="#E2B56B" stroke="${BROWN}" stroke-width="2.5"/>`;
    }).join("")}</g>`,
    gomitas: `<g>${Array.from({ length: 10 }, (_, i) => {
      const x = 150 + ((i * 43) % 100), y = 118 + ((i * 37) % 84);
      const c = ["#E81F76", "#6BC4E8", "#F5CE3E", "#F32735", "#2B5597"][i % 5];
      return `<rect x="${x - 12}" y="${y - 12}" width="24" height="24" rx="8" fill="${c}" stroke="${BROWN}" stroke-width="2.5" transform="rotate(${i * 31} ${x} ${y})"/>`;
    }).join("")}</g>`,
    cereza: `<path d="M200 92 Q214 130 186 168 M200 92 Q222 128 236 168" stroke="#3E7A2E" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="184" cy="190" r="28" fill="#B3122A" stroke="#6E0816" stroke-width="4"/><circle cx="238" cy="190" r="28" fill="#C8162F" stroke="#6E0816" stroke-width="4"/><circle cx="176" cy="180" r="6" fill="#fff" opacity=".6"/><circle cx="230" cy="180" r="6" fill="#fff" opacity=".6"/>`,
  };
  return frame(shapes[kind] ?? shapes.chantilly, "#F9E3EC");
}

export function cup(kind: "cafe" | "jugo"): string {
  if (kind === "cafe") {
    return frame(
      `<path d="M140 120 H250 V200 Q250 236 214 236 H176 Q140 236 140 200 Z" fill="#FFFFFF" stroke="${BROWN}" stroke-width="5"/>
       <path d="M250 140 Q284 140 280 172 Q276 198 250 196" fill="none" stroke="${BROWN}" stroke-width="5"/>
       <ellipse cx="195" cy="124" rx="52" ry="10" fill="#5C3317"/>
       <path d="M176 104 Q168 88 180 74 M200 104 Q192 86 204 70 M224 104 Q216 88 228 74" stroke="${BROWN}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".5"/>
       <ellipse cx="196" cy="246" rx="80" ry="10" fill="${BROWN}" opacity=".15"/>`,
      "#F2E2CF",
    );
  }
  return frame(
    `<path d="M150 92 H250 L238 248 Q200 258 162 248 Z" fill="#FFF" stroke="${BROWN}" stroke-width="5" stroke-linejoin="round"/>
     <path d="M156 130 H244 L236 244 Q200 252 164 244 Z" fill="#F5A13E"/>
     <path d="M226 60 L214 200" stroke="#E81F76" stroke-width="8" stroke-linecap="round"/>
     <circle cx="252" cy="100" r="26" fill="#F5CE3E" stroke="${BROWN}" stroke-width="4"/><path d="M252 76 V124 M228 100 H276 M235 83 L269 117 M269 83 L235 117" stroke="${BROWN}" stroke-width="2" opacity=".5"/>`,
    "#FDEBC8",
  );
}
