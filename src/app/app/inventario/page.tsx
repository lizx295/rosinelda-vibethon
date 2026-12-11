"use client";
import { useState } from "react";
import { api, centsFromInput, fmtDate, fmtQty, useApi } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { Badge, Button, Card, Empty, ErrorState, Field, Input, Modal, PageHeader, Select, Skeleton, useToast } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { useIsAdmin } from "@/components/app/session";

type Supply = { id: number; name: string; unit: string; stock: number; min_stock: number; cost_cents: number; low: number; used_in: number; daily_use: number };
type Move = { id: number; supply: string; unit: string; type: string; quantity: number; stock_after: number; note: string | null; user_name: string | null; invoice_number: number | null; created_at: string };

const TYPE: Record<string, { label: string; tone: "ok" | "danger" | "info" | "warn" }> = {
  ingreso: { label: "Ingreso", tone: "ok" },
  venta: { label: "Venta", tone: "danger" },
  anulacion: { label: "Anulación", tone: "info" },
  ajuste: { label: "Ajuste", tone: "warn" },
};

export default function InventoryPage() {
  const isAdmin = useIsAdmin();
  const [tab, setTab] = useState<"insumos" | "movimientos">("insumos");
  const supplies = useApi<{ supplies: Supply[] }>("/api/supplies");
  const [filterType, setFilterType] = useState("");
  const [filterSupply, setFilterSupply] = useState("");
  const qs = new URLSearchParams({ ...(filterType && { type: filterType }), ...(filterSupply && { supply: filterSupply }) }).toString();
  const moves = useApi<{ movements: Move[] }>(tab === "movimientos" ? `/api/inventory/movements${qs ? `?${qs}` : ""}` : null);
  const [entry, setEntry] = useState<{ s: Supply; type: "ingreso" | "ajuste" } | null>(null);
  const [edit, setEdit] = useState<Supply | "new" | null>(null);
  const [q, setQ] = useState("");
  const [onlyLow, setOnlyLow] = useState(false);

  const list = (supplies.data?.supplies ?? []).filter((s) => (!q || s.name.toLowerCase().includes(q.toLowerCase())) && (!onlyLow || s.low));
  const lowCount = supplies.data?.supplies.filter((s) => s.low).length ?? 0;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Inventario"
        subtitle="Insumos con stock actual y mínimo. Cada venta descuenta su receta automáticamente."
        actions={isAdmin && <Button variant="accent" icon="plus" onClick={() => setEdit("new")}>Nuevo insumo</Button>}
      />
      <div className="mb-4 flex gap-2" role="tablist">
        {(["insumos", "movimientos"] as const).map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)} className={`h-10 rounded-full px-5 font-brand text-sm ${tab === t ? "bg-primary text-primary-ink" : "bg-surface text-muted"}`}>
            {t === "insumos" ? "Insumos" : "Historial de movimientos"}
          </button>
        ))}
      </div>

      {tab === "insumos" ? (
        <>
          {lowCount > 0 && (
            <button onClick={() => setOnlyLow(!onlyLow)} className="mb-4 flex w-full items-center gap-3 rounded-2xl border border-warn/40 bg-warn/10 px-4 py-3 text-left text-warn">
              <Icon name="alert" />
              <span className="flex-1">{lowCount} insumo(s) en o bajo el stock mínimo.</span>
              <span className="font-brand text-sm underline">{onlyLow ? "Ver todos" : "Ver solo esos"}</span>
            </button>
          )}
          <div className="relative mb-4 max-w-sm">
            <Icon name="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar insumo…" className="pl-9" aria-label="Buscar insumo" />
          </div>
          <Card className="overflow-hidden">
            {supplies.error ? (
              <div className="p-4"><ErrorState message={supplies.error} onRetry={() => supplies.reload()} /></div>
            ) : supplies.loading && !supplies.data ? (
              <div className="space-y-2 p-4">{Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-11" />)}</div>
            ) : !list.length ? (
              <Empty title="Sin insumos" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-2 text-left text-muted">
                    <tr>
                      <th className="px-4 py-3 font-brand font-normal">Insumo</th>
                      <th className="px-4 py-3 text-right font-brand font-normal">Stock</th>
                      <th className="hidden px-4 py-3 text-right font-brand font-normal sm:table-cell">Mínimo</th>
                      <th className="hidden px-4 py-3 font-brand font-normal md:table-cell">Nivel</th>
                      <th className="hidden px-4 py-3 text-right font-brand font-normal lg:table-cell">Consumo diario</th>
                      <th className="px-4 py-3 font-brand font-normal">Estado</th>
                      {isAdmin && <th className="px-4 py-3" />}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {list.map((s) => {
                      const pct = Math.min(100, (Number(s.stock) / Math.max(1, Number(s.min_stock) * 3)) * 100);
                      const days = Number(s.daily_use) > 0 ? Math.floor(Number(s.stock) / Number(s.daily_use)) : null;
                      const suggest = Math.max(Number(s.min_stock) * 2 - Number(s.stock), Math.ceil(Number(s.daily_use) * 7));
                      return (
                        <tr key={s.id} className="hover:bg-surface-2/50">
                          <td className="px-3 py-3 sm:px-4">
                            <span className="font-brand">{s.name}</span>
                            <span className="block text-xs text-muted">En {s.used_in} receta(s)</span>
                          </td>
                          <td className="tabular px-4 py-3 text-right font-brand">{fmtQty(Number(s.stock), s.unit)}</td>
                          <td className="tabular hidden px-4 py-3 text-right text-muted sm:table-cell">{fmtQty(Number(s.min_stock), s.unit)}</td>
                          <td className="hidden w-40 px-4 py-3 md:table-cell">
                            <div className="h-2 rounded-full bg-surface-2"><div className={`h-full rounded-full ${s.low ? "bg-warn" : "bg-ok"}`} style={{ width: `${pct}%` }} /></div>
                          </td>
                          <td className="tabular hidden px-4 py-3 text-right text-muted lg:table-cell">
                            {Number(s.daily_use) ? fmtQty(Math.round(Number(s.daily_use)), s.unit) : "—"}
                            {days !== null && <span className="block text-xs">≈ {days} días</span>}
                          </td>
                          <td className="px-4 py-3">
                            {s.low ? (
                              <span title={`Sugerencia: pedir ${fmtQty(suggest, s.unit)}`}>
                                <Badge tone="warn"><Icon name="alert" className="size-3" /> Bajo</Badge>
                                <span className="mt-1 block text-xs text-muted">Pedir {fmtQty(suggest, s.unit)}</span>
                              </span>
                            ) : (
                              <Badge tone="ok"><Icon name="check" className="size-3" /> OK</Badge>
                            )}
                          </td>
                          {isAdmin && (
                            <td className="whitespace-nowrap px-2 py-3 text-right sm:px-4">
                              <Button size="sm" variant="outline" icon="truck" onClick={() => setEntry({ s, type: "ingreso" })} aria-label={`Ingreso de ${s.name}`}><span className="hidden sm:inline">Ingreso</span></Button>
                              <button onClick={() => setEdit(s)} className="ml-1 inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label={`Editar ${s.name}`}>
                                <Icon name="edit" className="size-4" />
                              </button>
                              <button onClick={() => setEntry({ s, type: "ajuste" })} className="inline-grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2" aria-label={`Ajustar ${s.name}`} title="Ajuste / merma">
                                <Icon name="minus" className="size-4" />
                              </button>
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            <Select value={filterType} onChange={(e) => setFilterType(e.target.value)} className="w-44" aria-label="Tipo de movimiento">
              <option value="">Todos los tipos</option>
              {Object.entries(TYPE).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
            </Select>
            <Select value={filterSupply} onChange={(e) => setFilterSupply(e.target.value)} className="w-64" aria-label="Insumo">
              <option value="">Todos los insumos</option>
              {supplies.data?.supplies.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </div>
          <Card className="overflow-hidden">
            {moves.error ? (
              <div className="p-4"><ErrorState message={moves.error} onRetry={() => moves.reload()} /></div>
            ) : moves.loading && !moves.data ? (
              <div className="space-y-2 p-4">{Array.from({ length: 10 }).map((_, i) => <Skeleton key={i} className="h-11" />)}</div>
            ) : !moves.data?.movements.length ? (
              <Empty title="Sin movimientos" />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-surface-2 text-left text-muted">
                    <tr>
                      <th className="px-4 py-3 font-brand font-normal">Fecha</th>
                      <th className="px-4 py-3 font-brand font-normal">Insumo</th>
                      <th className="px-4 py-3 font-brand font-normal">Tipo</th>
                      <th className="px-4 py-3 text-right font-brand font-normal">Cantidad</th>
                      <th className="px-4 py-3 text-right font-brand font-normal">Saldo</th>
                      <th className="hidden px-4 py-3 font-brand font-normal md:table-cell">Detalle</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {moves.data.movements.map((m) => (
                      <tr key={m.id}>
                        <td className="whitespace-nowrap px-4 py-2.5 text-muted">{fmtDate(m.created_at)}</td>
                        <td className="px-4 py-2.5">{m.supply}</td>
                        <td className="px-4 py-2.5"><Badge tone={TYPE[m.type]?.tone}>{TYPE[m.type]?.label}</Badge></td>
                        <td className={`tabular px-4 py-2.5 text-right font-brand ${Number(m.quantity) < 0 ? "text-danger" : "text-ok"}`}>{Number(m.quantity) > 0 ? "+" : ""}{fmtQty(Number(m.quantity), m.unit)}</td>
                        <td className="tabular px-4 py-2.5 text-right">{fmtQty(Number(m.stock_after), m.unit)}</td>
                        <td className="hidden px-4 py-2.5 text-muted md:table-cell">{m.note}{m.invoice_number ? ` · Fact. ${m.invoice_number}` : ""}{m.user_name ? ` · ${m.user_name}` : ""}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </>
      )}

      {entry && <EntryModal {...entry} onClose={() => setEntry(null)} onDone={() => { supplies.reload(true); moves.reload(true); }} />}
      {edit && <SupplyModal supply={edit === "new" ? null : edit} onClose={() => setEdit(null)} onDone={() => supplies.reload(true)} />}
    </div>
  );
}

function EntryModal({ s, type, onClose, onDone }: { s: Supply; type: "ingreso" | "ajuste"; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [qty, setQty] = useState("");
  const [sign, setSign] = useState<1 | -1>(type === "ajuste" ? -1 : 1);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const n = Number(qty) * (s.unit === "u" ? 1 : 1);
  async function save() {
    setBusy(true);
    setError(null);
    try {
      await api(`/api/supplies/${s.id}/entries`, { method: "POST", json: { type, quantity: type === "ingreso" ? n : n * sign, note: note || null } });
      toast(type === "ingreso" ? `Ingreso registrado: +${fmtQty(n, s.unit)} de ${s.name}.` : "Ajuste registrado.");
      onDone();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open onClose={onClose} title={type === "ingreso" ? `Ingreso de mercadería · ${s.name}` : `Ajuste de inventario · ${s.name}`}>
      <p className="mb-4 text-sm text-muted">Stock actual: <span className="font-brand text-ink">{fmtQty(Number(s.stock), s.unit)}</span></p>
      <div className="space-y-4">
        {type === "ajuste" && (
          <div className="grid grid-cols-2 gap-2">
            {([[-1, "Salida / merma"], [1, "Entrada / conteo"]] as const).map(([v, l]) => (
              <button key={v} onClick={() => setSign(v)} className={`rounded-xl border-2 p-2 font-brand text-sm ${sign === v ? "border-accent text-accent" : "border-line"}`}>{l}</button>
            ))}
          </div>
        )}
        <Field label={`Cantidad (${s.unit === "u" ? "unidades" : s.unit})`}>
          <Input inputMode="numeric" value={qty} onChange={(e) => setQty(e.target.value.replace(/\D/g, ""))} autoFocus className="tabular text-lg" />
        </Field>
        <Field label="Nota (opcional)"><Input value={note} onChange={(e) => setNote(e.target.value)} placeholder={type === "ingreso" ? "Factura del proveedor, lote…" : "Motivo del ajuste"} /></Field>
        {n > 0 && <p className="rounded-xl bg-surface-2 px-3 py-2 text-sm">Nuevo stock: <span className="tabular font-brand">{fmtQty(Number(s.stock) + n * (type === "ingreso" ? 1 : sign), s.unit)}</span></p>}
        {error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="accent" icon="check" loading={busy} disabled={!n} onClick={save}>Registrar</Button>
      </div>
    </Modal>
  );
}

function SupplyModal({ supply, onClose, onDone }: { supply: Supply | null; onClose: () => void; onDone: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ name: supply?.name ?? "", unit: supply?.unit ?? "g", min: String(supply?.min_stock ?? ""), stock: "", cost: supply ? (Number(supply.cost_cents) / 100).toFixed(2) : "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save() {
    setBusy(true);
    setError(null);
    try {
      const cost = centsFromInput(f.cost || "0") ?? 0;
      if (supply) await api(`/api/supplies/${supply.id}`, { method: "PATCH", json: { name: f.name, min_stock: Number(f.min || 0), cost_cents: cost } });
      else await api("/api/supplies", { method: "POST", json: { name: f.name, unit: f.unit, min_stock: Number(f.min || 0), stock: Number(f.stock || 0), cost_cents: cost } });
      toast("Insumo guardado.");
      onDone();
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Modal open onClose={onClose} title={supply ? `Editar ${supply.name}` : "Nuevo insumo"}>
      <div className="space-y-4">
        <Field label="Nombre"><Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Unidad">
            <Select value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })} disabled={!!supply}>
              <option value="g">Gramos (g)</option>
              <option value="ml">Mililitros (ml)</option>
              <option value="u">Unidades</option>
            </Select>
          </Field>
          <Field label="Stock mínimo"><Input inputMode="numeric" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value.replace(/\D/g, "") })} /></Field>
          {!supply && <Field label="Stock inicial"><Input inputMode="numeric" value={f.stock} onChange={(e) => setF({ ...f, stock: e.target.value.replace(/\D/g, "") })} /></Field>}
          <Field label={`Costo ref. (USD por ${f.unit === "u" ? "unidad" : f.unit === "g" ? "kg" : "litro"})`} hint={supply ? `Actual ${formatMoney(Number(supply.cost_cents))}` : undefined}>
            <Input inputMode="decimal" value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} />
          </Field>
        </div>
        {supply && <p className="text-xs text-muted">El stock no se edita directamente: usa «Ingreso» o «Ajuste» para que quede en el historial.</p>}
        {error && <p role="alert" className="rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>}
      </div>
      <div className="mt-5 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="accent" icon="check" loading={busy} disabled={f.name.trim().length < 2} onClick={save}>Guardar</Button>
      </div>
    </Modal>
  );
}
