import { all, run } from "@/lib/db";
import { body, handle, requireRole } from "@/lib/api";
import { promoFields } from "@/lib/promotions";

export const GET = handle(async () => {
  await requireRole();
  const promotions = await all(
    `SELECT pr.*, p.name AS product_name, p.price_cents FROM promotions pr LEFT JOIN products p ON p.id = pr.product_id ORDER BY pr.id DESC`,
  );
  return { promotions };
});

export const POST = handle(async (req) => {
  await requireRole("admin");
  const f = promoFields(await body(req));
  const r = await run(
    `INSERT INTO promotions (title, description, badge, product_id, discount_percent, image_url, starts_on, ends_on, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [f.title, f.description, f.badge, f.product_id, f.discount_percent, f.image_url, f.starts_on, f.ends_on, f.active],
  );
  return { id: r.lastId };
});
