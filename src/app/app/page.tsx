"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useApi, fmtQty } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { Badge, Card, ErrorState, Input, PageHeader, Skeleton } from "@/components/ui";
import { Icon, type IconName } from "@/components/Icon";
import { BarList, ColumnChart } from "@/components/app/Charts";
import { useSession } from "@/components/app/session";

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

/** Número que sube desde 0 al aparecer (respeta "reducir movimiento"). */
function CountUp({ value, format }: { value: number; format: (v: number) => string }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setV(value);
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const k = Math.min(1, (t - t0) / 900);
      setV(Math.round(value * (1 - Math.pow(1 - k, 3))));
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <>{format(v)}</>;
}

const TONES = {
  rosa: "bg-rosa/12 text-rosa",
  amarillo: "bg-amarillo/25 text-[#9a6400] dark:text-amarillo",
  celeste: "bg-[#71c7e2]/20 text-[#1d7fa0] dark:text-[#8fd6ee]",
  cafe: "bg-cafe/10 text-cafe dark:bg-crema/10 dark:text-crema",
};

function Stat({ label, value, format, sub, icon, tone, delay = 0 }: { label: string; value: number; format: (v: number) => string; sub?: string; icon: IconName; tone: keyof typeof TONES; delay?: number }) {
  return (
    <Card className="group relative overflow-hidden p-5" style={{ animationDelay: `${delay}ms` }}>
      <span className={`absolute -right-6 -top-6 size-24 rounded-full opacity-60 transition-transform duration-500 group-hover:scale-125 ${TONES[tone]}`} aria-hidden />
      <span className={`relative grid size-11 place-items-center rounded-2xl ${TONES[tone]}`}>
        <Icon name={icon} className="size-5" />
      </span>
      <p className="relative mt-3 text-sm text-muted">{label}</p>
      <p className="tabular relative font-brand text-3xl text-ink">
        <CountUp value={value} format={format} />
      </p>
      {sub && <p className="relative mt-1 text-xs text-muted">{sub}</p>}
    </Card>
  );
}

/** Gráfico circular de formas de pago, con etiquetas y porcentajes al lado (no depende solo del color). */
function PaymentDonut({ data }: { data: { method: string; n: number; total: number }[] }) {
  const colors: Record<string, string> = { efectivo: "#5c300d", tarjeta: "#e81f76", transferencia: "#71c7e2" };
  const sum = data.reduce((a, m) => a + Number(m.total), 0) || 1;
  const R = 54, C = 2 * Math.PI * R;
  const segs = data.map((m, i) => ({ m, len: (Number(m.total) / sum) * C, off: data.slice(0, i).reduce((a, x) => a + (Number(x.total) / sum) * C, 0) }));
  return (
    <div className="flex flex-col items-center gap-5">
      <svg viewBox="0 0 140 140" className="size-36 shrink-0 -rotate-90" role="img" aria-label="Reparto de cobros por forma de pago">
        <circle cx="70" cy="70" r={R} fill="none" stroke="var(--surface-2)" strokeWidth="22" />
        {segs.map(({ m, len, off }) => (
          <circle key={m.method} cx="70" cy="70" r={R} fill="none" stroke={colors[m.method] ?? "#999"} strokeWidth="22" strokeDasharray={`${Math.max(0, len - (segs.length > 1 ? 2 : 0))} ${C}`} strokeDashoffset={-off} className="donut-seg">
            <title>{`${METHOD[m.method]?.label ?? m.method}: ${formatMoney(Number(m.total))}`}</title>
          </circle>
        ))}
        <text x="70" y="66" textAnchor="middle" className="fill-[var(--muted)] text-[10px]" transform="rotate(90 70 70)">Total</text>
        <text x="70" y="84" textAnchor="middle" className="fill-[var(--ink)] font-brand text-[17px]" transform="rotate(90 70 70)">{formatMoney(sum)}</text>
      </svg>
      <ul className="w-full space-y-2">
        {data.map((m) => (
          <li key={m.method} className="flex min-w-0 items-center gap-3 rounded-xl bg-surface-2/70 px-3 py-2">
            <span className="size-3 shrink-0 rounded-full" style={{ background: colors[m.method] }} />
            <span className="min-w-0 flex-1">
              <span className="flex flex-wrap items-center gap-x-1.5 break-words font-brand leading-tight">
                <Icon name={METHOD[m.method]?.icon ?? "cash"} className="size-4 shrink-0 text-muted" /> {METHOD[m.method]?.label ?? m.method}
              </span>
              <span className="tabular block text-xs text-muted">
                {Math.round((Number(m.total) / sum) * 100)} % · {m.n} {Number(m.n) === 1 ? "pago" : "pagos"}
              </span>
            </span>
            <span className="tabular shrink-0 font-brand">{formatMoney(Number(m.total))}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Sabores más vendidos como bolas de helado: el tamaño crece con las bolas vendidas. */
function FlavorScoops({ data }: { data: { name: string; color: string; qty: number }[] }) {
  const max = Math.max(1, ...data.map((f) => Number(f.qty)));
  return (
    <ul className="flex flex-wrap items-end justify-center gap-x-3 gap-y-4">
      {data.map((f, i) => {
        const size = 34 + (Number(f.qty) / max) * 34;
        return (
          <li key={f.name} className="flex animate-pop flex-col items-center gap-1 text-center" style={{ animationDelay: `${i * 70}ms` }}>
            <span className="tabular font-brand text-sm">{f.qty}</span>
            <span
              className="block rounded-full shadow-[inset_-6px_-8px_0_rgb(0_0_0/.12),inset_6px_6px_10px_rgb(255_255_255/.45)] ring-2 ring-black/5 transition-transform hover:-translate-y-1"
              style={{ width: size, height: size * 0.92, background: f.color || "#f6e7b8" }}
              title={`${f.name}: ${f.qty} bolas`}
            />
            <span className="max-w-16 text-xs leading-tight text-muted">{f.name.replace("Bola de ", "")}</span>
          </li>
        );
      })}
    </ul>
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
          {/* Resumen del día en una frase */}
          <section className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-cafe via-[#6e3b16] to-[#4a250b] p-6 text-crema shadow-soft md:p-8">
            <div className="dash-blob absolute -right-16 -top-20 -z-10 size-72 rounded-full bg-rosa/40 blur-2xl" aria-hidden />
            <div className="dash-blob absolute -bottom-24 left-1/3 -z-10 size-64 rounded-full bg-amarillo/25 blur-2xl [animation-delay:-4s]" aria-hidden />
            <svg viewBox="0 0 120 160" className="float absolute bottom-0 right-6 hidden h-40 opacity-90 md:block" aria-hidden>
              <path d="M30 70 H90 L62 156 Q60 160 58 156 Z" fill="#d48a3c" stroke="#3b1d08" strokeWidth="3" />
              <path d="M38 78 l40 56 M48 74 l34 46 M82 78 l-40 56 M72 74 l-34 46" stroke="#9c5d1f" strokeWidth="2" />
              <circle cx="60" cy="52" r="30" fill="#f5a3c7" stroke="#3b1d08" strokeWidth="3" />
              <circle cx="60" cy="26" r="22" fill="#fff3d9" stroke="#3b1d08" strokeWidth="3" />
              <circle cx="62" cy="6" r="6" fill="#c8102e" />
              <ellipse cx="50" cy="40" rx="8" ry="4" fill="#fff" opacity=".5" />
            </svg>
            <p className="font-brand text-sm uppercase tracking-[0.2em] text-amarillo">{data.date === data.today ? "Hoy" : data.date.split("-").reverse().join("/")}</p>
            <p className="mt-2 max-w-2xl font-display text-3xl font-semibold leading-tight md:text-4xl">
              Llevas <span className="tabular text-amarillo"><CountUp value={Number(data.summary.total)} format={formatMoney} /></span> en {data.summary.sales} {data.summary.sales === 1 ? "venta" : "ventas"}
            </p>
            {(() => {
              const prev = data.week.length > 1 ? Number(data.week[data.week.length - 2].total) : 0;
              const cur = Number(data.summary.total);
              const peak = [...data.byHour].sort((x, y) => Number(y.total) - Number(x.total))[0];
              const diff = prev ? Math.round(((cur - prev) / prev) * 100) : null;
              return (
                <div className="mt-4 flex flex-wrap gap-2 text-sm">
                  {diff !== null && data.date === data.today && (
                    <span className={`inline-flex items-center gap-1 rounded-full px-3 py-1 font-brand ${diff >= 0 ? "bg-ok/25 text-[#c9f2c9]" : "bg-white/15"}`}>
                      {diff >= 0 ? "▲" : "▼"} {Math.abs(diff)} % frente a ayer ({formatMoney(prev)})
                    </span>
                  )}
                  {peak && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1">
                      <Icon name="clock" className="size-4" /> Hora pico: {peak.hour}:00 ({formatMoney(Number(peak.total))})
                    </span>
                  )}
                  {data.flavor && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-3 py-1">
                      <Icon name="icecream" className="size-4" /> Sabor estrella: {data.flavor.name.replace(/^(Helado|Bola) de /, "")}
                    </span>
                  )}
                </div>
              );
            })()}
          </section>

          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <Stat label="Ticket promedio" value={data.summary.sales ? Math.round(Number(data.summary.total) / Number(data.summary.sales)) : 0} format={formatMoney} sub={`Lo que gasta cada cliente · IVA ${formatMoney(Number(data.summary.iva))}`} icon="receipt" tone="rosa" />
            <Stat label="Pagos rechazados" value={Number(data.rejected.n)} format={String} sub="Tarjetas o referencias que no pasaron" icon="ban" tone="amarillo" delay={60} />
            <Stat label="Descuentos dados" value={Number(data.summary.discounts)} format={formatMoney} sub="Por promociones" icon="percent" tone="celeste" delay={120} />
            <Stat label="Bolas servidas (7 días)" value={data.byFlavor.reduce((a, f) => a + Number(f.qty), 0)} format={String} sub={`${data.byFlavor.length} sabores distintos`} icon="icecream" tone="cafe" delay={180} />
          </div>

          {/* Lo que necesita atención, con acceso directo */}
          {(() => {
            const items = [
              data.pending.n > 0 && { icon: "clock" as IconName, text: `${data.pending.n} ${data.pending.n === 1 ? "pedido espera" : "pedidos esperan"} cobro`, href: "/app/ventas", tone: "amarillo" as const },
              data.lowStock.length > 0 && { icon: "box" as IconName, text: `${data.lowStock.length} insumos por reponer`, href: "/app/inventario", tone: "rosa" as const },
              data.rejected.n > 0 && { icon: "ban" as IconName, text: `${data.rejected.n} ${data.rejected.n === 1 ? "pago rechazado" : "pagos rechazados"} hoy`, href: "/app/ventas", tone: "cafe" as const },
              data.voided.n > 0 && { icon: "receipt" as IconName, text: `${data.voided.n} ${data.voided.n === 1 ? "factura anulada" : "facturas anuladas"} (${formatMoney(Number(data.voided.total))})`, href: "/app/facturas", tone: "celeste" as const },
            ].filter(Boolean) as { icon: IconName; text: string; href: string; tone: keyof typeof TONES }[];
            return (
              <Card className="p-5">
                <h2 className="mb-3 flex items-center gap-2 font-display text-xl font-semibold text-primary">
                  <Icon name="sparkle" className="size-5 text-rosa" /> Para revisar
                </h2>
                {items.length ? (
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {items.map((it, i) => (
                      <Link prefetch={false} key={it.text} href={it.href} className="group flex animate-rise items-center gap-3 rounded-2xl border border-line p-3 transition hover:-translate-y-0.5 hover:border-rosa/40 hover:shadow-sm" style={{ animationDelay: `${i * 60}ms` }}>
                        <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${TONES[it.tone]}`}>
                          <Icon name={it.icon} className="size-4" />
                        </span>
                        <span className="flex-1 text-sm">{it.text}</span>
                        <span className="text-muted transition group-hover:translate-x-1 group-hover:text-rosa">›</span>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <p className="flex items-center gap-2 text-sm text-ok"><Icon name="check" className="size-4" /> Todo en orden: nada pendiente.</p>
                )}
              </Card>
            );
          })()}

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5 lg:col-span-2">
              <h2 className="font-display text-xl font-semibold text-primary">¿A qué hora se vende más?</h2>
              <p className="mb-3 text-sm text-muted">Dinero cobrado en cada hora del día. Pasa el cursor por una barra para ver el detalle.</p>
              <div className="-mx-2 overflow-x-auto px-2"><div className="min-w-[520px]"><ColumnChart title="Ventas por hora" data={hours} format={(v) => `$${Math.round(v / 100)}`} /></div></div>
            </Card>
            <Card className="p-5">
              <h2 className="font-display text-xl font-semibold text-primary">¿Cómo pagan?</h2>
              <p className="mb-4 text-sm text-muted">Reparto de lo cobrado por forma de pago</p>
              {data.byMethod.length ? <PaymentDonut data={data.byMethod} /> : <p className="text-sm text-muted">Todavía no hay cobros este día.</p>}
            </Card>
          </div>

          <div className="grid gap-6 lg:grid-cols-3">
            <Card className="p-5">
              <h2 className="font-display text-xl font-semibold text-primary">Lo más pedido</h2>
              <p className="mb-4 text-sm text-muted">Unidades vendidas en el día</p>
              {data.topProducts.length ? (
                <BarList title="Productos más vendidos" data={data.topProducts.map((p) => ({ label: p.name, value: Number(p.qty), display: `${p.qty} u`, hint: `${p.name}: ${p.qty} u · ${formatMoney(Number(p.total))}` }))} />
              ) : (
                <p className="text-sm text-muted">Sin ventas registradas.</p>
              )}
            </Card>
            <Card className="p-5">
              <h2 className="font-display text-xl font-semibold text-primary">Sabores favoritos</h2>
              <p className="mb-4 text-sm text-muted">Bolas vendidas en los últimos 7 días</p>
              {data.byFlavor.length ? <FlavorScoops data={data.byFlavor.slice(0, 7)} /> : <p className="text-sm text-muted">Sin bolas vendidas esta semana.</p>}
            </Card>
            <Card className="p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-semibold text-primary">Por reponer</h2>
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
            <h2 className="font-display text-xl font-semibold text-primary">La semana</h2>
            <p className="mb-3 text-sm text-muted">Total vendido cada día de los últimos 7 días</p>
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
