import { run } from "@/lib/db";
import { ApiError, body, bool, handle, int, requireRole, slugify, str } from "@/lib/api";
import { listProducts } from "@/lib/queries";

export const GET = handle(async () => {
  await requireRole();
  return { products: await listProducts() };
});

export const POST = handle(async (req) => {
  await requireRole("admin");
  const b = await body(req);
  const name = str(b.name, "nombre", { max: 80 })!;
  const r = await run(
    `INSERT INTO products (category_id, name, slug, description, price_cents, image_url, active, featured, color)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      int(b.category_id, "categoría", { min: 1 }),
      name,
      `${slugify(name)}-${Date.now().toString(36)}`,
      str(b.description, "descripción", { optional: true, max: 400 }) ?? "",
      int(b.price_cents, "precio", { min: 0, max: 100000 }),
      str(b.image_url, "imagen", { optional: true, max: 500 }),
      b.active === undefined ? 1 : bool(b.active),
      bool(b.featured),
      str(b.color, "color", { optional: true, max: 9 }),
    ],
  );
  if (!r.lastId) throw new ApiError(500, "No se pudo crear el producto.");
  return { id: r.lastId };
});
