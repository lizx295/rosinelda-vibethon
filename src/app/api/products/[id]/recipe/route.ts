import { run, tx } from "@/lib/db";
import { ApiError, body, handle, idParam, int, requireRole } from "@/lib/api";
import { getProduct } from "@/lib/queries";

type Ctx = { params: Promise<{ id: string }> };

/** Reemplaza la receta completa del producto. */
export const PUT = handle<Ctx>(async (req, ctx) => {
  await requireRole("admin");
  const id = await idParam(ctx);
  const { items } = await body<{ items?: { supply_id: number; quantity: number }[] }>(req);
  if (!Array.isArray(items)) throw new ApiError(400, "Envía la lista de insumos de la receta.");
  const seen = new Set<number>();
  const clean = items.map((i) => {
    const supply = int(i.supply_id, "insumo", { min: 1 });
    if (seen.has(supply)) throw new ApiError(400, "Un insumo aparece dos veces en la receta.");
    seen.add(supply);
    return { supply, qty: int(i.quantity, "cantidad", { min: 1, max: 100000 }) };
  });
  await tx(async (t) => {
    await run("DELETE FROM recipe_items WHERE product_id = ?", [id], t);
    for (const i of clean) await run("INSERT INTO recipe_items (product_id, supply_id, quantity) VALUES (?, ?, ?)", [id, i.supply, i.qty], t);
  });
  return { product: await getProduct(id) };
});
