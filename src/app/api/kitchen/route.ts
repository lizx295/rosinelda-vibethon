import { all } from "@/lib/db";
import { handle, requireRole } from "@/lib/api";

export const GET = handle(async () => {
  await requireRole();
  const orders = await all<{ id: number }>(
    `SELECT s.id, s.kitchen_status, s.paid_at, c.name AS customer, i.number AS invoice_number
       FROM sales s JOIN customers c ON c.id = s.customer_id LEFT JOIN invoices i ON i.sale_id = s.id
      WHERE s.status = 'pagada' AND (s.kitchen_status IN ('en_preparacion', 'listo')
            OR (s.kitchen_status = 'entregado' AND s.paid_at >= datetime('now', '-2 hours')))
      ORDER BY s.paid_at ASC LIMIT 60`,
  );
  const ids = orders.map((o) => Number(o.id));
  const items = ids.length
    ? await all<{ sale_id: number }>(
        `SELECT sale_id, product_name, quantity, group_label FROM sale_items WHERE sale_id IN (${ids.map(() => "?").join(",")}) ORDER BY id`,
        ids,
      )
    : [];
  return { orders: orders.map((o) => ({ ...o, items: items.filter((i) => Number(i.sale_id) === Number(o.id)) })) };
});
