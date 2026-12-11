import { body, handle, idParam, requireRole } from "@/lib/api";
import { voidInvoice } from "@/lib/sales";

type Ctx = { params: Promise<{ id: string }> };

/** Solo el administrador puede anular. La anulación devuelve el stock. */
export const POST = handle<Ctx>(async (req, ctx) => {
  const user = await requireRole("admin");
  const { reason } = await body<{ reason?: string }>(req);
  return voidInvoice(await idParam(ctx), reason ?? "", user);
});
