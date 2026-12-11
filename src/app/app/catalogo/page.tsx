"use client";
import { useMemo, useState } from "react";
import { api, centsFromInput, centsToInput, fmtQty, useApi } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import type { Product } from "@/lib/queries";
import { Badge, Button, Card, Empty, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, Textarea, Toggle, useToast } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { ImageInput } from "@/components/app/ImageInput";
import { useIsAdmin } from "@/components/app/session";
import { Photo } from "@/components/Photo";

type Category = { id: number; name: string; slug: string; kind: string; active: number; products: number };
type Supply = { id: number; name: string; unit: string; stock: number };
type Recipe = { supply_id: number; name: string; unit: string; quantity: number; stock: number }[];

const KIND_LABEL: Record<string, string> = { sabor: "Sabores", cono: "Conos", copa: "Copas", topping: "Toppings", bebida: "Bebidas", cafeteria: "Cafetería", paleta: "Paletas" };

export default function CatalogPage() {
  const isAdmin = useIsAdmin();
  const toast = useToast();
  const products = useApi<{ products: Product[] }>("/api/products");
  const categories = useApi<{ categories: Category[] }>("/api/categories");
  const [cat, setCat] = useState("todos");
  const [q, setQ] = useState("");
  const [showInactive, setShowInactive] = useState(true);
  const [editing, setEditing] = useState<Product | "new" | null>(null);
  const [catOpen, setCatOpen] = useState(false);

  const list = useMemo(
    () =>
      (products.data?.products ?? []).filter(
        (p) => (cat === "todos" || p.category_slug === cat) && (showInactive || p.active) && (!q || p.name.toLowerCase().includes(q.toLowerCase())),
      ),
    [products.data, cat, q, showInactive],
  );

  async function quickToggle(p: Product) {
    try {
      await api(`/api/products/${p.id}`, { method: "PATCH", json: { active: !p.active } });
      toast(p.active ? `«${p.name}» desactivado: ya no aparece en caja ni en el sitio.` : `«${p.name}» activado.`);
      products.reload(true);
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Catálogo"
        subtitle={isAdmin ? "Sabores, conos, copas, toppings y bebidas. Los cambios se reflejan al instante en caja y en el sitio." : "Consulta de productos y precios (solo lectura para caja)."}
        actions={
          isAdmin && (
            <>
              <Button variant="outline" icon="layers" onClick={() => setCatOpen(true)}>Categorías</Button>
              <Button variant="accent" icon="plus" onClick={() => setEditing("new")}>Nuevo producto</Button>
            </>
          )
        }
      />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Icon name="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar…" className="pl-9" aria-label="Buscar producto" />
        </div>
        <Select value={cat} onChange={(e) => setCat(e.target.value)} className="w-48" aria-label="Categoría">
          <option value="todos">Todas las categorías</option>
          {categories.data?.categories.map((c) => <option key={c.id} value={c.slug}>{c.name}</option>)}
        </Select>
        <label className="flex items-center gap-2 text-sm text-muted">
          <Toggle checked={showInactive} onChange={setShowInactive} label="Mostrar inactivos" /> Mostrar inactivos
        </label>
      </div>

      {products.error ? (
        <ErrorState message={products.error} onRetry={() => products.reload()} />
      ) : products.loading && !products.data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-28" />)}</div>
      ) : !list.length ? (
        <Empty icon="icecream" title="No hay productos con esos filtros" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((p) => (
            <Card key={p.id} className={`flex gap-3 p-3 transition ${p.active ? "" : "opacity-60"}`}>
              <Photo src={p.image_url} size={80} className="size-20 shrink-0 rounded-xl object-cover" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <p className="truncate font-brand">{p.name}</p>
                  <p className="tabular shrink-0 font-brand text-primary">{formatMoney(p.price_cents)}</p>
                </div>
                <p className="text-xs text-muted">{p.category}</p>
                <div className="mt-1.5 flex flex-wrap gap-1">
                  {!p.active && <Badge tone="neutral">Inactivo</Badge>}
                  {p.featured ? <Badge tone="accent">Destacado</Badge> : null}
                  {p.promo_percent > 0 && <Badge tone="accent">Promo −{p.promo_percent} %</Badge>}
                  {p.available !== null && p.available < 1 ? <Badge tone="danger">Sin stock</Badge> : p.available !== null && p.available < 10 ? <Badge tone="warn">Alcanza para {p.available}</Badge> : null}
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <Button size="sm" variant="outline" icon={isAdmin ? "edit" : "eye"} onClick={() => setEditing(p)}>{isAdmin ? "Editar" : "Ver"}</Button>
                  {isAdmin && (
                    <span className="ml-auto flex items-center gap-2 text-xs text-muted">
                      Activo <Toggle checked={!!p.active} onChange={() => quickToggle(p)} label={`Activar ${p.name}`} />
                    </span>
                  )}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {editing && (
        <ProductEditor
          product={editing === "new" ? null : editing}
          categories={categories.data?.categories ?? []}
          readOnly={!isAdmin}
          onClose={() => setEditing(null)}
          onSaved={() => { products.reload(true); categories.reload(true); }}
        />
      )}
      {catOpen && <CategoryManager onClose={() => setCatOpen(false)} categories={categories.data?.categories ?? []} reload={() => { categories.reload(true); products.reload(true); }} />}
    </div>
  );
}

function ProductEditor({ product, categories, readOnly, onClose, onSaved }: { product: Product | null; categories: Category[]; readOnly: boolean; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const detail = useApi<{ product: Product & { recipe: Recipe } }>(product ? `/api/products/${product.id}` : null);
  const supplies = useApi<{ supplies: Supply[] }>(readOnly ? null : "/api/supplies");
  const [form, setForm] = useState({
    name: product?.name ?? "",
    category_id: product?.category_id ?? categories[0]?.id ?? 0,
    price: product ? centsToInput(product.price_cents) : "",
    description: product?.description ?? "",
    image_url: product?.image_url ?? "",
    active: product ? !!product.active : true,
    featured: product ? !!product.featured : false,
  });
  const [recipe, setRecipe] = useState<{ supply_id: number; quantity: string }[] | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currentRecipe = recipe ?? detail.data?.product.recipe.map((r) => ({ supply_id: r.supply_id, quantity: String(r.quantity) })) ?? [];
  const supplyById = new Map((supplies.data?.supplies ?? []).map((s) => [s.id, s]));

  async function save() {
    setError(null);
    const price = centsFromInput(form.price);
    if (price === null) return setError("Precio inválido. Usa el formato 3.50");
    setSaving(true);
    try {
      const payload = { name: form.name, category_id: Number(form.category_id), price_cents: price, description: form.description, image_url: form.image_url || null, active: form.active, featured: form.featured };
      let id = product?.id;
      if (id) await api(`/api/products/${id}`, { method: "PATCH", json: payload });
      else id = (await api<{ id: number }>("/api/products", { method: "POST", json: payload })).id;
      if (recipe || !product) {
        await api(`/api/products/${id}/recipe`, {
          method: "PUT",
          json: { items: currentRecipe.filter((r) => r.supply_id && Number(r.quantity) > 0).map((r) => ({ supply_id: r.supply_id, quantity: Number(r.quantity) })) },
        });
      }
      toast(product ? "Producto actualizado. Ya se refleja en caja y en el sitio." : "Producto creado.");
      onSaved();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open onClose={onClose} title={product ? (readOnly ? product.name : `Editar ${product.name}`) : "Nuevo producto"} wide>
      <fieldset disabled={readOnly} className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <Field label="Nombre"><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Categoría">
              <Select value={form.category_id} onChange={(e) => setForm({ ...form, category_id: Number(e.target.value) })}>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
              </Select>
            </Field>
            <Field label="Precio (USD, sin IVA)"><Input inputMode="decimal" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="tabular" /></Field>
          </div>
          <Field label="Descripción"><Textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></Field>
          <Field label="Imagen"><ImageInput value={form.image_url} onChange={(url) => setForm({ ...form, image_url: url })} disabled={readOnly} /></Field>
          <div className="flex flex-wrap gap-6 text-sm">
            <label className="flex items-center gap-2"><Toggle checked={form.active} onChange={(v) => setForm({ ...form, active: v })} label="Activo" disabled={readOnly} /> Activo</label>
            <label className="flex items-center gap-2"><Toggle checked={form.featured} onChange={(v) => setForm({ ...form, featured: v })} label="Destacado" disabled={readOnly} /> Destacado en el sitio</label>
          </div>
        </div>
        <div>
          <p className="mb-1 font-brand text-sm">Receta (insumos por unidad vendida)</p>
          <p className="mb-3 text-xs text-muted">Cada venta descuenta estas cantidades del inventario. Sin stock suficiente no se puede vender.</p>
          {product && detail.loading ? (
            <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : readOnly ? (
            <ul className="divide-y divide-line rounded-xl border border-line text-sm">
              {detail.data?.product.recipe.map((r) => (
                <li key={r.supply_id} className="flex justify-between px-3 py-2"><span>{r.name}</span><span className="tabular text-muted">{fmtQty(Number(r.quantity), r.unit)}</span></li>
              ))}
            </ul>
          ) : (
            <div className="space-y-2">
              {currentRecipe.map((r, i) => (
                <div key={i} className="grid grid-cols-[1fr_6rem_auto] items-center gap-2">
                  <Select value={r.supply_id} onChange={(e) => setRecipe(currentRecipe.map((x, j) => (j === i ? { ...x, supply_id: Number(e.target.value) } : x)))} aria-label="Insumo">
                    <option value={0}>Elegir insumo…</option>
                    {supplies.data?.supplies.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.unit})</option>)}
                  </Select>
                  <Input inputMode="numeric" value={r.quantity} onChange={(e) => setRecipe(currentRecipe.map((x, j) => (j === i ? { ...x, quantity: e.target.value.replace(/\D/g, "") } : x)))} aria-label="Cantidad" placeholder={supplyById.get(r.supply_id)?.unit ?? "cant."} className="tabular" />
                  <button type="button" onClick={() => setRecipe(currentRecipe.filter((_, j) => j !== i))} className="grid size-9 place-items-center rounded-lg text-muted hover:bg-danger/10 hover:text-danger" aria-label="Quitar insumo">
                    <Icon name="trash" className="size-4" />
                  </button>
                </div>
              ))}
              <Button type="button" size="sm" variant="ghost" icon="plus" onClick={() => setRecipe([...currentRecipe, { supply_id: 0, quantity: "" }])}>Agregar insumo</Button>
            </div>
          )}
        </div>
      </fieldset>
      {error && <p role="alert" className="mt-4 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      {!readOnly && (
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="accent" icon="check" loading={saving} onClick={save}>Guardar</Button>
        </div>
      )}
    </Modal>
  );
}

function CategoryManager({ categories, onClose, reload }: { categories: Category[]; onClose: () => void; reload: () => void }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [kind, setKind] = useState("copa");
  async function create() {
    try {
      await api("/api/categories", { method: "POST", json: { name, kind } });
      setName("");
      toast("Categoría creada.");
      reload();
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }
  async function toggle(c: Category) {
    try {
      await api(`/api/categories/${c.id}`, { method: "PATCH", json: { active: !c.active } });
      reload();
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }
  return (
    <Modal open onClose={onClose} title="Categorías">
      <ul className="mb-5 divide-y divide-line">
        {categories.map((c) => (
          <li key={c.id} className="flex items-center gap-3 py-2.5">
            <span className="flex-1"><span className="font-brand">{c.name}</span> <span className="text-xs text-muted">· {KIND_LABEL[c.kind]} · {c.products} productos</span></span>
            <Toggle checked={!!c.active} onChange={() => toggle(c)} label={`Activar ${c.name}`} />
          </li>
        ))}
      </ul>
      <div className="grid grid-cols-[1fr_9rem_auto] gap-2">
        <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Nueva categoría" aria-label="Nombre de la categoría" />
        <Select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Tipo">
          {Object.entries(KIND_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </Select>
        <Button icon="plus" onClick={create} disabled={name.trim().length < 2}>Crear</Button>
      </div>
    </Modal>
  );
}
