import { run } from "@/lib/db";
import { ApiError, body, handle, int, requireRole, slugify, str } from "@/lib/api";
import { listCategories } from "@/lib/queries";

const KINDS = ["sabor", "cono", "copa", "topping", "bebida", "cafeteria", "paleta"];

export const GET = handle(async () => {
  await requireRole();
  return { categories: await listCategories() };
});

export const POST = handle(async (req) => {
  await requireRole("admin");
  const b = await body(req);
  const name = str(b.name, "nombre", { max: 40 })!;
  const kind = String(b.kind ?? "");
  if (!KINDS.includes(kind)) throw new ApiError(400, "Tipo de categoría inválido.");
  const r = await run("INSERT INTO categories (name, slug, kind, sort_order) VALUES (?, ?, ?, ?)", [name, slugify(name), kind, int(b.sort_order ?? 50, "orden")]);
  return { id: r.lastId };
});
