import { run } from "@/lib/db";
import { ApiError, body, handle, idParam, requireRole } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };
const FLOW: Record<string, string> = { en_preparacion: "listo", listo: "entregado" };

export const PATCH = handle<Ctx>(async (req, ctx) => {
  await requireRole("admin", "cajero");
  const id = await idParam(ctx);
  const { status } = await body<{ status?: string }>(req);
  const from = Object.keys(FLOW).find((k) => FLOW[k] === status);
  if (!from) throw new ApiError(400, "Estado de cocina inválido.");
  const r = await run("UPDATE sales SET kitchen_status = ? WHERE id = ? AND status = 'pagada' AND kitchen_status = ?", [status!, id, from]);
  if (r.changes !== 1) throw new ApiError(409, "El pedido ya cambió de estado.");
  return { ok: true };
});
