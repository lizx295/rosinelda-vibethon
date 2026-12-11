/** Utilidades de dinero: todo en centavos enteros. */

export function formatMoney(cents: number): string {
  const sign = cents < 0 ? "-" : "";
  const abs = Math.abs(Math.trunc(cents));
  const dollars = Math.floor(abs / 100).toLocaleString("es-EC");
  return `${sign}$${dollars},${String(abs % 100).padStart(2, "0")}`;
}

/** Convierte "4,50" o "4.50" a 450 centavos sin errores de coma flotante. */
export function parseMoney(input: string | number): number | null {
  if (typeof input === "number") return Number.isFinite(input) ? Math.round(input * 100) : null;
  const s = input.trim().replace(/\$/g, "").replace(",", ".");
  if (!/^\d+(\.\d{1,2})?$/.test(s)) return null;
  const [int, dec = ""] = s.split(".");
  return Number(int) * 100 + Number(dec.padEnd(2, "0"));
}

/** Redondeo half-up con enteros: round(value * num / den). */
export function mulDivRound(value: number, num: number, den: number): number {
  const n = value * num;
  return n >= 0 ? Math.floor((n + Math.floor(den / 2)) / den) : -Math.floor((-n + Math.floor(den / 2)) / den);
}

/** IVA en puntos básicos: 1500 = 15 % */
export function ivaOf(subtotalCents: number, rateBp: number): number {
  return mulDivRound(subtotalCents, rateBp, 10000);
}

export function percentOf(cents: number, percent: number): number {
  return mulDivRound(cents, Math.round(percent * 100), 10000);
}

export function bpToPercent(bp: number): string {
  return (bp / 100).toLocaleString("es-EC", { maximumFractionDigits: 2 });
}

export function invoiceNumber(n: number, est = "001", point = "001"): string {
  return `${est}-${point}-${String(n).padStart(9, "0")}`;
}

export type CartLine = { productId: number; quantity: number; unitPrice: number; discountPercent?: number };

export type Totals = {
  gross: number;
  lineDiscounts: number;
  orderDiscount: number;
  discount: number;
  subtotal: number;
  iva: number;
  total: number;
  lines: { lineGross: number; lineDiscount: number; lineTotal: number }[];
};

/**
 * Cálculo único de totales (se usa igual en el navegador y en el servidor).
 * - descuento por línea en porcentaje
 * - descuento general en porcentaje o en centavos fijos sobre el neto
 * - IVA sobre la base después de descuentos
 */
export function computeTotals(
  lines: CartLine[],
  rateBp: number,
  orderDiscount: { type: "percent" | "amount"; value: number } | null = null,
  extraDiscountCents = 0,
): Totals {
  const computed = lines.map((l) => {
    const lineGross = l.unitPrice * l.quantity;
    const lineDiscount = l.discountPercent ? Math.min(lineGross, percentOf(lineGross, l.discountPercent)) : 0;
    return { lineGross, lineDiscount, lineTotal: lineGross - lineDiscount };
  });
  const gross = computed.reduce((a, l) => a + l.lineGross, 0);
  const lineDiscounts = computed.reduce((a, l) => a + l.lineDiscount, 0);
  const net = gross - lineDiscounts;
  let od = 0;
  if (orderDiscount && orderDiscount.value > 0) {
    od = orderDiscount.type === "percent" ? percentOf(net, Math.min(100, orderDiscount.value)) : Math.round(orderDiscount.value);
  }
  od = Math.min(net, od + extraDiscountCents);
  const subtotal = net - od;
  const iva = ivaOf(subtotal, rateBp);
  return { gross, lineDiscounts, orderDiscount: od, discount: lineDiscounts + od, subtotal, iva, total: subtotal + iva, lines: computed };
}
