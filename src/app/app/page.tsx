"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApi, fmtQty } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { Badge, Card, ErrorState, Input, PageHeader, Skeleton } from "@/components/ui";
import { Icon, type IconName } from "@/components/Icon";
import { BarList, ColumnChart } from "@/components/app/Charts";
import { useSession } from "@/components/app/session";
import { Photo } from "@/components/Photo";

type Dash = {
  date: string;
  today: string;
  summary: { sales: number; total: number; subtotal: number; iva: number; discounts: number };
  voided: { n: number; total: number };
  byMethod: { method: string; n: number; total: number }[];
  rejected: { n: number };
  topProducts: { product_id: number; name: string; kind: string; qty: number; total: number }[];
  byHour: { hour: number; n: number; total: number }[];
  byFlavor: { name: string; color: string; qty: number }[];
  week: { day: string; n: number; total: number }[];
  lowStock: { id: number; name: string; unit: string; stock: number; min_stock: number; daily_use: number }[];
  pending: { n: number };
  flavor: { name: string; image_url: string; sold: number } | null;
};

const METHOD: Record<string, { label: string; icon: IconName }> = {
  efectivo: { label: "Efectivo", icon: "cash" },
  tarjeta: { label: "Tarjeta", icon: "card" },
  transferencia: { label: "Transferencia", icon: "transfer" },
};

function Stat({ label, value, sub, icon, tone = "primary" }: { label: string; value: string; sub?: string; icon: IconName; tone?: "primary" | "accent" }) {
  return (
    <Card className="animate-rise p-5">
      <div className="flex items-start justify-between">
        <p className="text-sm text-muted">{label}</p>
        <span className={`grid size-9 place-items-center rounded-xl ${tone === "accent" ? "bg-accent/10 text-accent" : "bg-surface-2 text-primary"}`}>
          <Icon name={icon} className="size-5" />
        </span>
      </div>
      <p className="tabular mt-2 font-brand text-3xl text-ink">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </Card>
  );
}

export default function DashboardPage() {
  const user = useSession();
  const [date, setDate] = useState("");
  const { data, error, loading, reload } = useApi<Dash>(`/api/dashboard${date ? `?date=${date}` : ""}`, { refreshMs: 30000 });
  const [denied, setDenied] = useState(false);
  useEffect(() => setDenied(new URLSearchParams(window.location.search).has("denied")), []);

  const dataHours = data?.byHour.map((x) => Number(x.hour)) ?? [];
  const h0 = Math.min(9, ...dataHours);
  const h1 = Math.max(21, ...dataHours);
  const hours = Array.from({ length: h1 - h0 + 1 }, (_, i) => i + h0).map((h) => {
    const r = data?.byHour.find((x) => Number(x.hour) === h);
    const total = Number(r?.total ?? 0);
    return { label: `${h}h`, value: total, display: formatMoney(total), hint: `${h}:00 – ${h}:59 · ${r?.n ?? 0} ventas` };
  });

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title={`Hola${user ? `, ${user.name.split(" ")[0]}` : ""}`}
        subtitle={data ? (data.date === data.today ? "Así va el día en Rosinelda." : `Resumen del ${data.date}`) : "Cargando resumen…"}
        actions={
          <div className="flex items-center gap-2">
            <label className="sr-only" htmlFor="dash-date">Fecha</label>
            <Input id="dash-date" type="date" value={date || data?.today || ""} max={data?.today} onChange={(e) => setDate(e.target.value)} className="h-10 w-44 py-0" />
            <Link prefetch={false} href="/app/pos" className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-xl bg-accent px-4 font-brand text-white shadow-soft hover:brightness-110">
              <Icon name="plus" className="size-4" /> Nueva venta
            </Link>
          </div>
        }
      />
      {denied && (
        <p className="mb-4 flex items-center gap-2 rounded-xl bg-warn/15 px-4 py-3 text-warn" role="alert">
          <Icon name="lock" className="size-4" /> Esa sección es solo para administración.
        </p>
      )}

      {error && !data ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : loading && !data ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
          <Skeleton className="h-72 sm:col-span-2 lg:col-span-3" />
          <Skeleton className="h-72" />
        </div>
      ) : data ? (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Stat label="Ventas del día" value={formatMoney(Number(data.summary.total))} sub={`${data.summary.sales} ventas · IVA ${formatMoney(Number(data.summary.iva))}`} icon="chart" tone="accent" />
            <Stat
              label="Ticket promedio"
              value={formatMoney(data.summary.sales ? Math.round(Number(data.summary.total) / Number(data.summary.sales)) : 0)}
              sub={`Descuentos: ${formatMoney(Number(data.summary.discounts))}`}
              icon="receipt"
            />
            <Stat label="Pagos rechazados" value={String(data.rejected.n)} sub={`Facturas anuladas: ${data.voided.n} (${formatMoney(Number(data.voided.total))})`} icon="ban" />
            <Stat label="Insumos con stock bajo" value={String(data.lowStock.length)} sub={`Pedidos pendientes de cobro: ${data.pending.n}`} icon="alert" />
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <h2 className="font-display text-xl font-semibold text-primary">Ventas por hora</h2>
              <p className="mb-3 text-sm text-muted">Total cobrado en cada hora del día (USD)</p>
              <ColumnChart title="Ventas por hora" data={hours} format={(v) => `$${Math.round(v / 100)}`} />
            </Card>
            <Card className="p-5">
              <h2 className="font-display text-xl font-semibold text-primary">Total por forma de pago</h2>
              <p className="mb-4 text-sm text-muted">Solo pagos aprobados de ventas vigentes</p>
              {data.byMethod.length ? (
                <ul className="space-y-3">
                  {data.byMethod.map((m) => (
                    <li key={m.method} className="flex items-center gap-3 rounded-xl bg-surface-2 p-3">
                      <span className="grid size-10 place-items-center rounded-xl bg-surface text-primary">
                        <Icon name={METHOD[m.method]?.icon ?? "cash"} />
                      </span>
                      <span className="flex-1">
                        <span className="block font-brand">{METHOD[m.method]?.label ?? m.method}</span>
                        <span className="text-xs text-muted">{m.n} pagos</span>
                      </span>
                      <span className="tabular font-brand text-lg">{formatMoney(Number(m.total))}</span>
                    </li>
                  ))}
                  <li className="flex justify-between border-t border-line pt-3 font-brand">
                    <span>Total</span>
                    <span className="tabular">{formatMoney(data.byMethod.reduce((a, m) => a + Number(m.total), 0))}</span>
                  </li>
                </ul>
              ) : (
                <p className="text-sm text-muted">Todavía no hay cobros este día.</p>
              )}
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5">
              <h2 className="font-display text-xl font-semibold text-primary">Más vendidos</h2>
              <p className="mb-4 text-sm text-muted">Unidades vendidas en el día</p>
              {data.topProducts.length ? (
                <BarList title="Productos más vendidos" data={data.topProducts.map((p) => ({ label: p.name, value: Number(p.qty), display: `${p.qty} u`, hint: `${p.name}: ${p.qty} u · ${formatMoney(Number(p.total))}` }))} />
              ) : (
                <p className="text-sm text-muted">Sin ventas registradas.</p>
              )}
            </Card>
            <Card className="p-5">
              <h2 className="font-display text-xl font-semibold text-primary">Sabores de la semana</h2>
              <p className="mb-4 text-sm text-muted">Bolas vendidas en los últimos 7 días</p>
              {data.flavor && (
                <div className="mb-4 flex items-center gap-3 rounded-xl bg-accent/10 p-3">
                  <Photo src={data.flavor.image_url} size={48} className="size-12 rounded-lg object-cover" />
                  <div>
                    <Badge tone="accent"><Icon name="star" className="size-3" /> Helado del día</Badge>
                    <p className="mt-1 font-brand">{data.flavor.name}</p>
                  </div>
                </div>
              )}
              <BarList title="Sabores más vendidos" data={data.byFlavor.slice(0, 6).map((f) => ({ label: f.name.replace("Bola de ", ""), value: Number(f.qty), display: `${f.qty}` }))} />
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-primary">Stock bajo</h2>
                <Link prefetch={false} href="/app/inventario" className="text-sm text-accent hover:underline">Inventario</Link>
              </div>
              <p className="mb-4 text-sm text-muted">Insumos en o bajo su mínimo, con sugerencia de reposición</p>
              {data.lowStock.length ? (
                <ul className="divide-y divide-line">
                  {data.lowStock.map((s) => {
                    const suggest = Math.max(Number(s.min_stock) * 2 - Number(s.stock), Math.ceil(Number(s.daily_use) * 7));
                    return (
                      <li key={s.id} className="flex items-center gap-3 py-2.5">
                        <Icon name="alert" className="size-4 shrink-0 text-warn" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{s.name}</span>
                          <span className="text-xs text-muted">Quedan {fmtQty(Number(s.stock), s.unit)} · mínimo {fmtQty(Number(s.min_stock), s.unit)}</span>
                        </span>
                        <Badge tone="warn">Pedir {fmtQty(suggest, s.unit)}</Badge>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <p className="flex items-center gap-2 text-sm text-ok"><Icon name="check" className="size-4" /> Todo el inventario está sobre el mínimo.</p>
              )}
            </Card>
          </div>

          <Card className="p-5">
            <h2 className="font-display text-xl font-semibold text-primary">Últimos 7 días</h2>
            <p className="mb-3 text-sm text-muted">Total vendido por día (USD)</p>
            <ColumnChart
              title="Ventas de los últimos 7 días"
              height={200}
              data={data.week.map((d) => ({ label: d.day.slice(5).split("-").reverse().join("/"), value: Number(d.total), display: formatMoney(Number(d.total)), hint: `${d.day} · ${d.n} ventas` }))}
              format={(v) => `$${Math.round(v / 100)}`}
            />
          </Card>
        </div>
      ) : null}
    </div>
  );
}
