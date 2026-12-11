import { createClient, type Client, type InValue, type Transaction } from "@libsql/client";

declare global {
  var __rosineldaDb: Client | undefined;
}

/** Cliente único de Turso. En local, sin variables, usa un archivo SQLite. */
export function db(): Client {
  if (!globalThis.__rosineldaDb) {
    const url = process.env.TURSO_DATABASE_URL ?? "file:local.db";
    globalThis.__rosineldaDb = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  }
  return globalThis.__rosineldaDb;
}

type Exec = Client | Transaction;
export type Row = Record<string, unknown>;

export async function all<T = Row>(sql: string, args: InValue[] = [], ex: Exec = db()): Promise<T[]> {
  const rs = await ex.execute({ sql, args });
  return rs.rows.map((r) => ({ ...r }) as T);
}

export async function one<T = Row>(sql: string, args: InValue[] = [], ex: Exec = db()): Promise<T | null> {
  const rows = await all<T>(sql, args, ex);
  return rows[0] ?? null;
}

export async function run(sql: string, args: InValue[] = [], ex: Exec = db()) {
  const rs = await ex.execute({ sql, args });
  return { changes: rs.rowsAffected, lastId: rs.lastInsertRowid ? Number(rs.lastInsertRowid) : null };
}

/**
 * Ejecuta fn dentro de una transacción de escritura: todo se confirma o nada.
 * Si fn lanza un error se hace rollback y el error se propaga.
 */
/** Errores en los que Turso garantiza que la transacción NO se aplicó (es seguro reintentar). */
function isRetryable(err: unknown) {
  const e = err as { code?: string; message?: string; cause?: { message?: string } };
  const msg = `${e?.message ?? ""} ${e?.cause?.message ?? ""}`;
  return e?.code === "SQLITE_BUSY" || /rolled back|database is locked|stream (was )?(idle|expired)/i.test(msg);
}

/**
 * Ejecuta `fn` en una transacción de escritura: todo o nada.
 * Si Turso la cancela por bloqueo o inactividad (no se aplicó nada), se reintenta hasta 3 veces.
 */
export async function tx<T>(fn: (t: Transaction) => Promise<T>, attempts = 3): Promise<T> {
  for (let i = 1; ; i++) {
    const t = await db().transaction("write");
    try {
      const result = await fn(t);
      await t.commit();
      return result;
    } catch (err) {
      await t.rollback().catch(() => {});
      if (i < attempts && isRetryable(err)) {
        await new Promise((r) => setTimeout(r, 150 * i));
        continue;
      }
      throw err;
    } finally {
      t.close();
    }
  }
}

export async function getSetting(key: string, fallback: string, ex: Exec = db()): Promise<string> {
  const r = await one<{ value: string }>("SELECT value FROM settings WHERE key = ?", [key], ex);
  return r?.value ?? fallback;
}

export async function getSettings(ex: Exec = db()): Promise<Record<string, string>> {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings", [], ex);
  return Object.fromEntries(rows.map((r) => [r.key, r.value]));
}
