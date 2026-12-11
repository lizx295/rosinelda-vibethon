import { all, one } from "@/lib/db";
import { ApiError, handle, idParam, requireRole } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

export const GET = handle<Ctx>(async (_req, ctx) => {
  await requireRole();
  const id = await idParam(ctx);
  const sale = await one(
    `SELECT s.*, c.name AS customer, c.id_number, c.id_type, c.points, u.name AS cashier, i.id AS invoice_id, i.number AS invoice_number
       FROM sales s JOIN customers c ON c.id = s.customer_id JOIN users u ON u.id = s.user_id
       LEFT JOIN invoices i ON i.sale_id = s.id WHERE s.id = ?`,
    [id],
  );
  if (!sale) throw new ApiError(404, "La venta no existe.");
  const items = await all("SELECT * FROM sale_items WHERE sale_id = ? ORDER BY id", [id]);
  const payments = await all("SELECT p.*, u.name AS user_name FROM payments p LEFT JOIN users u ON u.id = p.user_id WHERE sale_id = ? ORDER BY p.id", [id]);
  const movements = await all(
    "SELECT m.*, s.name AS supply, s.unit FROM inventory_movements m JOIN supplies s ON s.id = m.supply_id WHERE m.sale_id = ? ORDER BY m.id",
    [id],
  );
  return { sale, items, payments, movements };
});
