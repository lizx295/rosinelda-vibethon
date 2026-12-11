import { run } from "@/lib/db";
import { ApiError, body, bool, handle, idParam, int, requireRole, str } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const PATCH = handle<Ctx>(async (req, ctx) => {
  await requireRole("admin");
  const id = await idParam(ctx);
  const b = await body(req);
  const sets: string[] = [];
  const args: (string | number)[] = [];
  if ("name" in b) (sets.push("name = ?"), args.push(str(b.name, "nombre", { max: 40 })!));
  if ("active" in b) (sets.push("active = ?"), args.push(bool(b.active)));
  if ("sort_order" in b) (sets.push("sort_order = ?"), args.push(int(b.sort_order, "orden")));
  if (!sets.length) throw new ApiError(400, "No hay cambios.");
  await run(`UPDATE categories SET ${sets.join(", ")} WHERE id = ?`, [...args, id]);
  return { ok: true };
});
