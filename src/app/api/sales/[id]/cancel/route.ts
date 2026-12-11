import { handle, idParam, requireRole } from "@/lib/api";
import { cancelSale } from "@/lib/sales";

type Ctx = { params: Promise<{ id: string }> };

export const POST = handle<Ctx>(async (_req, ctx) => {
  await requireRole("admin", "cajero");
  return cancelSale(await idParam(ctx));
});
