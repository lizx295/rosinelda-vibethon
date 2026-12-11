import { all } from "@/lib/db";
import { handle, requireRole } from "@/lib/api";

export const GET = handle(async (req) => {
  await requireRole();
  const url = new URL(req.url);
  const supply = Number(url.searchParams.get("supply") ?? 0);
  const type = url.searchParams.get("type");
  const where: string[] = [];
  const args: (string | number)[] = [];
  if (supply) (where.push("m.supply_id = ?"), args.push(supply));
  if (type && ["ingreso", "venta", "anulacion", "ajuste"].includes(type)) (where.push("m.type = ?"), args.push(type));
  const movements = await all(
    `SELECT m.*, s.name AS supply, s.unit, u.name AS user_name, i.number AS invoice_number
       FROM inventory_movements m JOIN supplies s ON s.id = m.supply_id
       LEFT JOIN users u ON u.id = m.user_id LEFT JOIN invoices i ON i.id = m.invoice_id
      ${where.length ? "WHERE " + where.join(" AND ") : ""}
      ORDER BY m.id DESC LIMIT 300`,
    args,
  );
  return { movements };
});
