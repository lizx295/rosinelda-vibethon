import { run } from "@/lib/db";
import { ApiError, body, handle, idParam, requireRole } from "@/lib/api";
import { promoFields } from "@/lib/promotions";

type Ctx = { params: Promise<{ id: string }> };

export const PUT = handle<Ctx>(async (req, ctx) => {
  await requireRole("admin");
  const id = await idParam(ctx);
  const f = promoFields(await body(req));
  const r = await run(
    `UPDATE promotions SET title = ?, description = ?, badge = ?, product_id = ?, discount_percent = ?, image_url = ?, starts_on = ?, ends_on = ?, active = ? WHERE id = ?`,
    [f.title, f.description, f.badge, f.product_id, f.discount_percent, f.image_url, f.starts_on, f.ends_on, f.active, id],
  );
  if (!r.changes) throw new ApiError(404, "La promoción no existe.");
  return { ok: true };
});

export const DELETE = handle<Ctx>(async (_req, ctx) => {
  await requireRole("admin");
  await run("DELETE FROM promotions WHERE id = ?", [await idParam(ctx)]);
  return { ok: true };
});
