import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { SESSION_COOKIE, verifySession, type Role, type Session } from "./session";

/** Error controlado que se convierte en respuesta JSON con su código HTTP. */
export class ApiError extends Error {
  constructor(public status: number, message: string, public details?: unknown) {
    super(message);
  }
}

export async function currentSession(): Promise<Session | null> {
  const jar = await cookies();
  return verifySession(jar.get(SESSION_COOKIE)?.value);
}

export async function requireRole(...roles: Role[]): Promise<Session> {
  const s = await currentSession();
  if (!s) throw new ApiError(401, "Inicia sesión para continuar.");
  if (roles.length && !roles.includes(s.role)) throw new ApiError(403, "Tu rol no tiene permiso para esta acción.");
  return s;
}

type Handler<C> = (req: Request, ctx: C) => Promise<unknown>;

/** Envuelve un handler: serializa el resultado y traduce errores a JSON. */
/** Rutas cuyos cambios se ven en el sitio público (menú, precios, promociones, agotados, datos del local). */
const PUBLIC_DATA = /\/api\/(products|categories|supplies|promotions|settings|upload|sales\/\d+\/pay|invoices\/\d+\/void)/;
function affectsPublicSite(url: string) {
  return PUBLIC_DATA.test(new URL(url).pathname);
}
/**
 * El sitio público se sirve desde el caché de Vercel (rápido). Cuando el panel cambia algo
 * que se ve ahí, se marca la página como vencida y se regenera en la siguiente visita.
 */
function refreshPublicSite() {
  try {
    revalidatePath("/");
  } catch (e) {
    console.error("[cache] no se pudo refrescar el sitio público", e);
  }
}

export function handle<C = unknown>(fn: Handler<C>) {
  return async (req: Request, ctx: C) => {
    try {
      const data = await fn(req, ctx);
      if (req.method !== "GET" && affectsPublicSite(req.url)) refreshPublicSite();
      if (data instanceof Response) return data;
      return NextResponse.json(data ?? { ok: true });
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json({ error: err.message, details: err.details }, { status: err.status });
      }
      const msg = err instanceof Error ? err.message : String(err);
      if (/UNIQUE constraint failed/i.test(msg)) {
        return NextResponse.json({ error: "Ya existe un registro con esos datos." }, { status: 409 });
      }
      console.error("[api]", err);
      return NextResponse.json({ error: "Ocurrió un error inesperado en el servidor." }, { status: 500 });
    }
  };
}

export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    return (await req.json()) as T;
  } catch {
    throw new ApiError(400, "El cuerpo de la solicitud no es JSON válido.");
  }
}

export async function idParam(ctx: { params: Promise<{ id: string }> }): Promise<number> {
  const { id } = await ctx.params;
  const n = Number(id);
  if (!Number.isInteger(n) || n <= 0) throw new ApiError(400, "Identificador inválido.");
  return n;
}

/* Validaciones pequeñas */
export function str(v: unknown, field: string, { min = 1, max = 200, optional = false } = {}): string | null {
  if (v === undefined || v === null || v === "") {
    if (optional) return null;
    throw new ApiError(400, `El campo «${field}» es obligatorio.`);
  }
  const s = String(v).trim();
  if (s.length < min || s.length > max) throw new ApiError(400, `El campo «${field}» debe tener entre ${min} y ${max} caracteres.`);
  return s;
}

export function int(v: unknown, field: string, { min = 0, max = Number.MAX_SAFE_INTEGER } = {}): number {
  const n = typeof v === "string" ? Number(v) : (v as number);
  if (!Number.isInteger(n) || n < min || n > max) throw new ApiError(400, `El campo «${field}» debe ser un número entero válido.`);
  return n;
}

export function bool(v: unknown): number {
  return v === true || v === 1 || v === "1" || v === "true" ? 1 : 0;
}

export function slugify(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
