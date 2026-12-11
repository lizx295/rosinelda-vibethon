import { getSettings, run, tx } from "@/lib/db";
import { ApiError, body, handle, requireRole } from "@/lib/api";

const EDITABLE = [
  "iva_rate_bp", "store_name", "store_legal_name", "store_ruc", "store_tagline", "store_address", "store_phone",
  "store_whatsapp", "store_email", "store_hours", "store_open", "store_close", "store_lat", "store_lng",
  "store_instagram", "store_facebook", "about_text",
];

export const GET = handle(async () => {
  await requireRole();
  return { settings: await getSettings() };
});

export const PUT = handle(async (req) => {
  await requireRole("admin");
  const b = await body<Record<string, unknown>>(req);
  const entries = Object.entries(b).filter(([k]) => EDITABLE.includes(k));
  if (!entries.length) throw new ApiError(400, "No hay cambios.");
  for (const [k, v] of entries) {
    const s = String(v ?? "").trim();
    if (k === "iva_rate_bp" && (!/^\d+$/.test(s) || Number(s) > 5000)) throw new ApiError(400, "IVA inválido (0 % a 50 %).");
    if ((k === "store_lat" || k === "store_lng") && s && !/^-?\d{1,3}(\.\d+)?$/.test(s)) throw new ApiError(400, "Coordenada inválida (ej.: 0.342893).");
    if ((k === "store_open" || k === "store_close") && s && !/^([01]\d|2[0-3]):[0-5]\d$/.test(s)) throw new ApiError(400, "Hora inválida (formato HH:MM).");
    if (s.length > 600) throw new ApiError(400, `«${k}» es demasiado largo.`);
  }
  await tx(async (t) => {
    for (const [k, v] of entries) {
      await run("INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value", [k, String(v).trim()], t);
    }
  });
  return { settings: await getSettings() };
});
