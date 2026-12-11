import { all } from "@/lib/db";
import { handle, requireRole } from "@/lib/api";

export const GET = handle(async (req) => {
  await requireRole();
  const q = (new URL(req.url).searchParams.get("q") ?? "").trim();
  const like = `%${q}%`;
  const customers = await all(
    `SELECT c.*, (SELECT COUNT(*) FROM sales s WHERE s.customer_id = c.id AND s.status = 'pagada') AS purchases,
            (SELECT COALESCE(SUM(total_cents), 0) FROM sales s WHERE s.customer_id = c.id AND s.status = 'pagada') AS spent
       FROM customers c
      WHERE (? = '' OR c.name LIKE ? OR c.id_number LIKE ?)
      ORDER BY c.id_type = 'consumidor_final' DESC, c.name LIMIT 50`,
    [q, like, like],
  );
  return { customers };
});
