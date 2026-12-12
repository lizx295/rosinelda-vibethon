"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { api, fmtDate, useApi } from "@/lib/client";
import { bpToPercent, formatMoney, invoiceNumber } from "@/lib/money";
import { Button, ErrorState, Field, Modal, Skeleton, Textarea, useToast } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { Logo } from "@/components/Logo";
import { useIsAdmin } from "@/components/app/session";

type Data = {
  invoice: {
    id: number; number: number; sale_id: number; status: string; created_at: string; customer_name: string; customer_id_type: string; customer_id_number: string;
    customer_address: string | null; customer_email: string | null; subtotal_cents: number; discount_cents: number; iva_rate_bp: number; iva_cents: number;
    total_cents: number; payment_method: string; void_reason: string | null; voided_at: string | null; voided_by_name: string | null; issued_by_name: string;
  };
  items: { id: number; product_name: string; quantity: number; unit_price_cents: number; discount_cents: number; line_total_cents: number; group_label: string | null }[];
  payment: { method: string; card_last4: string | null; reference: string | null; received_cents: number | null; change_cents: number | null };
  store: Record<string, string>;
};

const ID_LABEL: Record<string, string> = { consumidor_final: "Consumidor final", cedula: "Cédula", ruc: "RUC", pasaporte: "Pasaporte" };

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const toast = useToast();
  const isAdmin = useIsAdmin();
  const { data, error, loading, reload } = useApi<Data>(`/api/invoices/${id}`);
  const [qr, setQr] = useState("");
  const [voidOpen, setVoidOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [voiding, setVoiding] = useState(false);

  useEffect(() => {
    if (!data) return;
    const i = data.invoice;
    // QR de demostración con los datos clave del comprobante
    const payload = `ROSINELDA-DEMO|FAC ${invoiceNumber(i.number, data.store.invoice_establishment, data.store.invoice_point)}|RUC ${data.store.store_ruc}|${i.created_at}|TOTAL ${(Number(i.total_cents) / 100).toFixed(2)}|${i.status.toUpperCase()}`;
    QRCode.toDataURL(payload, { margin: 1, width: 180, color: { dark: "#2b1609", light: "#ffffff" } }).then(setQr);
  }, [data]);

  async function doVoid() {
    setVoiding(true);
    try {
      await api(`/api/invoices/${id}/void`, { method: "POST", json: { reason } });
      toast("Factura anulada. El stock fue devuelto al inventario.");
      setVoidOpen(false);
      reload();
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setVoiding(false);
    }
  }

  if (error) return <ErrorState message={error} onRetry={() => reload()} />;
  if (loading || !data) return <div className="mx-auto max-w-3xl space-y-3"><Skeleton className="h-12" /><Skeleton className="h-[600px]" /></div>;
  const { invoice: i, items, payment, store } = data;
  const voided = i.status === "anulada";

  return (
    <div className="mx-auto max-w-3xl">
      <div className="no-print mb-4 flex flex-wrap items-center gap-2">
        <Link prefetch={false} href="/app/facturas" className="inline-flex h-10 items-center gap-2 rounded-xl px-3 text-muted hover:bg-surface-2">
          <Icon name="arrowLeft" className="size-4" /> Facturas
        </Link>
        <div className="ml-auto flex gap-2">
          {isAdmin && !voided && <Button variant="outline" icon="ban" onClick={() => setVoidOpen(true)} className="text-danger">Anular</Button>}
          <Button icon="print" onClick={() => window.print()}>Imprimir</Button>
        </div>
      </div>

      <article className="print-area relative overflow-hidden rounded-3xl border border-line bg-white p-6 text-[#2b1609] shadow-soft sm:p-10">
        {voided && (
          <div className="pointer-events-none absolute inset-0 grid place-items-center">
            <span className="-rotate-12 rounded-2xl border-8 border-[#c81d2b]/40 px-8 py-2 font-brand text-6xl tracking-widest text-[#c81d2b]/40 sm:text-8xl">ANULADA</span>
          </div>
        )}
        <header className="grid items-start gap-6 border-b sm:grid-cols-[1fr_auto] border-[#ecd9c6] pb-6">
          <div>
            {/* La factura es "papel": el logo conserva sus colores originales también en modo oscuro */}
            <div style={{ "--logo-ink": "#5c300d", "--logo-tag": "#71c7e2" } as React.CSSProperties}>
              <Logo className="h-14 max-w-full sm:h-16" />
            </div>
            <div className="mt-3">
              <p className="text-sm">{store.store_legal_name}</p>
              <p className="text-sm">RUC {store.store_ruc}</p>
              <p className="max-w-xs text-xs text-[#7a5b47]">{store.store_address}</p>
            </div>
          </div>
          <div className="sm:text-right">
            <p className="font-brand text-sm uppercase tracking-wider text-[#e81f76]">Factura</p>
            <p className="tabular font-brand text-xl">{invoiceNumber(i.number, store.invoice_establishment, store.invoice_point)}</p>
            <p className="text-sm text-[#7a5b47]">Emitida: {fmtDate(i.created_at)}</p>
            <p className="mt-1 text-xs text-[#7a5b47]">Comprobante interno de demostración · sin validez tributaria</p>
          </div>
        </header>

        <section className="grid gap-4 border-b border-[#ecd9c6] py-5 text-sm sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wider text-[#7a5b47]">Cliente</p>
            <p className="font-brand text-base">{i.customer_name}</p>
            <p>{ID_LABEL[i.customer_id_type] ?? i.customer_id_type}: {i.customer_id_number}</p>
            {i.customer_address && <p>{i.customer_address}</p>}
            {i.customer_email && <p>{i.customer_email}</p>}
          </div>
          <div className="sm:text-right">
            <p className="text-xs uppercase tracking-wider text-[#7a5b47]">Forma de pago</p>
            <p className="font-brand text-base capitalize">{i.payment_method}</p>
            {payment.card_last4 && <p>Tarjeta •••• {payment.card_last4} · {payment.reference}</p>}
            {payment.method === "transferencia" && <p>Referencia {payment.reference}</p>}
            {payment.method === "efectivo" && payment.received_cents !== null && (
              <p>Recibido {formatMoney(Number(payment.received_cents))} · Vuelto {formatMoney(Number(payment.change_cents ?? 0))}</p>
            )}
            <p className="text-[#7a5b47]">Atendió: {i.issued_by_name} · Venta #{i.sale_id}</p>
          </div>
        </section>

        <table className="my-5 w-full text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-[#ecd9c6] text-left text-xs uppercase tracking-wider text-[#7a5b47]">
              <th className="py-2 pr-2 font-normal">Cant.</th>
              <th className="py-2 font-normal">Descripción</th>
              <th className="whitespace-nowrap py-2 text-right font-normal">P. unit.</th>
              <th className="hidden py-2 text-right font-normal sm:table-cell">Desc.</th>
              <th className="py-2 text-right font-normal">Total</th>
            </tr>
          </thead>
          <tbody className="tabular">
            {items.map((it) => (
              <tr key={it.id} className="border-b border-[#ecd9c6]/60">
                <td className="py-2 pr-2">{it.quantity}</td>
                <td className="py-2">{it.product_name}{it.group_label && <span className="text-xs text-[#7a5b47]"> · {it.group_label}</span>}</td>
                <td className="py-2 text-right">{formatMoney(Number(it.unit_price_cents))}</td>
                <td className="hidden py-2 text-right sm:table-cell">{Number(it.discount_cents) ? formatMoney(Number(it.discount_cents)) : "—"}</td>
                <td className="py-2 text-right">{formatMoney(Number(it.line_total_cents))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="flex flex-wrap items-end justify-between gap-6">
          <div className="flex items-center gap-3">
            {qr ? <img src={qr} alt="Código QR de demostración" className="size-28" /> : <div className="size-28 rounded bg-[#fbeee0]" />}
            <p className="max-w-[14rem] text-xs text-[#7a5b47]">Código QR de demostración con número, fecha y total del comprobante.</p>
          </div>
          <dl className="tabular w-64 space-y-1 text-sm">
            <div className="flex justify-between"><dt>Descuentos</dt><dd>−{formatMoney(Number(i.discount_cents))}</dd></div>
            <div className="flex justify-between"><dt>Subtotal {bpToPercent(Number(i.iva_rate_bp))} %</dt><dd>{formatMoney(Number(i.subtotal_cents))}</dd></div>
            <div className="flex justify-between"><dt>IVA {bpToPercent(Number(i.iva_rate_bp))} %</dt><dd>{formatMoney(Number(i.iva_cents))}</dd></div>
            <div className="flex justify-between border-t border-[#ecd9c6] pt-2 font-brand text-xl text-[#5c3317]"><dt>Total</dt><dd>{formatMoney(Number(i.total_cents))}</dd></div>
          </dl>
        </div>

        {voided && (
          <p className="mt-6 rounded-xl bg-[#c81d2b]/10 p-3 text-sm text-[#c81d2b]">
            Anulada el {fmtDate(i.voided_at)} por {i.voided_by_name}. Motivo: {i.void_reason}
          </p>
        )}
        <p className="mt-8 text-center font-display text-lg italic text-[#5c3317]">Gracias por preferirnos · {store.store_tagline}</p>
      </article>

      <Modal open={voidOpen} onClose={() => setVoidOpen(false)} title="Anular factura">
        <p className="mb-3 text-sm text-muted">La venta quedará anulada y los insumos de su receta volverán al inventario. Esta acción no se puede deshacer.</p>
        <Field label="Motivo de la anulación">
          <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ej.: el cliente desistió del pedido" autoFocus />
        </Field>
        <div className="mt-4 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setVoidOpen(false)}>Volver</Button>
          <Button variant="danger" icon="ban" loading={voiding} disabled={reason.trim().length < 5} onClick={doVoid}>Anular factura</Button>
        </div>
      </Modal>
    </div>
  );
}
