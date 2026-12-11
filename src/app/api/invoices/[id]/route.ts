import { all, getSettings, one } from "@/lib/db";
import { ApiError, handle, idParam, requireRole } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle<Ctx>(async (_req, ctx) => {
  await requireRole();
  const id = await idParam(ctx);
  const invoice = await one<{ sale_id: number; payment_id: number }>(
    `SELECT i.*, u.name AS issued_by_name, v.name AS voided_by_name FROM invoices i
       LEFT JOIN users u ON u.id = i.issued_by LEFT JOIN users v ON v.id = i.voided_by WHERE i.id = ?`,
    [id],
  );
  if (!invoice) throw new ApiError(404, "La factura no existe.");
  const items = await all("SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id", [invoice.sale_id]);
  const payment = await one("SELECT * FROM payments WHERE id = ?", [invoice.payment_id]);
  const s = await getSettings();
  const store = Object.fromEntries(Object.entries(s).filter(([k]) => k.startsWith("store_") || k.startsWith("invoice_")));
  return { invoice, items, payment, store };
});
