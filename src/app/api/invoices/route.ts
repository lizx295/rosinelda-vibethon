import { all } from "@/lib/db";
import { handle, requireRole } from "@/lib/api";

export const GET = handle(async (req) => {
  await requireRole();
  const url = new URL(req.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const status = url.searchParams.get("status");
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (q) {
    where.push("(i.customer_name LIKE ? OR i.customer_id_number LIKE ? OR CAST(i.number AS TEXT) = ?)");
    args.push(`%${q}%`, `%${q}%`, q.replace(/^0+|.*-0*/g, ""));
  }
  if (status === "emitida" || status === "anulada") (where.push("i.status = ?"), args.push(status));
  const invoices = await all(
    `SELECT i.id, i.number, i.sale_id, i.customer_name, i.customer_id_number, i.total_cents, i.payment_method, i.status, i.created_at, i.void_reason
       FROM invoices i ${where.length ? "WHERE " + where.join(" AND ") : ""} ORDER BY i.number DESC LIMIT 200`,
    args,
  );
  return { invoices };
});
