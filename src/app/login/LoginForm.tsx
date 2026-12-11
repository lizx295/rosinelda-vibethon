"use client";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { api } from "@/lib/client";
import { Button, Field, Input } from "@/components/ui";
import { Icon } from "@/components/Icon";

export function LoginForm() {
  const params = useSearchParams();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await api("/api/auth/login", { method: "POST", json: { username, password } });
      const next = params.get("next");
      window.location.href = next && next.startsWith("/app") ? next : "/app";
    } catch (err) {
      setError(err instanceof Error ? err.message : "No se pudo iniciar sesión.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <Field label="Usuario">
        <Input autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} placeholder="admin o cajero" required autoFocus />
      </Field>
      <Field label="Contraseña">
        <div className="relative">
          <Input type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required className="pr-11" />
          <button type="button" onClick={() => setShow(!show)} className="absolute right-2 top-1/2 grid size-8 -translate-y-1/2 place-items-center rounded-lg text-muted hover:text-ink" aria-label={show ? "Ocultar contraseña" : "Mostrar contraseña"}>
            <Icon name={show ? "eye" : "lock"} className="size-4" />
          </button>
        </div>
      </Field>
      {error && (
        <p role="alert" className="flex items-center gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
          <Icon name="alert" className="size-4" /> {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" loading={loading}>
        Ingresar
      </Button>
      <div className="rounded-xl border border-dashed border-line p-3 text-sm text-muted">
        <p className="font-brand text-ink">Credenciales de demostración</p>
        <p>Administrador: <code>admin</code> / <code>Rosinelda2026!</code></p>
        <p>Cajero: <code>cajero</code> / <code>Caja2026!</code></p>
      </div>
    </form>
  );
}
