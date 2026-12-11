import { all, run, tx } from "@/lib/db";
import { ApiError, body, handle, int, requireRole, str } from "@/lib/api";

export const GET = handle(async () => {
  await requireRole();
  const supplies = await all(
    `SELECT s.*, (s.stock <= s.min_stock) AS low,
            (SELECT COUNT(*) FROM recipe_items r WHERE r.supply_id = s.id) AS used_in,
            -- consumo promedio diario de los últimos 7 días (para sugerir reposición)
            COALESCE((SELECT -SUM(m.quantity) FROM inventory_movements m
                       WHERE m.supply_id = s.id AND m.type = 'venta' AND m.created_at >= datetime('now', '-7 days')), 0) / 7.0 AS daily_use
       FROM supplies s ORDER BY low DESC, s.name`,
  );
  return { supplies };
});

export const POST = handle(async (req) => {
  const user = await requireRole("admin");
  const b = await body(req);
  const unit = String(b.unit ?? "");
  if (!["g", "ml", "u"].includes(unit)) throw new ApiError(400, "Unidad inválida (g, ml o u).");
  const stock = int(b.stock ?? 0, "stock inicial");
  const id = await tx(async (t) => {
    const r = await run(
      "INSERT INTO supplies (name, unit, stock, min_stock, cost_cents) VALUES (?, ?, ?, ?, ?)",
      [str(b.name, "nombre", { max: 60 }), unit, stock, int(b.min_stock ?? 0, "stock mínimo"), int(b.cost_cents ?? 0, "costo")],
      t,
    );
    if (stock > 0) {
      await run(
        "INSERT INTO inventory_movements (supply_id, type, quantity, stock_after, note, user_id) VALUES (?, 'ingreso', ?, ?, 'Stock inicial', ?)",
        [r.lastId, stock, stock, user.uid],
        t,
      );
    }
    return r.lastId;
  });
  return { id };
});
