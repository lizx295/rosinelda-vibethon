import { one, run, tx } from "@/lib/db";
import { ApiError, body, handle, idParam, int, requireRole, str } from "@/lib/api";

type Ctx = { params: Promise<{ id: string }> };

/** Ingreso de mercadería (cantidad positiva) o ajuste manual (positivo o negativo). */
export const POST = handle<Ctx>(async (req, ctx) => {
  const user = await requireRole("admin");
  const id = await idParam(ctx);
  const b = await body(req);
  const type = b.type === "ajuste" ? "ajuste" : "ingreso";
  const qty = int(b.quantity, "cantidad", { min: type === "ingreso" ? 1 : -1_000_000, max: 1_000_000 });
  if (qty === 0) throw new ApiError(400, "La cantidad no puede ser cero.");
  const note = str(b.note, "nota", { optional: true, max: 200 }) ?? (type === "ingreso" ? "Ingreso de mercadería" : "Ajuste de inventario");
  return tx(async (t) => {
    const upd = await run("UPDATE supplies SET stock = stock + ?, updated_at = datetime('now') WHERE id = ? AND stock + ? >= 0", [qty, id, qty], t);
    if (upd.changes !== 1) throw new ApiError(409, "El ajuste dejaría el stock en negativo o el insumo no existe.");
    const s = await one<{ stock: number }>("SELECT stock FROM supplies WHERE id = ?", [id], t);
    await run(
      "INSERT INTO inventory_movements (supply_id, type, quantity, stock_after, note, user_id) VALUES (?, ?, ?, ?, ?, ?)",
      [id, type, qty, s!.stock, note, user.uid],
      t,
    );
    return { stock: s!.stock };
  });
});
