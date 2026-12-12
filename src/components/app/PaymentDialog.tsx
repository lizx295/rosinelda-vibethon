"use client";
import Link from "next/link";
import QRCode from "qrcode";
import { useEffect, useState } from "react";
import { api, centsFromInput } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { Button, Field, Input, Modal } from "@/components/ui";
import { Icon, type IconName } from "@/components/Icon";

type PayResult =
  | { status: "aprobado"; invoiceId: number; invoiceNumber: number; change: number | null; message: string }
  | { status: "rechazado"; message: string };

type Method = "efectivo" | "tarjeta" | "transferencia";

const METHODS: { id: Method; label: string; icon: IconName }[] = [
  { id: "efectivo", label: "Efectivo", icon: "cash" },
  { id: "tarjeta", label: "Tarjeta", icon: "card" },
  { id: "transferencia", label: "Transferencia", icon: "transfer" },
];

/** Pasos que se muestran mientras se "procesa" el pago, para que la simulación se sienta real. */
const STEPS: Record<Method, string[]> = {
  efectivo: ["Abriendo la caja", "Contando el efectivo", "Registrando el pago"],
  tarjeta: ["Conectando con el datáfono", "Leyendo la tarjeta", "Autorizando con el banco"],
  transferencia: ["Buscando la referencia", "Verificando la acreditación", "Confirmando el pago"],
};

/** Billetes y monedas en dólares (moneda oficial de Ecuador), en centavos. */
const BILLS = [2000, 1000, 500, 100];
const COINS = [50, 25, 10, 5, 1];

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Desglosa un monto en billetes y monedas, de mayor a menor. */
function breakdown(cents: number) {
  const out: { v: number; n: number }[] = [];
  let rest = cents;
  for (const v of [...BILLS, ...COINS]) {
    const n = Math.floor(rest / v);
    if (n > 0) out.push({ v, n });
    rest -= n * v;
  }
  return out;
}

function Bill({ value, small }: { value: number; small?: boolean }) {
  const label = `$${value / 100}`;
  return (
    <svg viewBox="0 0 120 56" className={small ? "h-7 w-auto" : "h-11 w-auto sm:h-12"} aria-hidden>
      <rect x="1" y="1" width="118" height="54" rx="6" fill="#dfe8cf" stroke="#6f8a55" strokeWidth="2" />
      <rect x="7" y="7" width="106" height="42" rx="3" fill="none" stroke="#9ab27e" strokeWidth="1.2" strokeDasharray="2 2" />
      <ellipse cx="60" cy="28" rx="15" ry="17" fill="#c6d6b0" stroke="#6f8a55" strokeWidth="1.2" />
      <circle cx="60" cy="23" r="5" fill="#8aa56c" />
      <path d="M50 38c2-6 18-6 20 0" fill="#8aa56c" />
      <text x="15" y="22" fontSize="14" fontWeight="700" fill="#3f5a2a" fontFamily="var(--font-myriad), sans-serif">{label}</text>
      <text x="105" y="46" fontSize="14" fontWeight="700" fill="#3f5a2a" textAnchor="end" fontFamily="var(--font-myriad), sans-serif">{label}</text>
    </svg>
  );
}

function Coin({ value, small }: { value: number; small?: boolean }) {
  const gold = value === 1;
  return (
    <svg viewBox="0 0 56 56" className={small ? "size-7" : "size-11 sm:size-12"} aria-hidden>
      <circle cx="28" cy="28" r="26" fill={gold ? "#d9a35a" : "#d4d6d8"} stroke={gold ? "#9a6a2a" : "#8d9094"} strokeWidth="2.5" />
      <circle cx="28" cy="28" r="20" fill="none" stroke={gold ? "#b98642" : "#a9acb0"} strokeWidth="1.2" strokeDasharray="1.5 2.5" />
      <ellipse cx="21" cy="19" rx="8" ry="4" fill="#fff" opacity=".35" transform="rotate(-30 21 19)" />
      <text x="28" y="33" textAnchor="middle" fontSize="15" fontWeight="700" fill={gold ? "#5e3f12" : "#4a4d51"} fontFamily="var(--font-myriad), sans-serif">
        {value}¢
      </text>
    </svg>
  );
}

function Money({ value, small }: { value: number; small?: boolean }) {
  return value >= 100 ? <Bill value={value} small={small} /> : <Coin value={value} small={small} />;
}

function ChangeChips({ cents, center }: { cents: number; center?: boolean }) {
  return (
    <div className={`mt-2 flex flex-wrap items-center gap-2 ${center ? "justify-center" : ""}`}>
      {breakdown(cents).map(({ v, n }, i) => (
        <span key={v} className="inline-flex animate-pop items-center gap-1 rounded-lg bg-surface px-2 py-1 text-sm shadow-sm" style={{ animationDelay: `${i * 60}ms` }}>
          <Money value={v} small /> <span className="tabular font-brand">× {n}</span>
        </span>
      ))}
    </div>
  );
}

/* --------------------------------------------------------------- efectivo */

function CashPanel({ total, received, setReceived }: { total: number; received: string; setReceived: (v: string) => void }) {
  const cents = centsFromInput(received) ?? 0;
  const [tray, setTray] = useState<number[]>([]);
  const change = cents - total;
  const add = (v: number) => {
    setTray((t) => [...t, v]);
    setReceived(((cents + v) / 100).toFixed(2));
  };
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted">Toca los billetes y monedas que te entrega el cliente, o escribe el monto.</p>
      <div className="flex flex-wrap items-center gap-2">
        {BILLS.map((v) => (
          <button key={v} type="button" onClick={() => add(v)} className="rounded-lg transition hover:-translate-y-0.5 hover:drop-shadow-md active:scale-95" aria-label={`Agregar ${formatMoney(v)}`}>
            <Bill value={v} />
          </button>
        ))}
        {COINS.slice(0, 4).map((v) => (
          <button key={v} type="button" onClick={() => add(v)} className="rounded-full transition hover:-translate-y-0.5 hover:drop-shadow-md active:scale-95" aria-label={`Agregar ${v} centavos`}>
            <Coin value={v} />
          </button>
        ))}
      </div>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <Field label="Efectivo recibido (USD)">
            <Input inputMode="decimal" value={received} onChange={(e) => { setTray([]); setReceived(e.target.value); }} placeholder="0.00" className="tabular text-lg" />
          </Field>
        </div>
        <button type="button" onClick={() => { setTray([]); setReceived((total / 100).toFixed(2)); }} className="h-11 shrink-0 rounded-xl border border-line px-3 font-brand text-sm hover:bg-surface-2">
          Exacto
        </button>
        {cents > 0 && (
          <button type="button" onClick={() => { setTray([]); setReceived(""); }} className="grid size-11 shrink-0 place-items-center rounded-xl text-muted hover:bg-danger/10 hover:text-danger" aria-label="Vaciar">
            <Icon name="trash" className="size-5" />
          </button>
        )}
      </div>
      {tray.length > 0 && (
        <div className="flex min-h-12 flex-wrap items-center gap-1 rounded-xl bg-surface-2 p-2" aria-label="Efectivo en la bandeja">
          {tray.map((v, i) => (
            <span key={i} className="animate-pop">
              <Money value={v} small />
            </span>
          ))}
        </div>
      )}
      {cents > 0 && (
        <div className={`animate-rise rounded-2xl p-4 ${change >= 0 ? "bg-ok/10" : "bg-danger/10"}`}>
          <p className={`flex items-baseline justify-between font-brand ${change >= 0 ? "text-ok" : "text-danger"}`}>
            <span>{change >= 0 ? "Vuelto a entregar" : "Falta por cobrar"}</span>
            <span className="tabular text-2xl">{formatMoney(Math.abs(change))}</span>
          </p>
          {change > 0 && <ChangeChips cents={change} />}
        </div>
      )}
    </div>
  );
}

/* ----------------------------------------------------------------- tarjeta */

function brandOf(num: string): "visa" | "mastercard" | "otra" {
  if (/^4/.test(num)) return "visa";
  if (/^(5[1-5]|2[2-7])/.test(num)) return "mastercard";
  return "otra";
}

function CardPreview({ number, rejected }: { number: string; rejected: boolean }) {
  const digits = number.replace(/\D/g, "");
  const brand = brandOf(digits);
  const shown = (digits + "•".repeat(Math.max(0, 16 - digits.length))).slice(0, 16).replace(/(.{4})/g, "$1 ").trim();
  const bg =
    brand === "visa"
      ? "from-[#1a3a8f] via-[#2552c4] to-[#0f2463]"
      : brand === "mastercard"
        ? "from-[#2b2b2b] via-[#444] to-[#151515]"
        : "from-cafe via-[#7a4520] to-[#3b1d08]";
  return (
    <div className={`relative mx-auto aspect-[1.586] w-full max-w-xs overflow-hidden rounded-2xl bg-gradient-to-br ${bg} p-5 text-white shadow-xl transition-colors duration-500 ${rejected ? "animate-shake ring-4 ring-danger/60" : ""}`}>
      <div className="pointer-events-none absolute -right-10 -top-16 size-48 rounded-full bg-white/10" />
      <div className="pointer-events-none absolute -bottom-20 -left-10 size-48 rounded-full bg-white/5" />
      <div className="card-shine pointer-events-none absolute inset-0" />
      <div className="flex items-start justify-between">
        <svg viewBox="0 0 44 34" className="h-8 w-auto" aria-hidden>
          <rect x="1" y="1" width="42" height="32" rx="6" fill="#e6c565" stroke="#b08f35" />
          <path d="M1 12h14M1 22h14M29 12h14M29 22h14M15 1v32M29 1v32" stroke="#b08f35" strokeWidth="1.2" />
        </svg>
        <svg viewBox="0 0 24 24" className="size-6 opacity-80" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
          <path d="M8 8a6 6 0 0 1 0 8M12 5a10 10 0 0 1 0 14M16 2.5a14 14 0 0 1 0 19" />
        </svg>
      </div>
      <p className="tabular mt-[8%] font-mono text-base tracking-[0.12em] drop-shadow min-[380px]:text-lg sm:text-xl">{shown}</p>
      <div className="mt-[5%] flex items-end justify-between">
        <div className="text-[10px] uppercase leading-tight tracking-widest opacity-80">
          Cliente Rosinelda
          <span className="block opacity-80">Vence 12/29</span>
        </div>
        {brand === "visa" && <span className="font-display text-2xl font-bold italic tracking-tight">VISA</span>}
        {brand === "mastercard" && (
          <svg viewBox="0 0 48 30" className="h-8 w-auto" aria-label="Mastercard">
            <circle cx="17" cy="15" r="13" fill="#eb001b" />
            <circle cx="31" cy="15" r="13" fill="#f79e1b" fillOpacity=".9" />
          </svg>
        )}
        {brand === "otra" && <Icon name="card" className="size-7 opacity-80" />}
      </div>
    </div>
  );
}

function CardPanel({ card, setCard, rejected }: { card: string; setCard: (v: string) => void; rejected: boolean }) {
  return (
    <div className="space-y-4">
      <CardPreview number={card} rejected={rejected} />
      <Field label="Número de tarjeta (simulado)" hint="No se guarda el número: solo los últimos 4 dígitos.">
        <Input
          inputMode="numeric"
          autoComplete="off"
          value={card}
          onChange={(e) => setCard(e.target.value.replace(/\D/g, "").slice(0, 19).replace(/(\d{4})(?=\d)/g, "$1 "))}
          placeholder="4111 1111 1111 1111"
          className="tabular tracking-wider"
        />
      </Field>
      <div>
        <p className="mb-2 text-xs text-muted">Tarjetas de prueba</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {[
            ["4111 1111 1111 1111", "Visa · aprobada", "ok"],
            ["5555 5555 5555 4444", "Mastercard · aprobada", "ok"],
            ["4000 0000 0000 0002", "Fondos insuficientes", "danger"],
          ].map(([n, l, t]) => (
            <button key={n} type="button" onClick={() => setCard(n)} className={`rounded-xl border px-3 py-2 text-left transition hover:-translate-y-0.5 hover:shadow-sm ${card === n ? "border-accent bg-accent/5" : "border-line bg-surface"}`}>
              <span className="tabular block text-xs">•••• {n.slice(-4)}</span>
              <span className={`text-xs font-semibold ${t === "ok" ? "text-ok" : "text-danger"}`}>{l}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------- transferencia */

function TransferPanel({ total, saleId, reference, setReference }: { total: number; saleId: number; reference: string; setReference: (v: string) => void }) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    const payload = `ROSINELDA|DEMO|VENTA ${saleId}|USD ${(total / 100).toFixed(2)}`;
    QRCode.toDataURL(payload, { margin: 1, width: 220, color: { dark: "#2b1609", light: "#ffffff" } }).then(setQr, () => setQr(null));
  }, [saleId, total]);
  return (
    <div className="space-y-4">
      <div className="grid items-center gap-4 rounded-2xl bg-gradient-to-br from-surface-2 to-surface p-4 sm:grid-cols-[auto_1fr]">
        <div className="relative mx-auto size-32 overflow-hidden rounded-xl bg-white p-2 shadow-sm">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {qr ? <img src={qr} alt="Código QR para pagar por transferencia (demostración)" className="size-full" /> : <div className="size-full animate-pulse rounded-lg bg-surface-2" />}
          <span className="qr-scan pointer-events-none absolute inset-x-2 h-0.5 rounded bg-accent/70 shadow-[0_0_8px_var(--accent)]" />
        </div>
        <dl className="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-sm">
          <dt className="text-muted">Titular</dt>
          <dd className="font-brand">Rosinelda (demo)</dd>
          <dt className="text-muted">Cuenta</dt>
          <dd className="tabular font-brand">Ahorros 0000 1988 45</dd>
          <dt className="text-muted">Concepto</dt>
          <dd className="font-brand">Venta #{saleId}</dd>
          <dt className="text-muted">Monto</dt>
          <dd className="tabular font-brand text-lg text-primary">{formatMoney(total)}</dd>
        </dl>
      </div>
      <Field label="Número de referencia del comprobante" hint="De 6 a 20 caracteres. Una referencia ya usada se rechaza.">
        <Input value={reference} onChange={(e) => setReference(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ""))} placeholder="TRX123456" className="tabular" />
      </Field>
      <button
        type="button"
        onClick={() => setReference(`TRX${Date.now().toString().slice(-8)}`)}
        className="inline-flex items-center gap-2 rounded-full border border-dashed border-accent/60 px-3 py-1.5 font-brand text-sm text-accent hover:bg-accent/5"
      >
        <Icon name="sparkle" className="size-4" /> Simular comprobante del cliente
      </button>
    </div>
  );
}

/* ------------------------------------------------------------- procesando */

function Processing({ method }: { method: Method }) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => Math.min(x + 1, STEPS[method].length - 1)), 550);
    return () => clearInterval(t);
  }, [method]);
  return (
    <div className="animate-pop py-6 text-center" role="status" aria-live="polite">
      <div className="relative mx-auto mb-5 size-24">
        <div className="absolute inset-0 animate-spin rounded-full border-4 border-accent/15 border-t-accent" />
        <div className="absolute inset-3 grid place-items-center rounded-full bg-accent/10 text-accent">
          <Icon name={METHODS.find((m) => m.id === method)!.icon} className="size-9" />
        </div>
      </div>
      <ol className="mx-auto max-w-xs space-y-2 text-left">
        {STEPS[method].map((s, k) => (
          <li key={s} className={`flex items-center gap-2 text-sm transition-all duration-300 ${k <= i ? "opacity-100" : "translate-x-2 opacity-30"}`}>
            <span className={`grid size-5 place-items-center rounded-full ${k < i ? "bg-ok text-white" : k === i ? "bg-accent/20 text-accent" : "bg-surface-2"}`}>
              {k < i ? <Icon name="check" className="size-3.5" /> : k === i ? <span className="size-1.5 animate-ping rounded-full bg-accent" /> : null}
            </span>
            {s}
          </li>
        ))}
      </ol>
    </div>
  );
}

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
  const [method, setMethod] = useState<Method>("efectivo");
  const [received, setReceived] = useState("");
  const [card, setCard] = useState("");
  const [reference, setReference] = useState("");
  const [loading, setLoading] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [attempts, setAttempts] = useState<{ method: string; message: string; ok: boolean }[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<Extract<PayResult, { status: "aprobado" }> | null>(null);

  const receivedCents = centsFromInput(received);

  async function pay() {
    setLoading(true);
    setError(null);
    setRejected(false);
    const body =
      method === "efectivo"
        ? { method, receivedCents: receivedCents ?? -1 }
        : method === "tarjeta"
          ? { method, cardNumber: card }
          : { method, reference };
    // Espera mínima para que se vean los pasos del datáfono o del banco
    const wait = sleep(method === "efectivo" ? 900 : 1700);
    try {
      const r = await api<PayResult>(`/api/sales/${saleId}/pay`, { method: "POST", json: body });
      await wait;
      setAttempts((a) => [...a, { method, message: r.message, ok: r.status === "aprobado" }]);
      if (r.status === "aprobado") {
        setDone(r);
        onPaid(r);
      } else {
        setRejected(true);
        setError(r.message);
      }
    } catch (e) {
      await wait;
      setRejected(true);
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
        <div className="relative animate-pop overflow-hidden text-center">
          <div className="pointer-events-none absolute inset-x-0 top-0 h-28" aria-hidden>
            {Array.from({ length: 14 }, (_, i) => (
              <span
                key={i}
                className="confetti absolute top-0 block h-2.5 w-1.5 rounded-sm"
                style={{ left: `${6 + i * 6.5}%`, background: ["#e81f76", "#f5c242", "#71c7e2", "#5c300d", "#8bc34a"][i % 5], animationDelay: `${(i % 5) * 70}ms` }}
              />
            ))}
          </div>
          <div className="mx-auto mb-4 grid size-20 place-items-center rounded-full bg-ok/15 text-ok">
            <svg viewBox="0 0 52 52" className="size-12" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 27l8 8 16-17" strokeDasharray="48" strokeDashoffset="48" style={{ animation: "swirl .5s .15s ease-out forwards" }} />
            </svg>
          </div>
          <p className="font-display text-2xl font-semibold text-primary">Pago aprobado</p>
          <p className="mt-1 text-muted">Factura N.º {String(done.invoiceNumber).padStart(9, "0")} emitida y stock descontado.</p>
          {done.change !== null && done.change > 0 && (
            <div className="mt-4 rounded-2xl bg-amarillo/25 p-4">
              <span className="block text-sm text-muted">Vuelto a entregar</span>
              <span className="tabular font-brand text-4xl text-ink">{formatMoney(done.change)}</span>
              <ChangeChips cents={done.change} center />
            </div>
          )}
          <div className="mt-6 grid gap-2 sm:grid-cols-2">
            <Link prefetch={false} href={`/app/facturas/${done.invoiceId}`} className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border border-line bg-surface font-brand hover:bg-surface-2">
              <Icon name="print" className="size-5" /> Ver e imprimir
            </Link>
            <Button size="lg" variant="accent" onClick={onClose} icon="plus">
              Nueva venta
            </Button>
          </div>
        </div>
      ) : loading ? (
        <Processing method={method} />
      ) : (
        <div className="space-y-5">
          <div className="flex items-center justify-between rounded-2xl bg-gradient-to-r from-cafe to-[#7a4520] px-5 py-4 text-crema shadow-soft">
            <span className="text-sm opacity-80">Total a cobrar</span>
            <span className="tabular font-brand text-3xl sm:text-4xl">{formatMoney(total)}</span>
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
                  setRejected(false);
                }}
                className={`flex flex-col items-center gap-1 rounded-2xl border-2 p-3 font-brand text-sm transition duration-200 ${
                  method === m.id ? "scale-[1.03] border-accent bg-accent/10 text-accent shadow-sm" : "border-line hover:-translate-y-0.5 hover:bg-surface-2"
                }`}
              >
                <Icon name={m.icon} className="size-6" />
                {m.label}
              </button>
            ))}
          </div>

          <div key={method} className="animate-rise">
            {method === "efectivo" && <CashPanel total={total} received={received} setReceived={setReceived} />}
            {method === "tarjeta" && <CardPanel card={card} setCard={setCard} rejected={rejected} />}
            {method === "transferencia" && <TransferPanel total={total} saleId={saleId} reference={reference} setReference={setReference} />}
          </div>

          {error && (
            <p role="alert" className="flex animate-shake items-start gap-2 rounded-xl bg-danger/10 px-3 py-2 text-sm text-danger">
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
          <Button size="lg" className="w-full" variant="accent" onClick={pay} disabled={!canPay}>
            {method === "tarjeta" ? "Pasar tarjeta" : method === "transferencia" ? "Verificar transferencia" : "Cobrar"} {formatMoney(total)}
          </Button>
          <p className="text-center text-xs text-muted">Si cierras esta ventana el pedido queda pendiente en Ventas.</p>
        </div>
      )}
    </Modal>
  );
}
