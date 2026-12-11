import { ApiError, bool, int, str } from "./api";

export function promoFields(b: Record<string, unknown>) {
  const date = (v: unknown, f: string) => {
    const s = str(v, f, { optional: true, max: 10 });
    if (s && !/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new ApiError(400, `Fecha inválida en «${f}».`);
    return s;
  };
  return {
    title: str(b.title, "título", { max: 80 }),
    description: str(b.description, "descripción", { optional: true, max: 300 }) ?? "",
    badge: str(b.badge, "etiqueta", { optional: true, max: 30 }),
    product_id: b.product_id ? int(b.product_id, "producto", { min: 1 }) : null,
    discount_percent: int(b.discount_percent ?? 0, "descuento", { min: 0, max: 100 }),
    image_url: str(b.image_url, "imagen", { optional: true, max: 500 }),
    starts_on: date(b.starts_on, "inicio"),
    ends_on: date(b.ends_on, "fin"),
    active: b.active === undefined ? 1 : bool(b.active),
  };
}

