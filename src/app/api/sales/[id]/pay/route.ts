import { body, handle, idParam, requireRole } from "@/lib/api";
import { paySale, type PaymentInput } from "@/lib/sales";

type Ctx = { params: Promise<{ id: string }> };

export const POST = handle<Ctx>(async (req, ctx) => {
  const user = await requireRole("admin", "cajero");
  return paySale(await idParam(ctx), await body<PaymentInput>(req), user);
});
