import { run } from "@/lib/db";
import { ApiError, body, bool, handle, idParam, int, requireRole, str } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

/** Edita datos del insumo. El stock no se edita aquí: solo por ingresos, ventas o ajustes. */
export const PATCH = handle<Ctx>(async (req, ctx) => {
  await requireRole("admin");
  const id = await idParam(ctx);
  const b = await body(req);
  const sets: string[] = [];
  const args: (string | number)[] = [];
  if ("name" in b) (sets.push("name = ?"), args.push(str(b.name, "nombre", { max: 60 })!));
  if ("min_stock" in b) (sets.push("min_stock = ?"), args.push(int(b.min_stock, "stock mínimo")));
  if ("cost_cents" in b) (sets.push("cost_cents = ?"), args.push(int(b.cost_cents, "costo")));
  if ("active" in b) (sets.push("active = ?"), args.push(bool(b.active)));
  if (!sets.length) throw new ApiError(400, "No hay cambios.");
  await run(`UPDATE supplies SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`, [...args, id]);
  return { ok: true };
});
