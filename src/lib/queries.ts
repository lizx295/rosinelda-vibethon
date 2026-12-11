import { all, one, getSettings } from "./db";
import { LOCAL_OFFSET } from "./sales";

export type Product = {
  id: number;
  category_id: number;
  category: string;
  category_slug: string;
  kind: string;
  name: string;
  slug: string;
  description: string;
  price_cents: number;
  image_url: string | null;
  video_url: string | null;
  color: string | null;
  active: number;
  featured: number;
  available: number | null; // unidades que se pueden preparar con el stock actual
  promo_percent: number;
};

const PRODUCT_SQL = `
  SELECT p.id, p.category_id, c.name AS category, c.slug AS category_slug, c.kind, p.name, p.slug, p.description,
         p.price_cents, p.image_url, p.video_url, p.color, p.active, p.featured,
         (SELECT MIN(s.stock / r.quantity) FROM recipe_items r JOIN supplies s ON s.id = r.supply_id WHERE r.product_id = p.id) AS available,
         COALESCE((SELECT MAX(discount_percent) FROM promotions pr
                    WHERE pr.product_id = p.id AND pr.active = 1
                      AND (pr.starts_on IS NULL OR pr.starts_on <= date('now', '${LOCAL_OFFSET}'))
                      AND (pr.ends_on IS NULL OR pr.ends_on >= date('now', '${LOCAL_OFFSET}'))), 0) AS promo_percent
    FROM products p JOIN categories c ON c.id = p.category_id`;

export async function listProducts({ onlyActive = false } = {}) {
  const where = onlyActive ? "WHERE p.active = 1 AND c.active = 1" : "";
  return all<Product>(`${PRODUCT_SQL} ${where} ORDER BY c.sort_order, p.featured DESC, p.name`);
}

export async function getProduct(id: number) {
  const p = await one<Product>(`${PRODUCT_SQL} WHERE p.id = ?`, [id]);
  if (!p) return null;
  const recipe = await all<{ supply_id: number; name: string; unit: string; quantity: number; stock: number }>(
    `SELECT r.supply_id, s.name, s.unit, r.quantity, s.stock FROM recipe_items r JOIN supplies s ON s.id = r.supply_id WHERE r.product_id = ? ORDER BY s.name`,
    [id],
  );
  return { ...p, recipe };
}

export async function listCategories() {
  return all<{ id: number; name: string; slug: string; kind: string; sort_order: number; active: number; products: number }>(
    `SELECT c.*, (SELECT COUNT(*) FROM products p WHERE p.category_id = c.id) AS products FROM categories c ORDER BY sort_order`,
  );
}

export async function activePromotions() {
  return all<{
    id: number; title: string; description: string; badge: string | null; discount_percent: number;
    image_url: string | null; product_id: number | null; product_name: string | null; price_cents: number | null; ends_on: string | null;
  }>(
    `SELECT pr.id, pr.title, pr.description, pr.badge, pr.discount_percent, COALESCE(pr.image_url, p.image_url) AS image_url,
            pr.product_id, p.name AS product_name, p.price_cents, pr.ends_on
       FROM promotions pr LEFT JOIN products p ON p.id = pr.product_id
      WHERE pr.active = 1 AND (p.id IS NULL OR p.active = 1)
        AND (pr.starts_on IS NULL OR pr.starts_on <= date('now', '${LOCAL_OFFSET}'))
        AND (pr.ends_on IS NULL OR pr.ends_on >= date('now', '${LOCAL_OFFSET}'))
      ORDER BY pr.id DESC`,
  );
}

/** «Helado del día»: el sabor más vendido en los últimos 7 días. */
export async function flavorOfTheDay() {
  return one<{ id: number; name: string; image_url: string | null; color: string | null; description: string; sold: number }>(
    `SELECT p.id, p.name, p.image_url, p.color, p.description, SUM(si.quantity) AS sold
       FROM sale_items si JOIN sales s ON s.id = si.sale_id
       JOIN products p ON p.id = si.product_id JOIN categories c ON c.id = p.category_id
      WHERE s.status = 'pagada' AND c.kind = 'sabor' AND p.active = 1
        AND s.paid_at >= datetime('now', '-7 days')
      GROUP BY p.id ORDER BY sold DESC LIMIT 1`,
  );
}

export async function publicSettings() {
  const s = await getSettings();
  const keys = Object.keys(s).filter((k) => k.startsWith("store_") || k === "about_text" || k === "iva_rate_bp");
  return Object.fromEntries(keys.map((k) => [k, s[k]]));
}
