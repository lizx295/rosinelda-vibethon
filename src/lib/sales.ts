import type { Transaction } from "@libsql/client";
import { all, getSetting, one, run, tx } from "./db";
import { ApiError } from "./api";
import { computeTotals, type CartLine } from "./money";
import type { Session } from "./session";

/** Ecuador continental: UTC-5 (sin horario de verano). */
export const LOCAL_OFFSET = "-5 hours";
export const CONSUMIDOR_FINAL_ID = "9999999999999";
export const POINTS_FOR_REWARD = 10;
const REWARD_KINDS = ["sabor", "copa", "paleta"];

export type NewSaleInput = {
  items: { productId: number; quantity: number; groupLabel?: string | null }[];
  customer?: {
    idType?: "consumidor_final" | "cedula" | "ruc" | "pasaporte";
    idNumber?: string;
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
  } | null;
  discount?: { type: "percent" | "amount"; value: number } | null;
  discountNote?: string | null;
  redeemPoints?: boolean;
};

export type PaymentInput = {
  method: "efectivo" | "tarjeta" | "transferencia";
  receivedCents?: number;
  cardNumber?: string;
  reference?: string;
};

type ProductRow = { id: number; name: string; price_cents: number; active: number; kind: string };
type Need = { supply_id: number; name: string; unit: string; stock: number; needed: number };

/* ---------- Validación de identificación (ficticia pero con dígito verificador) ---------- */

export function validCedula(c: string): boolean {
  if (!/^\d{10}$/.test(c)) return false;
  const prov = Number(c.slice(0, 2));
  if (prov < 1 || (prov > 24 && prov !== 30)) return false;
  if (Number(c[2]) > 5) return false;
  const coef = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  const sum = coef.reduce((acc, k, i) => {
    let v = Number(c[i]) * k;
    if (v > 9) v -= 9;
    return acc + v;
  }, 0);
  const check = (10 - (sum % 10)) % 10;
  return check === Number(c[9]);
}

export function validRuc(r: string): boolean {
  return /^\d{13}$/.test(r) && r.endsWith("001") && (validCedula(r.slice(0, 10)) || Number(r[2]) === 9 || Number(r[2]) === 6);
}

/* ---------- Regla de prueba de tarjetas ---------- */

function luhn(num: string): boolean {
  let sum = 0;
  let dbl = false;
  for (let i = num.length - 1; i >= 0; i--) {
    let d = Number(num[i]);
    if (dbl) {
      d *= 2;
      if (d > 9) d -= 9;
    }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

/**
 * Pasarela simulada:
 *  - número que no pasa Luhn o no tiene 13-19 dígitos → rechazada (número inválido)
 *  - termina en 0002 → rechazada (fondos insuficientes)
 *  - termina en 0069 → rechazada (tarjeta vencida)
 *  - cualquier otra válida → aprobada (ej. 4111 1111 1111 1111)
 */
export function simulateCard(raw: string): { approved: boolean; last4: string; message: string; auth?: string } {
  const num = (raw ?? "").replace(/\D/g, "");
  const last4 = num.slice(-4).padStart(4, "*");
  if (num.length < 13 || num.length > 19 || !luhn(num)) return { approved: false, last4, message: "Número de tarjeta inválido" };
  if (num.endsWith("0002")) return { approved: false, last4, message: "Rechazada: fondos insuficientes" };
  if (num.endsWith("0069")) return { approved: false, last4, message: "Rechazada: tarjeta vencida" };
  const auth = String(100000 + Math.floor(Math.random() * 900000));
  return { approved: true, last4, message: "Aprobada", auth };
}

/* ---------- Necesidades de insumos ---------- */

async function needsForSale(t: Transaction, saleId: number): Promise<Need[]> {
  return all<Need>(
    `SELECT s.id AS supply_id, s.name, s.unit, s.stock, SUM(r.quantity * si.quantity) AS needed
       FROM sale_items si
       JOIN recipe_items r ON r.product_id = si.product_id
       JOIN supplies s ON s.id = r.supply_id
      WHERE si.sale_id = ?
      GROUP BY s.id`,
    [saleId],
    t,
  );
}

function shortages(needs: Need[]) {
  return needs
    .filter((n) => Number(n.needed) > Number(n.stock))
    .map((n) => ({ supply: n.name, unit: n.unit, needed: Number(n.needed), stock: Number(n.stock) }));
}

async function needsForItems(t: Transaction, items: { productId: number; quantity: number }[]): Promise<Need[]> {
  const map = new Map<number, Need>();
  for (const it of items) {
    const rows = await all<{ supply_id: number; name: string; unit: string; stock: number; quantity: number }>(
      `SELECT s.id AS supply_id, s.name, s.unit, s.stock, r.quantity
         FROM recipe_items r JOIN supplies s ON s.id = r.supply_id WHERE r.product_id = ?`,
      [it.productId],
      t,
    );
    for (const r of rows) {
      const cur = map.get(r.supply_id) ?? { supply_id: r.supply_id, name: r.name, unit: r.unit, stock: Number(r.stock), needed: 0 };
      cur.needed += Number(r.quantity) * it.quantity;
      map.set(r.supply_id, cur);
    }
  }
  return [...map.values()];
}

/* ---------- Cliente ---------- */

async function resolveCustomer(t: Transaction, c: NewSaleInput["customer"]): Promise<number> {
  const idType = c?.idType ?? "consumidor_final";
  if (idType === "consumidor_final" || !c?.idNumber) {
    const cf = await one<{ id: number }>("SELECT id FROM customers WHERE id_number = ?", [CONSUMIDOR_FINAL_ID], t);
    if (cf) return cf.id;
    const r = await run(
      "INSERT INTO customers (id_type, id_number, name) VALUES ('consumidor_final', ?, 'Consumidor final')",
      [CONSUMIDOR_FINAL_ID],
      t,
    );
    return r.lastId!;
  }
  const idNumber = c.idNumber.trim();
  if (idType === "cedula" && !validCedula(idNumber)) throw new ApiError(400, "La cédula no es válida (revisa el dígito verificador).");
  if (idType === "ruc" && !validRuc(idNumber)) throw new ApiError(400, "El RUC no es válido (13 dígitos terminados en 001).");
  if (idType === "pasaporte" && !/^[A-Z0-9]{5,20}$/i.test(idNumber)) throw new ApiError(400, "El pasaporte no es válido.");
  const existing = await one<{ id: number }>("SELECT id FROM customers WHERE id_number = ?", [idNumber], t);
  const name = (c.name ?? "").trim();
  if (existing) {
    if (name) {
      await run(
        `UPDATE customers SET name = ?, email = COALESCE(?, email), phone = COALESCE(?, phone), address = COALESCE(?, address) WHERE id = ?`,
        [name, c.email || null, c.phone || null, c.address || null, existing.id],
        t,
      );
    }
    return existing.id;
  }
  if (name.length < 3) throw new ApiError(400, "Escribe el nombre o razón social del cliente.");
  const r = await run(
    "INSERT INTO customers (id_type, id_number, name, email, phone, address) VALUES (?, ?, ?, ?, ?, ?)",
    [idType, idNumber, name, c.email || null, c.phone || null, c.address || null],
    t,
  );
  return r.lastId!;
}

/* ---------- 1. Crear pedido (venta pendiente) ---------- */

export async function createSale(input: NewSaleInput, user: Session) {
  if (!Array.isArray(input.items) || input.items.length === 0) throw new ApiError(400, "El pedido está vacío.");
  if (input.items.length > 100) throw new ApiError(400, "El pedido tiene demasiadas líneas.");
  for (const it of input.items) {
    if (!Number.isInteger(it.productId) || !Number.isInteger(it.quantity) || it.quantity < 1 || it.quantity > 99) {
      throw new ApiError(400, "Cantidad inválida en el pedido (1 a 99 por línea).");
    }
  }
  if (input.discount) {
    const { type, value } = input.discount;
    if (!["percent", "amount"].includes(type) || !Number.isFinite(value) || value < 0) throw new ApiError(400, "Descuento inválido.");
    if (type === "percent" && value > 100) throw new ApiError(400, "El descuento no puede superar el 100 %.");
    if (type === "amount" && !Number.isInteger(value)) throw new ApiError(400, "El descuento fijo debe ir en centavos.");
  }

  return tx(async (t) => {
    const rateBp = Number(await getSetting("iva_rate_bp", "1500", t));
    const ids = [...new Set(input.items.map((i) => i.productId))];
    const products = await all<ProductRow>(
      `SELECT p.id, p.name, p.price_cents, p.active, c.kind
         FROM products p JOIN categories c ON c.id = p.category_id
        WHERE p.id IN (${ids.map(() => "?").join(",")})`,
      ids,
      t,
    );
    const byId = new Map(products.map((p) => [Number(p.id), p]));
    for (const id of ids) {
      const p = byId.get(id);
      if (!p) throw new ApiError(400, `El producto ${id} no existe.`);
      if (!p.active) throw new ApiError(409, `«${p.name}» está inactivo y no se puede vender.`);
    }

    // Promociones vigentes ligadas a un producto → descuento automático por línea
    const promos = await all<{ product_id: number; discount_percent: number }>(
      `SELECT product_id, MAX(discount_percent) AS discount_percent FROM promotions
        WHERE active = 1 AND product_id IS NOT NULL AND discount_percent > 0
          AND (starts_on IS NULL OR starts_on <= date('now', '${LOCAL_OFFSET}'))
          AND (ends_on IS NULL OR ends_on >= date('now', '${LOCAL_OFFSET}'))
        GROUP BY product_id`,
      [],
      t,
    );
    const promoBy = new Map(promos.map((p) => [Number(p.product_id), Number(p.discount_percent)]));

    // Stock suficiente (se vuelve a comprobar al pagar)
    const short = shortages(await needsForItems(t, input.items));
    if (short.length) throw new ApiError(409, "No hay stock suficiente para este pedido.", { shortages: short });

    const customerId = await resolveCustomer(t, input.customer);

    // Programa de puntos: 10 compras = el helado (sabor, copa o paleta) más barato del pedido gratis
    let reward = 0;
    let redeem = 0;
    if (input.redeemPoints) {
      const cust = await one<{ points: number; id_number: string }>("SELECT points, id_number FROM customers WHERE id = ?", [customerId], t);
      if (!cust || cust.id_number === CONSUMIDOR_FINAL_ID) throw new ApiError(400, "Los puntos son solo para clientes identificados.");
      if (Number(cust.points) < POINTS_FOR_REWARD) throw new ApiError(400, `El cliente tiene ${cust.points} puntos; necesita ${POINTS_FOR_REWARD}.`);
      const eligible = input.items
        .map((i) => byId.get(i.productId)!)
        .filter((p) => REWARD_KINDS.includes(p.kind))
        .map((p) => Number(p.price_cents));
      if (!eligible.length) throw new ApiError(400, "Agrega un helado (sabor, copa o paleta) para canjear los puntos.");
      reward = Math.min(...eligible);
      redeem = POINTS_FOR_REWARD;
    }

    const lines: CartLine[] = input.items.map((i) => ({
      productId: i.productId,
      quantity: i.quantity,
      unitPrice: Number(byId.get(i.productId)!.price_cents),
      discountPercent: promoBy.get(i.productId) ?? 0,
    }));
    const totals = computeTotals(lines, rateBp, input.discount ?? null, reward);
    if (totals.total <= 0 && totals.subtotal < 0) throw new ApiError(400, "El total no puede ser negativo.");

    const note = [input.discountNote?.trim(), reward ? "Canje de puntos: helado gratis" : null].filter(Boolean).join(" · ") || null;
    const sale = await run(
      `INSERT INTO sales (customer_id, user_id, gross_cents, discount_cents, subtotal_cents, iva_rate_bp, iva_cents, total_cents, discount_note, redeem_points)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [customerId, user.uid, totals.gross, totals.discount, totals.subtotal, rateBp, totals.iva, totals.total, note, redeem],
      t,
    );
    const saleId = sale.lastId!;
    for (let i = 0; i < input.items.length; i++) {
      const it = input.items[i];
      const p = byId.get(it.productId)!;
      const l = totals.lines[i];
      await run(
        `INSERT INTO sale_items (sale_id, product_id, product_name, unit_price_cents, quantity, discount_cents, line_total_cents, group_label)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [saleId, p.id, p.name, p.price_cents, it.quantity, l.lineDiscount, l.lineTotal, it.groupLabel?.slice(0, 60) ?? null],
        t,
      );
    }
    return { saleId, ...totals };
  });
}

/* ---------- 2. Pagar: aprobado cierra la venta (stock + factura), rechazado no ---------- */

export async function paySale(saleId: number, p: PaymentInput, user: Session) {
  if (!["efectivo", "tarjeta", "transferencia"].includes(p.method)) throw new ApiError(400, "Forma de pago inválida.");

  try {
    return await tx(async (t) => {
      const sale = await one<{ id: number; status: string; total_cents: number; customer_id: number; redeem_points: number }>(
        "SELECT id, status, total_cents, customer_id, redeem_points FROM sales WHERE id = ?",
        [saleId],
        t,
      );
      if (!sale) throw new ApiError(404, "La venta no existe.");
      if (sale.status !== "pendiente") throw new ApiError(409, `La venta ya está ${sale.status}.`);
      const total = Number(sale.total_cents);

      // --- Simulación de la forma de pago ---
      let approved = true;
      let message = "Aprobado";
      let received: number | null = null;
      let change: number | null = null;
      let last4: string | null = null;
      let reference: string | null = null;

      if (p.method === "efectivo") {
        received = Number(p.receivedCents);
        if (!Number.isInteger(received) || received < 0) throw new ApiError(400, "Ingresa el efectivo recibido.");
        if (received < total) {
          approved = false;
          message = "Rechazado: el efectivo recibido no cubre el total";
        } else change = received - total;
      } else if (p.method === "tarjeta") {
        const r = simulateCard(p.cardNumber ?? "");
        approved = r.approved;
        message = r.message;
        last4 = r.last4;
        reference = r.auth ? `AUT-${r.auth}` : null;
      } else {
        reference = (p.reference ?? "").trim().toUpperCase();
        if (!/^[A-Z0-9-]{6,20}$/.test(reference)) throw new ApiError(400, "La referencia de la transferencia debe tener de 6 a 20 caracteres (letras y números).");
        const dup = await one("SELECT id FROM payments WHERE method = 'transferencia' AND status = 'aprobado' AND reference = ?", [reference], t);
        if (dup) {
          approved = false;
          message = "Rechazado: esa referencia ya fue usada en otro pago";
        } else message = "Transferencia verificada";
      }

      if (!approved) {
        const pay = await run(
          `INSERT INTO payments (sale_id, method, status, amount_cents, received_cents, change_cents, card_last4, reference, message, user_id)
           VALUES (?, ?, 'rechazado', ?, ?, NULL, ?, ?, ?, ?)`,
          [saleId, p.method, total, received, last4, reference, message, user.uid],
          t,
        );
        return { status: "rechazado" as const, paymentId: pay.lastId, message };
      }

      // --- Aprobado: stock, pago, factura y cierre, todo en la misma transacción ---
      const needs = await needsForSale(t, saleId);
      const short = shortages(needs);
      if (short.length) throw new ApiError(409, "No hay stock suficiente para cerrar la venta.", { shortages: short });

      const pay = await run(
        `INSERT INTO payments (sale_id, method, status, amount_cents, received_cents, change_cents, card_last4, reference, message, user_id)
         VALUES (?, ?, 'aprobado', ?, ?, ?, ?, ?, ?, ?)`,
        [saleId, p.method, total, received, change, last4, reference, message, user.uid],
        t,
      );

      const next = await one<{ n: number }>("SELECT COALESCE(MAX(number), 0) + 1 AS n FROM invoices", [], t);
      const cust = await one<{ name: string; id_type: string; id_number: string; address: string | null; email: string | null }>(
        "SELECT name, id_type, id_number, address, email FROM customers WHERE id = ?",
        [sale.customer_id],
        t,
      );
      const s = await one<{ subtotal_cents: number; discount_cents: number; iva_rate_bp: number; iva_cents: number }>(
        "SELECT subtotal_cents, discount_cents, iva_rate_bp, iva_cents FROM sales WHERE id = ?",
        [saleId],
        t,
      );
      const inv = await run(
        `INSERT INTO invoices (number, sale_id, payment_id, customer_id, customer_name, customer_id_type, customer_id_number,
                               customer_address, customer_email, subtotal_cents, discount_cents, iva_rate_bp, iva_cents, total_cents,
                               payment_method, issued_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          next!.n, saleId, pay.lastId, sale.customer_id, cust!.name, cust!.id_type, cust!.id_number, cust!.address, cust!.email,
          s!.subtotal_cents, s!.discount_cents, s!.iva_rate_bp, s!.iva_cents, total, p.method, user.uid,
        ],
        t,
      );
      const invoiceId = inv.lastId!;

      for (const n of needs) {
        const upd = await run("UPDATE supplies SET stock = stock - ?, updated_at = datetime('now') WHERE id = ? AND stock >= ?", [n.needed, n.supply_id, n.needed], t);
        if (upd.changes !== 1) throw new ApiError(409, `Stock insuficiente de ${n.name}.`);
        await run(
          `INSERT INTO inventory_movements (supply_id, type, quantity, stock_after, sale_id, invoice_id, note, user_id)
           VALUES (?, 'venta', ?, (SELECT stock FROM supplies WHERE id = ?), ?, ?, ?, ?)`,
          [n.supply_id, -Number(n.needed), n.supply_id, saleId, invoiceId, `Venta #${saleId}`, user.uid],
          t,
        );
      }

      await run(
        "UPDATE sales SET status = 'pagada', paid_at = datetime('now'), kitchen_status = 'en_preparacion' WHERE id = ? AND status = 'pendiente'",
        [saleId],
        t,
      );
      if (cust!.id_type !== "consumidor_final") {
        await run("UPDATE customers SET points = MAX(0, points - ? + 1) WHERE id = ?", [sale.redeem_points, sale.customer_id], t);
      }
      return { status: "aprobado" as const, paymentId: pay.lastId, invoiceId, invoiceNumber: next!.n, change, message };
    });
  } catch (err) {
    // Si el pago no pudo completarse (p. ej. stock), igual se registra el intento fallido.
    if (err instanceof ApiError && err.status === 409 && /stock/i.test(err.message)) {
      const sale = await one<{ total_cents: number; status: string }>("SELECT total_cents, status FROM sales WHERE id = ?", [saleId]);
      if (sale?.status === "pendiente") {
        await run(
          `INSERT INTO payments (sale_id, method, status, amount_cents, message, user_id) VALUES (?, ?, 'rechazado', ?, ?, ?)`,
          [saleId, p.method, sale.total_cents, "No procesado: " + err.message, user.uid],
        );
      }
    }
    throw err;
  }
}

/* ---------- 3. Anular factura: devuelve el stock ---------- */

export async function voidInvoice(invoiceId: number, reason: string, user: Session) {
  if (!reason || reason.trim().length < 5) throw new ApiError(400, "Escribe el motivo de la anulación (mínimo 5 caracteres).");
  return tx(async (t) => {
    const inv = await one<{ id: number; status: string; sale_id: number; number: number }>(
      "SELECT id, status, sale_id, number FROM invoices WHERE id = ?",
      [invoiceId],
      t,
    );
    if (!inv) throw new ApiError(404, "La factura no existe.");
    if (inv.status === "anulada") throw new ApiError(409, "La factura ya está anulada.");

    const moves = await all<{ supply_id: number; qty: number }>(
      "SELECT supply_id, SUM(-quantity) AS qty FROM inventory_movements WHERE sale_id = ? AND type = 'venta' GROUP BY supply_id",
      [inv.sale_id],
      t,
    );
    for (const m of moves) {
      await run("UPDATE supplies SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?", [m.qty, m.supply_id], t);
      await run(
        `INSERT INTO inventory_movements (supply_id, type, quantity, stock_after, sale_id, invoice_id, note, user_id)
         VALUES (?, 'anulacion', ?, (SELECT stock FROM supplies WHERE id = ?), ?, ?, ?, ?)`,
        [m.supply_id, m.qty, m.supply_id, inv.sale_id, inv.id, `Anulación factura ${inv.number}`, user.uid],
        t,
      );
    }
    await run(
      "UPDATE invoices SET status = 'anulada', void_reason = ?, voided_by = ?, voided_at = datetime('now') WHERE id = ?",
      [reason.trim().slice(0, 300), user.uid, inv.id],
      t,
    );
    const sale = await one<{ customer_id: number; redeem_points: number }>("SELECT customer_id, redeem_points FROM sales WHERE id = ?", [inv.sale_id], t);
    await run("UPDATE sales SET status = 'anulada' WHERE id = ?", [inv.sale_id], t);
    await run(
      "UPDATE customers SET points = MAX(0, points - 1 + ?) WHERE id = ? AND id_type <> 'consumidor_final'",
      [sale!.redeem_points, sale!.customer_id],
      t,
    );
    return { ok: true, returned: moves.length };
  });
}

export async function cancelSale(saleId: number) {
  const r = await run("UPDATE sales SET status = 'cancelada' WHERE id = ? AND status = 'pendiente'", [saleId]);
  if (r.changes !== 1) throw new ApiError(409, "Solo se pueden cancelar pedidos pendientes.");
  return { ok: true };
}
