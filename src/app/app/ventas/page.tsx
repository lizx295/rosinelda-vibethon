"use client";
import Link from "next/link";
import { useState } from "react";
import { api, fmtDate, fmtQty, useApi } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { Badge, Button, Card, Empty, ErrorState, Input, Modal, PageHeader, Select, Skeleton, useToast } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { PaymentDialog } from "@/components/app/PaymentDialog";

type Sale = {
  id: number; status: string; total_cents: number; created_at: string; paid_at: string | null; customer: string; cashier: string;
  invoice_id: number | null; invoice_number: number | null; method: string | null; attempts: number; units: number;
};
type Detail = {
  sale: Sale & { subtotal_cents: number; iva_cents: number; iva_rate_bp: number; discount_cents: number; gross_cents: number; discount_note: string | null; id_number: string };
  items: { id: number; product_name: string; quantity: number; unit_price_cents: number; discount_cents: number; line_total_cents: number; group_label: string | null }[];
  payments: { id: number; method: string; status: string; amount_cents: number; message: string; created_at: string; card_last4: string | null; reference: string | null; change_cents: number | null; user_name: string }[];
  movements: { id: number; supply: string; unit: string; quantity: number; type: string; stock_after: number }[];
};

const STATUS: Record<string, { label: string; tone: "ok" | "warn" | "danger" | "neutral" }> = {
  pagada: { label: "Pagada", tone: "ok" },
  pendiente: { label: "Pendiente", tone: "warn" },
  anulada: { label: "Anulada", tone: "danger" },
  cancelada: { label: "Cancelada", tone: "neutral" },
};

export default function SalesPage() {
  const toast = useToast();
  const [status, setStatus] = useState("");
  const [date, setDate] = useState("");
  const qs = new URLSearchParams({ ...(status && { status }), ...(date && { date }) }).toString();
  const { data, error, loading, reload } = useApi<{ sales: Sale[] }>(`/api/sales${qs ? `?${qs}` : ""}`);
  const [openId, setOpenId] = useState<number | null>(null);
  const detail = useApi<Detail>(openId ? `/api/sales/${openId}` : null);
  const [pay, setPay] = useState<{ saleId: number; total: number } | null>(null);

  async function cancel(id: number) {
    try {
      await api(`/api/sales/${id}/cancel`, { method: "POST" });
      toast("Pedido cancelado.");
      setOpenId(null);
      reload();
    } catch (e) {
      toast((e as Error).message, "danger");
    }
  }

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Ventas" subtitle="Cada venta con sus intentos de pago, factura y movimientos de stock." />
      <div className="mb-4 flex flex-wrap gap-2">
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-44" aria-label="Estado">
          <option value="">Todos los estados</option>
          {Object.entries(STATUS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </Select>
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} className="w-44" aria-label="Fecha" />
        {(status || date) && <Button variant="ghost" onClick={() => { setStatus(""); setDate(""); }}>Limpiar</Button>}
      </div>

      <Card className="overflow-hidden">
        {error ? (
          <div className="p-4"><ErrorState message={error} onRetry={() => reload()} /></div>
        ) : loading && !data ? (
          <div className="space-y-2 p-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !data?.sales.length ? (
          <Empty icon="layers" title="No hay ventas con esos filtros" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-surface-2 text-left text-muted">
                <tr>
                  <th className="px-4 py-3 font-brand font-normal">#</th>
                  <th className="px-4 py-3 font-brand font-normal">Fecha</th>
                  <th className="px-4 py-3 font-brand font-normal">Cliente</th>
                  <th className="hidden px-4 py-3 font-brand font-normal md:table-cell">Cajero</th>
                  <th className="hidden px-4 py-3 font-brand font-normal sm:table-cell">Pago</th>
                  <th className="px-4 py-3 font-brand font-normal">Estado</th>
                  <th className="px-4 py-3 text-right font-brand font-normal">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.sales.map((s) => (
                  <tr key={s.id} onClick={() => setOpenId(s.id)} className="cursor-pointer hover:bg-surface-2/60">
                    <td className="tabular px-4 py-3 font-brand">{s.id}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-xs text-muted sm:text-sm">{fmtDate(s.paid_at ?? s.created_at)}</td>
                    <td className="max-w-48 truncate px-4 py-3">{s.customer}</td>
                    <td className="hidden px-4 py-3 text-muted md:table-cell">{s.cashier}</td>
                    <td className="hidden px-4 py-3 capitalize sm:table-cell">{s.method ?? <span className="text-muted">{s.attempts ? `${s.attempts} intento(s)` : "—"}</span>}</td>
                    <td className="px-4 py-3"><Badge tone={STATUS[s.status]?.tone}>{STATUS[s.status]?.label}</Badge></td>
                    <td className="tabular px-4 py-3 text-right font-brand">{formatMoney(Number(s.total_cents))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal open={openId !== null} onClose={() => setOpenId(null)} title={`Venta #${openId ?? ""}`} wide>
        {detail.error ? (
          <ErrorState message={detail.error} onRetry={() => detail.reload()} />
        ) : !detail.data || detail.loading ? (
          <div className="space-y-2">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
        ) : (
          <SaleDetail d={detail.data} onPay={() => setPay({ saleId: detail.data!.sale.id, total: Number(detail.data!.sale.total_cents) })} onCancel={() => cancel(detail.data!.sale.id)} />
        )}
      </Modal>

      {pay && (
        <PaymentDialog
          open
          saleId={pay.saleId}
          total={pay.total}
          onPaid={() => { reload(); detail.reload(); }}
          onClose={() => setPay(null)}
        />
      )}
    </div>
  );
}

function SaleDetail({ d, onPay, onCancel }: { d: Detail; onPay: () => void; onCancel: () => void }) {
  const s = d.sale;
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={STATUS[s.status]?.tone}>{STATUS[s.status]?.label}</Badge>
        <span className="text-sm text-muted">{s.customer} · {s.cashier} · {fmtDate(s.created_at)}</span>
        <div className="ml-auto flex gap-2">
          {s.status === "pendiente" && (
            <>
              <Button size="sm" variant="outline" icon="x" onClick={onCancel}>Cancelar pedido</Button>
              <Button size="sm" variant="accent" icon="cash" onClick={onPay}>Cobrar</Button>
            </>
          )}
          {s.invoice_id && (
            <Link prefetch={false} href={`/app/facturas/${s.invoice_id}`} className="inline-flex h-8 items-center gap-1.5 rounded-xl border border-line px-3 font-brand text-sm hover:bg-surface-2">
              <Icon name="receipt" className="size-4" /> Factura {String(s.invoice_number).padStart(9, "0")}
            </Link>
          )}
        </div>
      </div>

      <table className="w-full text-sm">
        <tbody className="divide-y divide-line">
          {d.items.map((i) => (
            <tr key={i.id}>
              <td className="py-2">
                {i.product_name}
                {i.group_label && <span className="ml-2 text-xs text-accent">{i.group_label}</span>}
              </td>
              <td className="tabular py-2 text-right text-muted">{i.quantity} × {formatMoney(Number(i.unit_price_cents))}</td>
              <td className="tabular py-2 text-right">{Number(i.discount_cents) > 0 && <span className="mr-2 text-xs text-accent">−{formatMoney(Number(i.discount_cents))}</span>}{formatMoney(Number(i.line_total_cents))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <dl className="tabular ml-auto max-w-xs space-y-1 text-sm">
        <div className="flex justify-between"><dt className="text-muted">Descuentos{s.discount_note ? ` (${s.discount_note})` : ""}</dt><dd>−{formatMoney(Number(s.discount_cents))}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(Number(s.subtotal_cents))}</dd></div>
        <div className="flex justify-between"><dt className="text-muted">IVA {Number(s.iva_rate_bp) / 100} %</dt><dd>{formatMoney(Number(s.iva_cents))}</dd></div>
        <div className="flex justify-between font-brand text-lg text-primary"><dt>Total</dt><dd>{formatMoney(Number(s.total_cents))}</dd></div>
      </dl>

      <section>
        <h3 className="mb-2 font-brand">Intentos de pago</h3>
        {d.payments.length ? (
          <ul className="space-y-1.5 text-sm">
            {d.payments.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-surface-2 px-3 py-2">
                <Badge tone={p.status === "aprobado" ? "ok" : "danger"}>{p.status}</Badge>
                <span className="capitalize">{p.method}</span>
                {p.card_last4 && <span className="text-muted">•••• {p.card_last4}</span>}
                {p.reference && <span className="text-muted">Ref. {p.reference}</span>}
                <span className="text-muted">{p.message}</span>
                {p.change_cents ? <span className="text-muted">Vuelto {formatMoney(Number(p.change_cents))}</span> : null}
                <span className="ml-auto text-xs text-muted">{fmtDate(p.created_at)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">Sin intentos de pago.</p>
        )}
      </section>

      <section>
        <h3 className="mb-2 font-brand">Movimientos de inventario</h3>
        {d.movements.length ? (
          <ul className="grid gap-1 text-sm sm:grid-cols-2">
            {d.movements.map((m) => (
              <li key={m.id} className="flex justify-between gap-2 rounded-lg px-2 py-1 odd:bg-surface-2/60">
                <span className="truncate">{m.supply}</span>
                <span className={`tabular shrink-0 ${Number(m.quantity) < 0 ? "text-danger" : "text-ok"}`}>{Number(m.quantity) > 0 ? "+" : ""}{fmtQty(Number(m.quantity), m.unit)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted">El stock se descuenta cuando el pago es aprobado.</p>
        )}
      </section>
    </div>
  );
}
