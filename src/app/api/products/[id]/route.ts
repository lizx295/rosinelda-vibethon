import { run } from "@/lib/db";
import { ApiError, body, bool, handle, idParam, int, requireRole, str } from "@/lib/api";
import { getProduct } from "@/lib/queries";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle<Ctx>(async (_req, ctx) => {
  await requireRole();
  const p = await getProduct(await idParam(ctx));
  if (!p) throw new ApiError(404, "El producto no existe.");
  return { product: p };
});

/** Edición parcial: solo se actualizan los campos enviados. */
export const PATCH = handle<Ctx>(async (req, ctx) => {
  await requireRole("admin");
  const id = await idParam(ctx);
  const b = await body(req);
  const sets: string[] = [];
  const args: (string | number | null)[] = [];
  const add = (col: string, v: string | number | null) => (sets.push(`${col} = ?`), args.push(v));
  if ("name" in b) add("name", str(b.name, "nombre", { max: 80 }));
  if ("description" in b) add("description", str(b.description, "descripción", { optional: true, max: 400 }) ?? "");
  if ("price_cents" in b) add("price_cents", int(b.price_cents, "precio", { min: 0, max: 100000 }));
  if ("category_id" in b) add("category_id", int(b.category_id, "categoría", { min: 1 }));
  if ("image_url" in b) add("image_url", str(b.image_url, "imagen", { optional: true, max: 500 }));
  if ("active" in b) add("active", bool(b.active));
  if ("featured" in b) add("featured", bool(b.featured));
  if ("color" in b) add("color", str(b.color, "color", { optional: true, max: 9 }));
  if (!sets.length) throw new ApiError(400, "No hay cambios para guardar.");
  const r = await run(`UPDATE products SET ${sets.join(", ")}, updated_at = datetime('now') WHERE id = ?`, [...args, id]);
  if (!r.changes) throw new ApiError(404, "El producto no existe.");
  return { product: await getProduct(id) };
});
