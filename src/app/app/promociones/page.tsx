"use client";
import { useState } from "react";
import { api, useApi } from "@/lib/client";
import { formatMoney, percentOf } from "@/lib/money";
import type { Product } from "@/lib/queries";
import { Badge, Button, Card, Empty, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, Textarea, Toggle, useToast } from "@/components/ui";
import { ImageInput } from "@/components/app/ImageInput";
import { Photo } from "@/components/Photo";

type Promo = { id: number; title: string; description: string; badge: string | null; product_id: number | null; product_name: string | null; price_cents: number | null; discount_percent: number; image_url: string | null; starts_on: string | null; ends_on: string | null; active: number };

export default function PromotionsPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<{ promotions: Promo[] }>("/api/promotions");
  const products = useApi<{ products: Product[] }>("/api/products");
  const [edit, setEdit] = useState<Promo | "new" | null>(null);

  async function remove(p: Promo) {
    if (!confirm(`¿Eliminar la promoción «${p.title}»?`)) return;
    try {
      await api(`/api/promotions/${p.id}`, { method: "DELETE" });
      toast("Promoción eliminada.");
      reload(true);
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Promociones"
        subtitle="Las promociones activas aparecen en el sitio público. Si tienen descuento y producto, caja lo aplica automáticamente."
        actions={<Button variant="accent" icon="plus" onClick={() => setEdit("new")}>Nueva promoción</Button>}
      />
      {error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : loading && !data ? (
        <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : !data?.promotions.length ? (
        <Empty icon="tag" title="No hay promociones" />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {data.promotions.map((p) => (
            <Card key={p.id} className={`flex overflow-hidden ${p.active ? "" : "opacity-60"}`}>
              <div className="relative w-32 shrink-0 sm:w-40"><Photo src={p.image_url ?? "/media/artes/portada.jpg"} fill sizes="160px" className="object-cover" /></div>
              <div className="flex-1 p-4">
                <div className="flex flex-wrap gap-1.5">
                  {p.badge && <Badge tone="accent">{p.badge}</Badge>}
                  {!p.active && <Badge>Inactiva</Badge>}
                </div>
                <p className="mt-1 font-display text-lg font-semibold text-primary">{p.title}</p>
                <p className="line-clamp-2 text-sm text-muted">{p.description}</p>
                {p.product_name && (
                  <p className="tabular mt-1 text-sm">
                    {p.product_name}: {p.discount_percent > 0 && p.price_cents ? <><s className="text-muted">{formatMoney(Number(p.price_cents))}</s> {formatMoney(Number(p.price_cents) - percentOf(Number(p.price_cents), p.discount_percent))}</> : formatMoney(Number(p.price_cents))}
                  </p>
                )}
                <p className="text-xs text-muted">{p.starts_on ?? "—"} → {p.ends_on ?? "sin fin"}</p>
                <div className="mt-2 flex gap-2">
                  <Button size="sm" variant="outline" icon="edit" onClick={() => setEdit(p)}>Editar</Button>
                  <Button size="sm" variant="ghost" icon="trash" onClick={() => remove(p)}>Eliminar</Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
      {edit && <PromoModal promo={edit === "new" ? null : edit} products={products.data?.products ?? []} onClose={() => setEdit(null)} onDone={() => reload(true)} />}
    </div>
  );
}

function PromoModal({ promo, products, onClose, onDone }: { promo: Promo | null; products: Product[]; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({
    title: promo?.title ?? "", description: promo?.description ?? "", badge: promo?.badge ?? "", product_id: promo?.product_id ?? 0,
    discount_percent: String(promo?.discount_percent ?? 0), image_url: promo?.image_url ?? "", starts_on: promo?.starts_on ?? "", ends_on: promo?.ends_on ?? "", active: promo ? !!promo.active : true,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setBusy(true);
    setError(null);
    try {
      const body = { ...f, product_id: f.product_id || null, discount_percent: Number(f.discount_percent || 0), badge: f.badge || null, image_url: f.image_url || null, starts_on: f.starts_on || null, ends_on: f.ends_on || null };
      if (promo) await api(`/api/promotions/${promo.id}`, { method: "PUT", json: body });
      else await api("/api/promotions", { method: "POST", json: body });
      toast("Promoción guardada. Ya está en el sitio público.");
      onDone();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open onClose={onClose} title={promo ? "Editar promoción" : "Nueva promoción"} wide>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Título"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Etiqueta corta" hint="Ej.: 20 % menos, Solo martes"><Input value={f.badge} onChange={(e) => setF({ ...f, badge: e.target.value })} /></Field>
        <Field label="Descripción" className="md:col-span-2"><Textarea rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></Field>
        <Field label="Producto (opcional)">
          <Select value={f.product_id} onChange={(e) => setF({ ...f, product_id: Number(e.target.value) })}>
            <option value={0}>Sin producto</option>
            {products.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </Select>
        </Field>
        <Field label="Descuento (%)" hint="Se aplica en caja si hay producto"><Input inputMode="numeric" value={f.discount_percent} onChange={(e) => setF({ ...f, discount_percent: e.target.value.replace(/\D/g, "").slice(0, 3) })} /></Field>
        <Field label="Desde"><Input type="date" value={f.starts_on} onChange={(e) => setF({ ...f, starts_on: e.target.value })} /></Field>
        <Field label="Hasta"><Input type="date" value={f.ends_on} onChange={(e) => setF({ ...f, ends_on: e.target.value })} /></Field>
        <Field label="Imagen (si no, usa la del producto)" className="md:col-span-2"><ImageInput value={f.image_url} onChange={(url) => setF({ ...f, image_url: url })} /></Field>
        <label className="flex items-center gap-2 text-sm"><Toggle checked={f.active} onChange={(v) => setF({ ...f, active: v })} label="Activa" /> Activa</label>
      </div>
      {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="accent" icon="check" loading={busy} disabled={f.title.trim().length < 3} onClick={save}>Guardar</Button>
      </div>
    </Modal>
  );
}
