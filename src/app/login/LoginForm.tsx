"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Field, Input } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Mood = "hola" | "mira" | "tapa" | "espia" | "feliz" | "triste";

/** Mascota: un helado con carita que reacciona a lo que haces en el formulario. */
function Mascot({ mood }: { mood: Mood }) {
  const covering = mood === "tapa" || mood === "espia";
  return (
    <svg viewBox="0 0 160 150" className={`h-32 w-auto drop-shadow-lg ${mood === "triste" ? "animate-shake" : mood === "feliz" ? "mascot-jump" : "mascot-idle"}`} aria-hidden>
      {/* bolas */}
      <circle cx="80" cy="40" r="30" fill="#fff3d9" stroke="#5c300d" strokeWidth="3.5" />
      <path d="M52 52 q8 10 16 2 q8 10 16 0 q8 10 16 2 q6 6 10 -4" fill="none" stroke="#5c300d" strokeWidth="3" strokeLinecap="round" />
      <circle cx="80" cy="84" r="40" fill="#f5a3c7" stroke="#5c300d" strokeWidth="3.5" />
      <ellipse cx="62" cy="66" rx="10" ry="5" fill="#fff" opacity=".55" transform="rotate(-25 62 66)" />
      {/* chispitas */}
      {[[60, 26, "#e81f76"], [92, 22, "#71c7e2"], [100, 44, "#f5c242"], [70, 48, "#8bc34a"]].map(([x, y, c], i) => (
        <rect key={i} x={x as number} y={y as number} width="8" height="3" rx="1.5" fill={c as string} transform={`rotate(${i * 40 - 30} ${x} ${y})`} />
      ))}
      <circle cx="82" cy="8" r="7" fill="#c8102e" stroke="#7a0a1c" strokeWidth="2" />
      <path d="M84 2 q4 -6 10 -6" stroke="#3f7d2c" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* cono */}
      <path d="M44 112 H116 L82 148 Q80 150 78 148 Z" fill="#d48a3c" stroke="#5c300d" strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M56 114 l22 26 M72 114 l14 18 M104 114 l-22 26 M88 114 l-14 18" stroke="#9c5d1f" strokeWidth="2.2" />
      {/* cachetes */}
      <ellipse cx="56" cy="96" rx="7" ry="4" fill="#e81f76" opacity=".35" />
      <ellipse cx="104" cy="96" rx="7" ry="4" fill="#e81f76" opacity=".35" />
      {/* ojos */}
      {mood === "feliz" ? (
        <g stroke="#3b1d08" strokeWidth="3.5" fill="none" strokeLinecap="round">
          <path d="M60 86 q6 -8 12 0" />
          <path d="M88 86 q6 -8 12 0" />
        </g>
      ) : (
        <g fill="#3b1d08" className="mascot-blink">
          <ellipse cx={mood === "mira" ? 68 : 66} cy={mood === "mira" ? 90 : 86} rx="5" ry="6.5" />
          <ellipse cx={mood === "mira" ? 96 : 94} cy={mood === "mira" ? 90 : 86} rx="5" ry="6.5" />
          <circle cx={mood === "mira" ? 70 : 68} cy={mood === "mira" ? 88 : 84} r="1.8" fill="#fff" />
          <circle cx={mood === "mira" ? 98 : 96} cy={mood === "mira" ? 88 : 84} r="1.8" fill="#fff" />
        </g>
      )}
      {/* boca */}
      {mood === "triste" ? (
        <path d="M72 106 q8 -7 16 0" stroke="#3b1d08" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : (
        <path d={mood === "feliz" ? "M70 100 q10 12 20 0 Z" : "M73 101 q7 6 14 0"} stroke="#3b1d08" strokeWidth="3" fill={mood === "feliz" ? "#c8102e" : "none"} strokeLinecap="round" strokeLinejoin="round" />
      )}
      {/* manitos que tapan los ojos */}
      <g className="transition-transform duration-300" style={{ transform: covering ? "translateY(0)" : "translateY(46px)" }}>
        <ellipse cx="66" cy={mood === "espia" ? 92 : 86} rx="13" ry="10" fill="#fff3d9" stroke="#5c300d" strokeWidth="3" />
        <ellipse cx="94" cy="86" rx="13" ry="10" fill="#fff3d9" stroke="#5c300d" strokeWidth="3" />
      </g>
    </svg>
  );
}

export function LoginForm() {
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [focus, setFocus] = useState<"user" | "pass" | null>(null);
  const [ok, setOk] = useState(false);

  const mood: Mood = ok ? "feliz" : error ? "triste" : focus === "pass" ? (show ? "espia" : "tapa") : focus === "user" ? "mira" : "hola";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api("/api/auth/login", { method: "POST", json: { username, password } });
      setOk(true);
      const next = params.get("next");
      window.location.href = next && next.startsWith("/app") ? next : "/app";
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
      setLoading(false);
    }
  }

  function fill(u: string, p: string) {
    setUsername(u);
    setPassword(p);
    setError(null);
  }

  return (
    <div>
      <div className="pointer-events-none absolute left-1/2 top-[-4.5rem] -translate-x-1/2">
        <Mascot mood={mood} />
      </div>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-2" aria-label="Acceso rápido de demostración">
          {[
            { u: "cajero", p: "Caja2026!", t: "Soy cajero", s: "Vender y cobrar", icon: "pos" as const, c: "from-[#ffe1ee] to-[#ffd0e4] text-rosa" },
            { u: "admin", p: "Rosinelda2026!", t: "Soy admin", s: "Todo el sistema", icon: "settings" as const, c: "from-[#fff1c9] to-[#ffe49a] text-[#8a5a00]" },
          ].map((r) => (
            <button
              key={r.u}
              type="button"
              onClick={() => fill(r.u, r.p)}
              className={`group flex items-center gap-2 rounded-2xl bg-gradient-to-br p-3 text-left transition hover:-translate-y-0.5 hover:shadow-md active:scale-[.98] ${r.c} ${username === r.u ? "ring-2 ring-current" : ""}`}
            >
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-white/70 transition group-hover:rotate-6">
                <Icon name={r.icon} className="size-5" />
              </span>
              <span className="min-w-0">
                <span className="block font-brand leading-tight">{r.t}</span>
                <span className="block truncate text-xs opacity-80">{r.s}</span>
              </span>
            </button>
          ))}
        </div>
        <Field label="Usuario">
          <Input
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            onFocus={() => setFocus("user")}
            onBlur={() => setFocus(null)}
            placeholder="admin o cajero"
            required
            className="!rounded-2xl"
          />
        </Field>
        <Field label="Contraseña">
          <div className="relative">
            <Input
              type={show ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onFocus={() => setFocus("pass")}
              onBlur={() => setFocus(null)}
              required
              className="!rounded-2xl pr-11"
            />
            <button
              type="button"
              onMouseDown={(e) => e.preventDefault()}
              onClick={() => setShow(!show)}
              className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-ink"
              aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}
            >
              <Icon name={show ? "eye" : "lock"} className="size-4" />
            </button>
          </div>
        </Field>
        {error && (
          <p role="alert" className="flex animate-shake items-center gap-2 rounded-2xl bg-danger/10 px-3 py-2 text-sm text-danger">
            <Icon name="alert" className="size-4" /> {error}
          </p>
        )}
        <Button type="submit" size="lg" variant="accent" className="w-full !rounded-2xl shadow-[0_10px_24px_-10px_rgb(232_31_118/.7)]" loading={loading}>
          {ok ? "¡Listo! Entrando…" : "Ingresar"}
        </Button>
        <p className="text-center text-xs text-muted">Toca «Soy cajero» o «Soy admin» para llenar las credenciales de demostración.</p>
      </form>
    </div>
  );
}
