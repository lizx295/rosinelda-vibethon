import { all, one } from "@/lib/db";
import { handle, requireRole } from "@/lib/api";
import { LOCAL_OFFSET } from "@/lib/sales";
import { flavorOfTheDay } from "@/lib/queries";

/** Indicadores del panel. Todo sale de las ventas registradas con estado 'pagada'. */
export const GET = handle(async (req) => {
  await requireRole();
  const url = new URL(req.url);
  const today = (await one<{ d: string }>(`SELECT date('now', '${LOCAL_OFFSET}') AS d`))!.d;
  const date = /^\d{4}-\d{2}-\d{2}$/.test(url.searchParams.get("date") ?? "") ? url.searchParams.get("date")! : today;
  const L = `date(s.paid_at, '${LOCAL_OFFSET}')`;

  const summary = await one(
    `SELECT COUNT(*) AS sales, COALESCE(SUM(total_cents), 0) AS total, COALESCE(SUM(subtotal_cents), 0) AS subtotal,
            COALESCE(SUM(iva_cents), 0) AS iva, COALESCE(SUM(discount_cents), 0) AS discounts
       FROM sales s WHERE s.status = 'pagada' AND ${L} = ?`,
    [date],
  );
  const voided = await one(
    `SELECT COUNT(*) AS n, COALESCE(SUM(total_cents), 0) AS total FROM invoices WHERE status = 'anulada' AND date(voided_at, '${LOCAL_OFFSET}') = ?`,
    [date],
  );
  const byMethod = await all(
    `SELECT p.method, COUNT(*) AS n, SUM(p.amount_cents) AS total
       FROM payments p JOIN sales s ON s.id = p.sale_id
      WHERE p.status = 'aprobado' AND s.status = 'pagada' AND ${L} = ?
      GROUP BY p.method ORDER BY total DESC`,
    [date],
  );
  const rejected = await one(
    `SELECT COUNT(*) AS n FROM payments WHERE status = 'rechazado' AND date(created_at, '${LOCAL_OFFSET}') = ?`,
    [date],
  );
  const topProducts = await all(
    `SELECT si.product_id, si.product_name AS name, c.kind, SUM(si.quantity) AS qty, SUM(si.line_total_cents) AS total
       FROM sale_items si JOIN sales s ON s.id = si.sale_id JOIN products p ON p.id = si.product_id JOIN categories c ON c.id = p.category_id
      WHERE s.status = 'pagada' AND ${L} = ? GROUP BY si.product_id ORDER BY qty DESC, total DESC LIMIT 8`,
    [date],
  );
  const byHour = await all(
    `SELECT CAST(strftime('%H', s.paid_at, '${LOCAL_OFFSET}') AS INTEGER) AS hour, COUNT(*) AS n, SUM(total_cents) AS total
       FROM sales s WHERE s.status = 'pagada' AND ${L} = ? GROUP BY hour ORDER BY hour`,
    [date],
  );
  const byFlavor = await all(
    `SELECT p.name, p.color, SUM(si.quantity) AS qty
       FROM sale_items si JOIN sales s ON s.id = si.sale_id JOIN products p ON p.id = si.product_id JOIN categories c ON c.id = p.category_id
      WHERE s.status = 'pagada' AND c.kind = 'sabor' AND ${L} BETWEEN date(?, '-6 days') AND ?
      GROUP BY p.id ORDER BY qty DESC`,
    [date, date],
  );
  const week = await all(
    `SELECT ${L} AS day, COUNT(*) AS n, SUM(total_cents) AS total
       FROM sales s WHERE s.status = 'pagada' AND ${L} BETWEEN date(?, '-6 days') AND ? GROUP BY day ORDER BY day`,
    [date, date],
  );
  const lowStock = await all(
    `SELECT id, name, unit, stock, min_stock,
            COALESCE((SELECT -SUM(m.quantity) FROM inventory_movements m WHERE m.supply_id = supplies.id AND m.type = 'venta'
                       AND m.created_at >= datetime('now', '-7 days')), 0) / 7.0 AS daily_use
       FROM supplies WHERE active = 1 AND stock <= min_stock ORDER BY CAST(stock AS REAL) / MAX(min_stock, 1)`,
  );
  const pending = await one("SELECT COUNT(*) AS n FROM sales WHERE status = 'pendiente'");
  return { date, today, summary, voided, byMethod, rejected, topProducts, byHour, byFlavor, week, lowStock, pending, flavor: await flavorOfTheDay() };
});
