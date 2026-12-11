import { put } from "@vercel/blob";
import { ApiError, handle, requireRole, slugify } from "@/lib/api";

const TYPES = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];

/** Sube una imagen del catálogo o de promociones a Vercel Blob. */
export const POST = handle(async (req) => {
  await requireRole("admin");
  if (!process.env.BLOB_READ_WRITE_TOKEN) throw new ApiError(503, "Vercel Blob no está configurado (falta BLOB_READ_WRITE_TOKEN).");
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "Selecciona una imagen.");
  if (!TYPES.includes(file.type)) throw new ApiError(400, "Formato no permitido (JPG, PNG, WebP o SVG).");
  if (file.size > 4 * 1024 * 1024) throw new ApiError(400, "La imagen supera 4 MB.");
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "jpg";
  const base = slugify(file.name.replace(/\.[^.]+$/, "")) || "imagen";
  const blob = await put(`rosinelda/uploads/${base}.${ext}`, file, { access: "public", addRandomSuffix: true, contentType: file.type });
  return { url: blob.url };
});
