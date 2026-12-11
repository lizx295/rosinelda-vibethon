import { all } from "@/lib/db";
import { body, handle, requireRole } from "@/lib/api";
import { createSale, LOCAL_OFFSET, type NewSaleInput } from "@/lib/sales";

export const GET = handle(async (req) => {
  await requireRole();
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const date = url.searchParams.get("date"); // YYYY-MM-DD hora local
  const where: string[] = [];
  const args: string[] = [];
  if (status && ["pendiente", "pagada", "anulada", "cancelada"].includes(status)) (where.push("s.status = ?"), args.push(status));
  if (date && /^\d{4}-\d{2}-\d{2}$/.test(date)) (where.push(`date(s.created_at, '${LOCAL_OFFSET}') = ?`), args.push(date));
  const sales = await all(
    `SELECT s.id, s.status, s.total_cents, s.subtotal_cents, s.iva_cents, s.discount_cents, s.created_at, s.paid_at, s.kitchen_status,
            c.name AS customer, u.name AS cashier, i.id AS invoice_id, i.number AS invoice_number,
            (SELECT method FROM payments p WHERE p.sale_id = s.id AND p.status = 'aprobado') AS method,
            (SELECT COUNT(*) FROM payments p WHERE p.sale_id = s.id) AS attempts,
            (SELECT SUM(quantity) FROM sale_items si WHERE si.sale_id = s.id) AS units
       FROM sales s JOIN customers c ON c.id = s.customer_id JOIN users u ON u.id = s.user_id
       LEFT JOIN invoices i ON i.sale_id = s.id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY s.id DESC LIMIT 200`,
    args,
  );
  return { sales };
});

/** Crea el pedido (venta pendiente). El cobro se hace en /api/sales/[id]/pay */
export const POST = handle(async (req) => {
  const user = await requireRole("admin", "cajero");
  const input = await body<NewSaleInput>(req);
  return createSale(input, user);
});
