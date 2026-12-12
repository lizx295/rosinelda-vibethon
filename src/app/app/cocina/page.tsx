"use client";
import { useEffect, useState } from "react";
import { api, fmtDate, useApi } from "@/lib/client";
import { Button, ErrorState, PageHeader, Skeleton, useToast } from "@/components/ui";
import { Icon, type IconName } from "@/components/Icon";

type Item = { product_name: string; quantity: number; group_label: string | null };
type Order = { id: number; kitchen_status: string; paid_at: string; customer: string; invoice_number: number; items: Item[] };

const COLS: { id: string; title: string; hint: string; next: string | null; action: string | null; icon: IconName; head: string; empty: string }[] = [
  { id: "en_preparacion", title: "En preparación", hint: "Sirviendo bolas y armando copas", next: "listo", action: "Marcar listo", icon: "icecream", head: "from-rosa to-[#f0559b]", empty: "No hay pedidos en preparación" },
  { id: "listo", title: "Listo para entregar", hint: "Llama al cliente por su número", next: "entregado", action: "Entregado", icon: "gift", head: "from-amarillo to-[#f7d474] !text-cafe", empty: "Nada esperando en el mostrador" },
  { id: "entregado", title: "Entregado", hint: "Últimas 2 horas", next: null, action: null, icon: "check", head: "from-cafe to-[#7a4520]", empty: "Aún no se entrega nada" },
];

function minutesSince(utc: string, now: number) {
  return Math.max(0, Math.floor((now - new Date(utc.replace(" ", "T") + "Z").getTime()) / 60000));
}

function fmtMins(m: number) {
  if (m < 60) return `${m} min`;
  if (m < 24 * 60) return `${Math.floor(m / 60)} h ${m % 60 ? `${m % 60} min` : ""}`.trim();
  return `más de ${Math.floor(m / 1440)} día${m >= 2880 ? "s" : ""}`;
}

/** Agrupa las líneas de un helado armado (mismo group_label) bajo un solo título. */
function groupItems(items: Item[]) {
  const out: { label: string | null; items: Item[] }[] = [];
  for (const it of items) {
    const last = out.at(-1);
    if (it.group_label && last?.label === it.group_label) last.items.push(it);
    else out.push({ label: it.group_label, items: [it] });
  }
  return out;
}

function Timer({ mins, active }: { mins: number; active: boolean }) {
  const tone = mins >= 10 ? "bg-danger" : mins >= 5 ? "bg-amarillo" : "bg-ok";
  const text = mins >= 10 ? "text-danger" : mins >= 5 ? "text-[#a26b00] dark:text-amarillo" : "text-ok";
  return (
    <div className="mt-3">
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className={`flex items-center gap-1 font-brand ${active ? text : "text-muted"}`}>
          <Icon name="clock" className={`size-3.5 ${active && mins >= 10 ? "animate-pulse" : ""}`} /> {fmtMins(mins)}
        </span>
        {active && mins >= 10 && <span className="animate-pulse rounded-full bg-danger/10 px-2 py-0.5 font-brand text-danger">Demorado</span>}
      </div>
      {active && (
        <div className="h-1.5 overflow-hidden rounded-full bg-black/5 dark:bg-white/10">
          <div className={`h-full rounded-full transition-all duration-700 ${tone}`} style={{ width: `${Math.min(100, (mins / 12) * 100)}%` }} />
        </div>
      )}
    </div>
  );
}

function Ticket({ o, col, now, busy, onAdvance, index }: { o: Order; col: (typeof COLS)[number]; now: number; busy: boolean; onAdvance: () => void; index: number }) {
  const mins = minutesSince(o.paid_at, now);
  const done = col.id === "entregado";
  return (
    <article
      className={`ticket relative animate-rise pt-3 ${done ? "opacity-75" : ""}`}
      style={{ animationDelay: `${index * 60}ms`, "--tilt": `${((o.id % 5) - 2) * 0.6}deg` } as React.CSSProperties}
    >
      {/* pinza que sujeta la comanda al riel */}
      <span className="absolute left-1/2 top-0 z-10 h-5 w-10 -translate-x-1/2 rounded-b-md bg-gradient-to-b from-[#c9c9c9] to-[#9a9a9a] shadow" aria-hidden />
      <div className="ticket-paper relative rounded-t-md bg-[#fffaf1] px-4 pb-6 pt-4 text-[#3b2414] shadow-[0_6px_18px_rgb(60_30_10/.14)] dark:bg-[#f5ead8]">
        <div className="flex items-start justify-between gap-2 border-b border-dashed border-[#d9c6ab] pb-2">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#8a6d52]">Comanda</p>
            <p className="font-display text-2xl font-semibold leading-none">#{o.id}</p>
          </div>
          <div className="text-right">
            <p className="max-w-32 truncate text-sm font-semibold">{o.customer}</p>
            <p className="font-mono text-[10px] text-[#8a6d52]">{done ? fmtDate(o.paid_at) : `Fact. ${String(o.invoice_number ?? "").padStart(6, "0")}`}</p>
          </div>
        </div>
        <ul className="mt-2 space-y-1.5 text-sm">
          {groupItems(o.items).map((g, k) =>
            g.label ? (
              <li key={k} className="rounded-lg bg-rosa/[0.07] p-2">
                <p className="mb-0.5 flex items-center gap-1 font-brand text-xs uppercase tracking-wide text-rosa">
                  <Icon name="icecream" className="size-3.5" /> {g.label}
                </p>
                <ul className="space-y-0.5 pl-1">
                  {g.items.map((i, j) => (
                    <li key={j}>
                      <span className="tabular font-brand">{i.quantity}×</span> {i.product_name}
                    </li>
                  ))}
                </ul>
              </li>
            ) : (
              g.items.map((i, j) => (
                <li key={`${k}-${j}`} className="flex gap-2">
                  <span className="tabular grid size-6 shrink-0 place-items-center rounded-md bg-cafe/10 font-brand text-xs">{i.quantity}</span>
                  <span className="pt-0.5">{i.product_name}</span>
                </li>
              ))
            ),
          )}
        </ul>
        <Timer mins={mins} active={col.id === "en_preparacion"} />
        {col.next && (
          <Button size="sm" className="mt-3 w-full" variant={col.id === "listo" ? "accent" : "primary"} icon={col.id === "listo" ? "gift" : "check"} loading={busy} onClick={onAdvance}>
            {col.action}
          </Button>
        )}
      </div>
    </article>
  );
}

export default function KitchenPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<{ orders: Order[] }>("/api/kitchen", { refreshMs: 8000 });
  const [busy, setBusy] = useState<number | null>(null);
  const [tab, setTab] = useState(COLS[0].id);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  async function advance(o: Order, status: string) {
    setBusy(o.id);
    try {
      await api(`/api/sales/${o.id}/kitchen`, { method: "PATCH", json: { status } });
      toast(status === "listo" ? `Pedido #${o.id} listo para entregar` : `Pedido #${o.id} entregado`, "ok");
      reload(true);
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(null);
    }
  }

  const orders = data?.orders ?? [];
  const prep = orders.filter((o) => o.kitchen_status === "en_preparacion");
  const late = prep.filter((o) => minutesSince(o.paid_at, now) >= 10).length;
  const avg = prep.length ? Math.round(prep.reduce((a, o) => a + minutesSince(o.paid_at, now), 0) / prep.length) : 0;

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Cocina" subtitle="Comandas de los pedidos pagados. Se actualiza sola cada pocos segundos." />
      <div className="mb-5 grid grid-cols-3 gap-2 sm:gap-3">
        {[
          { l: "En preparación", v: prep.length, i: "icecream" as IconName, c: "text-rosa bg-rosa/10" },
          { l: "Tiempo promedio", v: fmtMins(avg), i: "clock" as IconName, c: "text-cafe bg-cafe/10 dark:text-crema" },
          { l: "Demorados", v: late, i: "alert" as IconName, c: late ? "text-danger bg-danger/10" : "text-ok bg-ok/10" },
        ].map((s) => (
          <div key={s.l} className="flex animate-rise items-center gap-3 rounded-2xl border border-line bg-surface p-3 shadow-soft">
            <span className={`hidden size-10 shrink-0 place-items-center rounded-xl sm:grid ${s.c}`}>
              <Icon name={s.i} className="size-5" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs text-muted">{s.l}</p>
              <p className="tabular whitespace-nowrap font-brand text-base sm:text-xl">{s.v}</p>
            </div>
          </div>
        ))}
      </div>

      {/* En celular: una columna a la vez, con pestañas */}
      <div className="mb-4 flex gap-2 overflow-x-auto md:hidden" role="tablist">
        {COLS.map((c) => {
          const n = orders.filter((o) => o.kitchen_status === c.id).length;
          return (
            <button key={c.id} role="tab" aria-selected={tab === c.id} onClick={() => setTab(c.id)} className={`flex h-10 shrink-0 items-center gap-2 rounded-full px-4 font-brand text-sm transition ${tab === c.id ? "bg-primary text-primary-ink shadow" : "bg-surface text-muted"}`}>
              <Icon name={c.icon} className="size-4" /> {c.title}
              <span className="tabular grid min-w-5 place-items-center rounded-full bg-black/10 px-1 text-xs">{n}</span>
            </button>
          );
        })}
      </div>

      {error && !data ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : loading && !data ? (
        <div className="grid gap-4 md:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-96" />)}</div>
      ) : (
        <div className="grid gap-5 md:grid-cols-3">
          {COLS.map((c) => {
            const list = orders.filter((o) => o.kitchen_status === c.id);
            return (
              <section key={c.id} className={`${tab === c.id ? "block" : "hidden"} md:block`}>
                <header className={`relative z-10 flex items-center gap-3 rounded-2xl bg-gradient-to-r px-4 py-3 text-white shadow-soft ${c.head}`}>
                  <span className={`grid size-9 place-items-center rounded-xl bg-white/20 ${c.id === "listo" && list.length ? "animate-wiggle" : ""}`}>
                    <Icon name={c.icon} className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h2 className="font-brand leading-tight">{c.title}</h2>
                    <p className="truncate text-xs opacity-85">{c.hint}</p>
                  </div>
                  <span key={list.length} className="tabular grid size-8 animate-pop place-items-center rounded-full bg-white/25 font-brand">{list.length}</span>
                </header>
                {/* riel metálico de donde cuelgan las comandas */}
                <div className="mx-3 -mt-1 h-2.5 rounded-b-md bg-gradient-to-b from-[#bdbdbd] to-[#8e8e8e] shadow-inner" aria-hidden />
                <div className="min-h-40 space-y-4 rounded-b-3xl bg-surface-2/50 px-3 pb-4 pt-1">
                  {list.length === 0 && (
                    <div className="grid place-items-center gap-2 py-10 text-center text-sm text-muted">
                      <Icon name={c.icon} className="size-8 opacity-40" />
                      {c.empty}
                    </div>
                  )}
                  {list.map((o, i) => (
                    <Ticket key={o.id} o={o} col={c} now={now} index={i} busy={busy === o.id} onAdvance={() => advance(o, c.next!)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
