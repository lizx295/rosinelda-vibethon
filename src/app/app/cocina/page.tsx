"use client";
import { useState } from "react";
import { api, fmtDate, useApi } from "@/lib/client";
import { Button, Empty, ErrorState, PageHeader, Skeleton, useToast } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Order = { id: number; kitchen_status: string; paid_at: string; customer: string; invoice_number: number; items: { product_name: string; quantity: number; group_label: string | null }[] };

const COLS = [
  { id: "en_preparacion", title: "En preparación", next: "listo", action: "Marcar listo", tone: "border-amarillo bg-amarillo/10" },
  { id: "listo", title: "Listo para entregar", next: "entregado", action: "Entregado", tone: "border-ok bg-ok/10" },
  { id: "entregado", title: "Entregado (últimas 2 h)", next: null, action: null, tone: "border-line bg-surface-2/40" },
];

function minutesSince(utc: string) {
  return Math.max(0, Math.floor((Date.now() - new Date(utc.replace(" ", "T") + "Z").getTime()) / 60000));
}

export default function KitchenPage() {
  const toast = useToast();
  const { data, error, loading, reload } = useApi<{ orders: Order[] }>("/api/kitchen", { refreshMs: 8000 });
  const [busy, setBusy] = useState<number | null>(null);

  async function advance(o: Order, status: string) {
    setBusy(o.id);
    try {
      await api(`/api/sales/${o.id}/kitchen`, { method: "PATCH", json: { status } });
      reload(true);
    } catch (e) {
      toast((e as Error).message, "danger");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader title="Cocina" subtitle="Pedidos pagados y su estado. Se actualiza solo cada pocos segundos." />
      {error && !data ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : loading && !data ? (
        <div className="grid gap-4 md:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-96" />)}</div>
      ) : (
        <div className="grid gap-4 md:grid-cols-3">
          {COLS.map((c) => {
            const orders = data?.orders.filter((o) => o.kitchen_status === c.id) ?? [];
            return (
              <section key={c.id} className={`rounded-3xl border-2 p-3 ${c.tone}`}>
                <h2 className="mb-3 flex items-center justify-between px-1 font-brand">
                  {c.title} <span className="grid size-7 place-items-center rounded-full bg-surface text-sm">{orders.length}</span>
                </h2>
                <div className="space-y-3">
                  {orders.length === 0 && <Empty icon="chef" title="Sin pedidos" />}
                  {orders.map((o) => {
                    const mins = minutesSince(o.paid_at);
                    return (
                      <article key={o.id} className="animate-rise rounded-2xl bg-surface p-4 shadow-soft">
                        <div className="mb-2 flex items-center justify-between">
                          <span className="font-brand text-lg">#{o.id}</span>
                          <span className={`flex items-center gap-1 text-sm ${c.id === "en_preparacion" && mins > 10 ? "text-danger" : "text-muted"}`}>
                            <Icon name="clock" className="size-4" /> {c.id === "entregado" ? fmtDate(o.paid_at) : `${mins} min`}
                          </span>
                        </div>
                        <p className="mb-2 text-sm text-muted">{o.customer}</p>
                        <ul className="space-y-0.5 text-sm">
                          {o.items.map((i, k) => (
                            <li key={k}><span className="tabular font-brand">{i.quantity}×</span> {i.product_name}{i.group_label && <span className="text-xs text-accent"> · {i.group_label}</span>}</li>
                          ))}
                        </ul>
                        {c.next && (
                          <Button size="sm" className="mt-3 w-full" variant={c.id === "listo" ? "accent" : "primary"} icon="check" loading={busy === o.id} onClick={() => advance(o, c.next!)}>
                            {c.action}
                          </Button>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
