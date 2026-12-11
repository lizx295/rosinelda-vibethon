"use client";
import Link from "next/link";
import { useState } from "react";
import { api, centsFromInput } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { Button, Field, Input, Modal } from "@/components/ui";
import { Icon, type IconName } from "@/components/Icon";

type PayResult =
  | { status: "aprobado"; invoiceId: number; invoiceNumber: number; change: number | null; message: string }
  | { status: "rechazado"; message: string };

const METHODS: { id: "efectivo" | "tarjeta" | "transferencia"; label: string; icon: IconName }[] = [
  { id: "efectivo", label: "Efectivo", icon: "cash" },
  { id: "tarjeta", label: "Tarjeta", icon: "card" },
  { id: "transferencia", label: "Transferencia", icon: "transfer" },
];

/** Cobro simulado de una venta pendiente. Cada intento queda guardado en la base. */
export function PaymentDialog({
  saleId,
  total,
  open,
  onClose,
  onPaid,
}: {
  saleId: number;
  total: number;
  open: boolean;
  onClose: () => void;
  onPaid: (r: { invoiceId: number; invoiceNumber: number; change: number | null }) => void;
}) {
  const [method, setMethod] = useState<(typeof METHODS)[number]["id"]>("efectivo");
  const [received, setReceived] = useState("");
  const [card, setCard] = useState("");
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [attempts, setAttempts] = useState<{ method: string; message: string; ok: boolean }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Extract<PayResult, { status: "aprobado" }> | null>(null);

  const receivedCents = centsFromInput(received);
  const change = receivedCents !== null ? receivedCents - total : null;
  const quick = [...new Set([total, Math.ceil(total / 100) * 100, Math.ceil(total / 500) * 500, Math.ceil(total / 1000) * 1000, 2000])].filter((v) => v >= total).slice(0, 4);

  async function pay() {
    setLoading(true);
    setError(null);
    try {
      const body =
        method === "efectivo"
          ? { method, receivedCents: receivedCents ?? -1 }
          : method === "tarjeta"
            ? { method, cardNumber: card }
            : { method, reference };
      const r = await api<PayResult>(`/api/sales/${saleId}/pay`, { method: "POST", json: body });
      setAttempts((a) => [...a, { method, message: r.message, ok: r.status === "aprobado" }]);
      if (r.status === "aprobado") {
        setDone(r);
        onPaid(r);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setAttempts((a) => [...a, { method, message: e instanceof Error ? e.message : "Error", ok: false }]);
    } finally {
      setLoading(false);
    }
  }

  const canPay =
    method === "efectivo" ? receivedCents !== null && receivedCents > 0 : method === "tarjeta" ? card.replace(/\D/g, "").length >= 13 : reference.trim().length >= 6;

  return (
    <Modal open={open} onClose={onClose} title={done ? "Venta cerrada" : `Cobrar venta #${saleId}`}>
      {done ? (
        <div className="animate-pop text-center">
          <div className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-ok/15 text-ok">
            <svg viewBox="0 0 52 52" className="size-12" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 27l8 8 16-17" strokeDasharray="48" strokeDashoffset="48" style={{ animation: "swirl .5s .15s ease-out forwards" }} />
            </svg>
          </div>
          <p className="font-display text-2xl font-semibold text-primary">Pago aprobado</p>
          <p className="mt-1 text-muted">Factura N.º {String(done.invoiceNumber).padStart(9, "0")} emitida y stock descontado.</p>
          {done.change !== null && done.change > 0 && (
            <p className="mt-4 rounded-2xl bg-amarillo/25 p-4">
              <span className="block text-sm text-muted">Vuelto a entregar</span>
              <span className="tabular font-brand text-4xl text-ink">{formatMoney(done.change)}</span>
            </p>
          )}
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Link href={`/app/facturas/${done.invoiceId}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface font-brand hover:bg-surface-2">
              <Icon name="print" className="size-5" /> Ver e imprimir
            </Link>
            <Button size="lg" variant="accent" onClick={onClose} icon="plus">
              Nueva venta
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          <div className="rounded-2xl bg-surface-2 p-4 text-center">
            <p className="text-sm text-muted">Total a cobrar</p>
            <p className="tabular font-brand text-4xl text-primary">{formatMoney(total)}</p>
          </div>
          <div className="grid grid-cols-3 gap-2" role="tablist" aria-label="Forma de pago">
            {METHODS.map((m) => (
              <button
                key={m.id}
                role="tab"
                aria-selected={method === m.id}
                onClick={() => {
                  setMethod(m.id);
                  setError(null);
                }}
                className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-3 font-brand text-sm transition ${
                  method === m.id ? "border-accent bg-accent/10 text-accent" : "border-line hover:bg-surface-2"
                }`}
              >
                <Icon name={m.icon} className="size-6" />
                {m.label}
              </button>
            ))}
          </div>

          {method === "efectivo" && (
            <div className="space-y-3">
              <Field label="Efectivo recibido (USD)">
                <Input inputMode="decimal" value={received} onChange={(e) => setReceived(e.target.value)} placeholder="0.00" className="tabular text-lg" autoFocus />
              </Field>
              <div className="flex flex-wrap gap-2">
                {quick.map((q) => (
                  <button key={q} onClick={() => setReceived((q / 100).toFixed(2))} className="tabular rounded-full border border-line px-3 py-1.5 font-brand text-sm hover:bg-surface-2">
                    {q === total ? "Exacto" : formatMoney(q)}
                  </button>
                ))}
              </div>
              {change !== null && (
                <p className={`flex justify-between rounded-xl px-4 py-3 font-brand ${change >= 0 ? "bg-ok/10 text-ok" : "bg-danger/10 text-danger"}`}>
                  <span>{change >= 0 ? "Vuelto" : "Falta"}</span>
                  <span className="tabular text-xl">{formatMoney(Math.abs(change))}</span>
                </p>
              )}
            </div>
          )}

          {method === "tarjeta" && (
            <div className="space-y-3">
              <Field label="Número de tarjeta (simulado)" hint="No se guarda el número: solo los últimos 4 dígitos.">
                <Input
                  inputMode="numeric"
                  autoComplete="off"
                  value={card}
                  onChange={(e) => setCard(e.target.value.replace(/[^\d ]/g, "").slice(0, 23))}
                  placeholder="4111 1111 1111 1111"
                  className="tabular tracking-wider"
                  autoFocus
                />
              </Field>
              <div className="rounded-xl border border-dashed border-line p-3 text-sm">
                <p className="mb-2 font-brand">Tarjetas de prueba</p>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["4111 1111 1111 1111", "Aprobada", "ok"],
                    ["4000 0000 0000 0002", "Fondos insuficientes", "danger"],
                    ["5555 5555 5555 4444", "Aprobada", "ok"],
                  ].map(([n, l, t]) => (
                    <button key={n} onClick={() => setCard(n)} className="rounded-lg bg-surface-2 px-2.5 py-1.5 text-left hover:brightness-95">
                      <span className="tabular block text-xs">{n}</span>
                      <span className={`text-xs ${t === "ok" ? "text-ok" : "text-danger"}`}>{l}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {method === "transferencia" && (
            <Field label="Número de referencia" hint="De 6 a 20 caracteres. Una referencia ya usada se rechaza.">
              <Input value={reference} onChange={(e) => setReference(e.target.value.toUpperCase())} placeholder="TRX123456" autoFocus />
            </Field>
          )}

          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
              <Icon name="alert" className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}
          {attempts.length > 0 && (
            <div>
              <p className="mb-1 text-xs text-muted">Intentos de pago registrados</p>
              <ul className="space-y-1 text-sm">
                {attempts.map((a, i) => (
                  <li key={i} className={`flex items-center gap-2 ${a.ok ? "text-ok" : "text-danger"}`}>
                    <Icon name={a.ok ? "check" : "x"} className="size-4" />
                    <span className="capitalize">{a.method}</span> · {a.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <Button size="lg" className="w-full" variant="accent" onClick={pay} loading={loading} disabled={!canPay}>
            Cobrar {formatMoney(total)}
          </Button>
          <p className="text-center text-xs text-muted">Si cierras esta ventana el pedido queda pendiente en Ventas.</p>
        </div>
      )}
    </Modal>
  );
}
