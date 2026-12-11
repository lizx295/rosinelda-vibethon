"use client";
import { useRef, useState } from "react";
import { Button, Input } from "@/components/ui";
import { Icon } from "@/components/Icon";

/** Sube la imagen a Vercel Blob (vía /api/upload) o acepta una URL. */
export function ImageInput({ value, onChange, disabled }: { value: string; onChange: (url: string) => void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function upload(file: File) {
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "No se pudo subir la imagen.");
      onChange(data.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex gap-3">
      <div className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-line bg-surface-2">
        {value ? <img src={value} alt="Vista previa" className="size-full object-cover" /> : <Icon name="image" className="size-8 text-muted" />}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <input ref={ref} type="file" accept="image/jpeg,image/png,image/webp,image/svg+xml" hidden onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        <Button type="button" variant="outline" size="sm" icon="upload" loading={busy} disabled={disabled} onClick={() => ref.current?.click()}>
          Subir a Vercel Blob
        </Button>
        <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder="o pega la URL de la imagen" disabled={disabled} aria-label="URL de la imagen" className="text-sm" />
        {error && <p className="text-xs text-danger">{error}</p>}
      </div>
    </div>
  );
}
