/**
 * Verificación de integridad de la base de datos (local o Turso).
 * Uso: npm run db:check   → sale con código 1 si alguna regla falla.
 */
import { all } from "../src/lib/db";

type Check = { name: string; sql: string };

const CHECKS: Check[] = [
  {
    name: "Stock de cada insumo = suma de su kardex",
    sql: `SELECT s.name, s.stock, COALESCE(SUM(m.quantity), 0) AS kardex
          FROM supplies s LEFT JOIN inventory_movements m ON m.supply_id = s.id
          GROUP BY s.id HAVING ABS(s.stock - COALESCE(SUM(m.quantity), 0)) > 0.0001`,
  },
  { name: "Ningún insumo con stock negativo", sql: "SELECT name, stock FROM supplies WHERE stock < 0" },
  {
    name: "Cada venta pagada o anulada tiene exactamente 1 pago aprobado y 1 factura",
    sql: `SELECT s.id FROM sales s WHERE s.status IN ('pagada','anulada') AND (
            (SELECT COUNT(*) FROM payments p WHERE p.sale_id = s.id AND p.status = 'aprobado') <> 1 OR
            (SELECT COUNT(*) FROM invoices i WHERE i.sale_id = s.id) <> 1)`,
  },
  {
    name: "Ventas pendientes o canceladas sin pago aprobado ni factura",
    sql: `SELECT s.id FROM sales s WHERE s.status IN ('pendiente','cancelada') AND (
            EXISTS (SELECT 1 FROM payments p WHERE p.sale_id = s.id AND p.status = 'aprobado') OR
            EXISTS (SELECT 1 FROM invoices i WHERE i.sale_id = s.id))`,
  },
  {
    name: "Aritmética de cada venta (bruto − descuento = subtotal; subtotal + IVA = total)",
    sql: `SELECT id FROM sales WHERE gross_cents - discount_cents <> subtotal_cents OR subtotal_cents + iva_cents <> total_cents`,
  },
  {
    name: "Bruto de cada venta = suma de sus líneas",
    sql: `SELECT s.id, s.gross_cents, SUM(i.quantity * i.unit_price_cents) AS lineas
          FROM sales s JOIN sale_items i ON i.sale_id = s.id
          GROUP BY s.id HAVING s.gross_cents <> SUM(i.quantity * i.unit_price_cents)`,
  },
  {
    name: "Estado de la factura coincide con el de la venta",
    sql: `SELECT i.number, i.status, s.status AS venta FROM invoices i JOIN sales s ON s.id = i.sale_id
          WHERE (i.status = 'emitida' AND s.status <> 'pagada') OR (i.status = 'anulada' AND s.status <> 'anulada')`,
  },
  {
    name: "Numeración de facturas consecutiva y sin huecos",
    sql: `SELECT MIN(number) AS desde, MAX(number) AS hasta, COUNT(*) AS cantidad FROM invoices
          HAVING COUNT(*) > 0 AND (MAX(number) - MIN(number) + 1 <> COUNT(*) OR MIN(number) <> 1)`,
  },
  {
    name: "Total de la factura = total de su venta",
    sql: `SELECT i.number FROM invoices i JOIN sales s ON s.id = i.sale_id WHERE i.total_cents <> s.total_cents`,
  },
  {
    name: "Cada venta pagada tiene movimientos de salida en el kardex",
    sql: `SELECT s.id FROM sales s WHERE s.status IN ('pagada','anulada')
          AND NOT EXISTS (SELECT 1 FROM inventory_movements m WHERE m.sale_id = s.id AND m.type = 'venta')`,
  },
  {
    name: "Cada factura anulada devolvió su stock",
    sql: `SELECT s.id FROM sales s WHERE s.status = 'anulada'
          AND NOT EXISTS (SELECT 1 FROM inventory_movements m WHERE m.sale_id = s.id AND m.type = 'anulacion')`,
  },
  { name: "Ningún cliente con puntos negativos", sql: "SELECT id, name, points FROM customers WHERE points < 0" },
];

async function main() {
  console.log("→ Base:", process.env.TURSO_DATABASE_URL ? process.env.TURSO_DATABASE_URL.replace(/\?.*/, "") : "file:local.db (local)");
  let failed = 0;
  for (const c of CHECKS) {
    let rows: unknown[];
    try {
      rows = await all(c.sql);
    } catch (e) {
      // una columna distinta en el esquema no debe ocultar el resto de verificaciones
      console.log(`  ?  ${c.name}: no se pudo verificar (${(e as Error).message})`);
      failed++;
      continue;
    }
    if (rows.length) {
      failed++;
      console.log(`  ✗  ${c.name}`);
      console.table(rows.slice(0, 10));
    } else console.log(`  ✓  ${c.name}`);
  }
  const [sales] = await all<{ n: number; pagadas: number; anuladas: number; total: number }>(
    `SELECT COUNT(*) n, SUM(status='pagada') pagadas, SUM(status='anulada') anuladas, SUM(CASE WHEN status='pagada' THEN total_cents ELSE 0 END) total FROM sales`,
  );
  const low = await all<{ name: string }>("SELECT name FROM supplies WHERE stock <= min_stock");
  console.log(`\nResumen: ${sales.n} ventas (${sales.pagadas} pagadas, ${sales.anuladas} anuladas), cobrado $${(Number(sales.total) / 100).toFixed(2)}; ${low.length} insumo(s) en stock bajo.`);
  console.log(failed ? `\n${failed} verificación(es) con problemas.` : "\nBase de datos consistente.");
  process.exit(failed ? 1 : 0);
}

main();
