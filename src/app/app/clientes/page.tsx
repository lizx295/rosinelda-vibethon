"use client";
import { useState } from "react";
import { fmtDate, useApi } from "@/lib/client";
import { formatMoney } from "@/lib/money";
import { Badge, Card, Empty, ErrorState, Input, PageHeader, Skeleton } from "@/components/ui";
import { Icon } from "@/components/Icon";

type C = { id: number; id_type: string; id_number: string; name: string; email: string | null; phone: string | null; points: number; purchases: number; spent: number; created_at: string };

export default function CustomersPage() {
  const [q, setQ] = useState("");
  const { data, error, loading, reload } = useApi<{ customers: C[] }>(`/api/customers?q=${encodeURIComponent(q)}`);
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Clientes" subtitle="Programa de puntos: cada compra suma 1 punto; con 10 puntos, un helado gratis." />
      <div className="relative mb-4 max-w-md">
        <Icon name="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Nombre o identificación" className="pl-9" aria-label="Buscar cliente" />
      </div>
      {error ? (
        <ErrorState message={error} onRetry={() => reload()} />
      ) : loading && !data ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-36" />)}</div>
      ) : !data?.customers.length ? (
        <Empty icon="users" title="Sin clientes" />
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {data.customers.map((c) => (
            <Card key={c.id} className="p-4">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent/10 font-brand text-accent">{c.name.charAt(0)}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-brand">{c.name}</p>
                  <p className="text-xs text-muted">{c.id_type === "consumidor_final" ? "Consumidor final" : `${c.id_type.toUpperCase()} ${c.id_number}`}</p>
                  {c.email && <p className="truncate text-xs text-muted">{c.email}</p>}
                </div>
                {c.id_type !== "consumidor_final" && c.points >= 10 && <Badge tone="accent"><Icon name="gift" className="size-3" /> Canje</Badge>}
              </div>
              <div className="tabular mt-3 grid grid-cols-2 gap-2 text-sm">
                <div className="rounded-xl bg-surface-2 p-2"><p className="text-xs text-muted">Compras</p><p className="font-brand">{c.purchases}</p></div>
                <div className="rounded-xl bg-surface-2 p-2"><p className="text-xs text-muted">Consumo</p><p className="font-brand">{formatMoney(Number(c.spent))}</p></div>
              </div>
              {c.id_type !== "consumidor_final" && (
                <div className="mt-3">
                  <div className="mb-1 flex justify-between text-xs text-muted"><span>Puntos</span><span>{c.points}/10</span></div>
                  <div className="flex gap-1" aria-label={`${c.points} de 10 puntos`}>
                    {Array.from({ length: 10 }).map((_, i) => <span key={i} className={`h-2 flex-1 rounded-full ${i < c.points ? "bg-accent" : "bg-line"}`} />)}
                  </div>
                </div>
              )}
              <p className="mt-2 text-xs text-muted">Cliente desde {fmtDate(c.created_at, false)}</p>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
