"use client";
import Link from "next/link";
import { useState } from "react";
import { fmtDate, useApi } from "@/lib/client";
import { formatMoney, invoiceNumber } from "@/lib/money";
import { Badge, Card, Empty, ErrorState, Input, PageHeader, Select, Skeleton } from "@/components/ui";
import { Icon } from "@/components/Icon";

type Inv = { id: number; number: number; customer_name: string; customer_id_number: string; total_cents: number; payment_method: string; status: string; created_at: string; void_reason: string | null };

export default function InvoicesPage() {
  const [q, setQ] = useState("");
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState("");
  const qs = new URLSearchParams({ ...(query && { q: query }), ...(status && { status }) }).toString();
  const { data, error, loading, reload } = useApi<{ invoices: Inv[] }>(`/api/invoices${qs ? `?${qs}` : ""}`);

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Facturas" subtitle="Comprobantes internos de demostración (sin conexión con el SRI)." />
      <form onSubmit={(e) => { e.preventDefault(); setQuery(q.trim()); }} className="mb-4 flex flex-wrap gap-2">
        <div className="relative min-w-60 flex-1">
          <Icon name="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Número, cliente o cédula / RUC" className="pl-9" aria-label="Buscar factura" />
        </div>
        <Select value={status} onChange={(e) => setStatus(e.target.value)} className="w-40" aria-label="Estado">
          <option value="">Todas</option>
          <option value="emitida">Emitidas</option>
          <option value="anulada">Anuladas</option>
        </Select>
      </form>
      <Card className="overflow-hidden">
        {error ? (
          <div className="p-4"><ErrorState message={error} onRetry={() => reload()} /></div>
        ) : loading && !data ? (
          <div className="space-y-2 p-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-12" />)}</div>
        ) : !data?.invoices.length ? (
          <Empty icon="receipt" title="No se encontraron facturas" />
        ) : (
          <ul className="divide-y divide-line">
            {data.invoices.map((i) => (
              <li key={i.id}>
                <Link prefetch={false} href={`/app/facturas/${i.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-surface-2/60">
                  <span className="tabular w-44 font-brand">{invoiceNumber(i.number)}</span>
                  <span className="min-w-40 flex-1">
                    <span className="block truncate">{i.customer_name}</span>
                    <span className="text-xs text-muted">{i.customer_id_number} · {fmtDate(i.created_at)}</span>
                  </span>
                  <span className="capitalize text-muted">{i.payment_method}</span>
                  <Badge tone={i.status === "emitida" ? "ok" : "danger"}>{i.status}</Badge>
                  <span className={`tabular w-24 text-right font-brand ${i.status === "anulada" ? "text-muted line-through" : ""}`}>{formatMoney(Number(i.total_cents))}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
