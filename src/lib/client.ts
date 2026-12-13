"use client";
import { useCallback, useEffect, useRef, useState } from "react";

export class HttpError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

/** fetch hacia la API propia con manejo uniforme de errores. */
export async function api<T = unknown>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  const { json, ...rest } = init ?? {};
  let res: Response;
  try {
    res = await fetch(url, {
      ...rest,
      headers: json !== undefined ? { "Content-Type": "application/json", ...(rest.headers ?? {}) } : rest.headers,
      body: json !== undefined ? JSON.stringify(json) : rest.body,
      cache: "no-store",
    });
  } catch {
    throw new HttpError(0, "Sin conexión con el servidor. Revisa tu internet e intenta de nuevo.");
  }
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && typeof window !== "undefined" && !url.includes("/auth/login")) {
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname)}`;
  }
  if (!res.ok) throw new HttpError(res.status, data?.error ?? `Error ${res.status}`, data?.details);
  return data as T;
}

/** Carga datos con estados de carga, error y recarga. */
/**
 * Caché en memoria del navegador (stale-while-revalidate): al volver a una pantalla
 * se muestran al instante los últimos datos y se actualizan en segundo plano.
 */
const cache = new Map<string, unknown>();
/** Vacía el caché (al cerrar sesión, para no mostrar datos de otra persona). */
export function clearApiCache() {
  cache.clear();
}

export function useApi<T>(url: string | null, { refreshMs }: { refreshMs?: number } = {}) {
  const [data, setDataState] = useState<T | null>(() => (url ? ((cache.get(url) as T) ?? null) : null));
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(!!url && !cache.has(url));
  const alive = useRef(true);

  const setData = useCallback(
    (v: T | null | ((prev: T | null) => T | null)) => {
      setDataState((prev) => {
        const next = typeof v === "function" ? (v as (p: T | null) => T | null)(prev) : v;
        if (url && next !== null) cache.set(url, next);
        return next;
      });
    },
    [url],
  );

  const load = useCallback(
    async (silent = false) => {
      if (!url) return;
      if (!silent && !cache.has(url)) setLoading(true);
      try {
        const d = await api<T>(url);
        cache.set(url, d);
        if (alive.current) {
          setDataState(d);
          setError(null);
        }
      } catch (e) {
        if (alive.current) setError(e instanceof Error ? e.message : String(e));
      } finally {
        if (alive.current) setLoading(false);
      }
    },
    [url],
  );

  useEffect(() => {
    alive.current = true;
    if (url && cache.has(url)) setDataState(cache.get(url) as T);
    load();
    if (!refreshMs) return () => void (alive.current = false);
    const t = setInterval(() => load(true), refreshMs);
    return () => {
      alive.current = false;
      clearInterval(t);
    };
  }, [load, refreshMs, url]);

  return { data, error, loading, reload: load, setData };
}

export function centsFromInput(v: string): number | null {
  const s = v.trim().replace(",", ".");
  if (!/^\d+(\.\d{0,2})?$/.test(s)) return null;
  const [i, d = ""] = s.split(".");
  return Number(i) * 100 + Number(d.padEnd(2, "0"));
}

export function centsToInput(c: number): string {
  return (c / 100).toFixed(2);
}

export function fmtDate(utc: string | null | undefined, withTime = true): string {
  if (!utc) return "—";
  const d = new Date(utc.replace(" ", "T") + "Z");
  return d.toLocaleString("es-EC", {
    timeZone: "America/Guayaquil",
    day: "2-digit",
    month: "short",
    ...(withTime ? { hour: "2-digit", minute: "2-digit" } : { year: "numeric" }),
  });
}

export function fmtQty(q: number, unit: string): string {
  if (unit === "g" && Math.abs(q) >= 1000) return `${(q / 1000).toLocaleString("es-EC", { maximumFractionDigits: 2 })} kg`;
  if (unit === "ml" && Math.abs(q) >= 1000) return `${(q / 1000).toLocaleString("es-EC", { maximumFractionDigits: 2 })} l`;
  return `${q.toLocaleString("es-EC")} ${unit === "u" ? (Math.abs(q) === 1 ? "unidad" : "unid.") : unit}`;
}
