"use client";
import { useEffect, useMemo, useState } from "react";
import { api, centsFromInput, useApi } from "@/lib/client";
import { computeTotals, bpToPercent, formatMoney } from "@/lib/money";
import type { Product } from "@/lib/queries";
import { Button, ErrorState, Input, Modal, Select, Skeleton, useToast } from "@/components/ui";
import { Icon } from "@/components/Icon";
import { PaymentDialog } from "@/components/app/PaymentDialog";
import { Photo } from "@/components/Photo";

type Line = { key: string; productId: number; quantity: number; group?: string };
type Customer = { id: number; id_type: string; id_number: string; name: string; email: string | null; address: string | null; phone: string | null; points: number };

const REWARD_KINDS = ["sabor", "copa", "paleta"];

export default function PosPage() {
  const toast = useToast();
  const products = useApi<{ products: Product[] }>("/api/products", { refreshMs: 20000 });
  const settings = useApi<{ settings: Record<string, string> }>("/api/settings");
  const rateBp = Number(settings.data?.settings.iva_rate_bp ?? 1500);

  const [cat, setCat] = useState("todos");
  const [q, setQ] = useState("");
  const [lines, setLines] = useState<Line[]>([]);
  const [builderOpen, setBuilderOpen] = useState(false);
  const [builderCount, setBuilderCount] = useState(0);
  const [discType, setDiscType] = useState<"percent" | "amount">("percent");
  const [discValue, setDiscValue] = useState("");
  const [discNote, setDiscNote] = useState("");
  const [custMode, setCustMode] = useState<"cf" | "id">("cf");
  const [cust, setCust] = useState({ idType: "cedula", idNumber: "", name: "", email: "", address: "", phone: "" });
  const [found, setFound] = useState<Customer | null>(null);
  const [redeem, setRedeem] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<{ msg: string; shortages?: { supply: string; needed: number; stock: number; unit: string }[] } | null>(null);
  const [pay, setPay] = useState<{ saleId: number; total: number } | null>(null);
  const [cartOpen, setCartOpen] = useState(false);

  // Refresca el catálogo al volver a la pestaña: un cambio de precio aparece de inmediato
  useEffect(() => {
    const f = () => products.reload(true);
    window.addEventListener("focus", f);
    return () => window.removeEventListener("focus", f);
  }, [products]);

  const list = useMemo(() => products.data?.products.filter((p) => p.active) ?? [], [products.data]);
  const byId = useMemo(() => new Map(list.map((p) => [p.id, p])), [list]);
  const cats = useMemo(() => {
    const m = new Map<string, string>();
    list.forEach((p) => m.set(p.category_slug, p.category));
    return [...m.entries()];
  }, [list]);
  const visible = list.filter(
    (p) => (cat === "todos" || p.category_slug === cat) && (!q || p.name.toLowerCase().includes(q.toLowerCase())),
  );

  // Las líneas cuyo producto fue desactivado se quitan
  const validLines = lines.filter((l) => byId.has(l.productId));
  const inCart = (id: number) => validLines.filter((l) => l.productId === id).reduce((a, l) => a + l.quantity, 0);

  const discountCents =
    discValue.trim() === "" ? 0 : discType === "percent" ? Number(discValue.replace(",", ".")) || 0 : (centsFromInput(discValue) ?? 0);
  const eligibleReward = validLines.map((l) => byId.get(l.productId)!).filter((p) => REWARD_KINDS.includes(p.kind));
  const canRedeem = !!found && found.points >= 10 && eligibleReward.length > 0;
  const reward = redeem && canRedeem ? Math.min(...eligibleReward.map((p) => p.price_cents)) : 0;
  const totals = computeTotals(
    validLines.map((l) => {
      const p = byId.get(l.productId)!;
      return { productId: l.productId, quantity: l.quantity, unitPrice: p.price_cents, discountPercent: p.promo_percent };
    }),
    rateBp,
    discountCents > 0 ? { type: discType, value: discType === "percent" ? Math.min(100, discountCents) : discountCents } : null,
    reward,
  );

  function add(p: Product, qty = 1, group?: string) {
    if (p.available !== null && inCart(p.id) + qty > p.available) {
      toast(`No hay insumos suficientes para más «${p.name}».`, "danger");
      return;
    }
    setLines((ls) => {
      if (!group) {
        const i = ls.findIndex((l) => l.productId === p.id && !l.group);
        if (i >= 0) return ls.map((l, j) => (j === i ? { ...l, quantity: Math.min(99, l.quantity + qty) } : l));
      }
      return [...ls, { key: `${p.id}-${Date.now()}-${Math.random()}`, productId: p.id, quantity: qty, group }];
    });
  }
  function setQty(key: string, qty: number) {
    setLines((ls) =>
      qty <= 0
        ? ls.filter((l) => l.key !== key)
        : ls.map((l) => {
            if (l.key !== key) return l;
            const p = byId.get(l.productId)!;
            if (p.available !== null && inCart(p.id) - l.quantity + qty > p.available) {
              toast(`Stock insuficiente para «${p.name}».`, "danger");
              return l;
            }
            return { ...l, quantity: Math.min(99, qty) };
          }),
    );
  }
  function removeGroup(g: string) {
    setLines((ls) => ls.filter((l) => l.group !== g));
  }
  function reset() {
    setLines([]);
    setDiscValue("");
    setDiscNote("");
    setCustMode("cf");
    setCust({ idType: "cedula", idNumber: "", name: "", email: "", address: "", phone: "" });
    setFound(null);
    setRedeem(false);
    setCreateError(null);
    setBuilderCount(0);
  }

  async function lookup() {
    const id = cust.idNumber.trim();
    if (id.length < 5) return;
    try {
      const r = await api<{ customers: Customer[] }>(`/api/customers?q=${encodeURIComponent(id)}`);
      const c = r.customers.find((x) => x.id_number === id) ?? null;
      setFound(c);
      if (c) setCust((s) => ({ ...s, idType: c.id_type, name: c.name, email: c.email ?? "", address: c.address ?? "", phone: c.phone ?? "" }));
    } catch {
      /* la búsqueda es opcional */
    }
  }

  async function checkout() {
    setCreating(true);
    setCreateError(null);
    try {
      const r = await api<{ saleId: number; total: number }>("/api/sales", {
        method: "POST",
        json: {
          items: validLines.map((l) => ({ productId: l.productId, quantity: l.quantity, groupLabel: l.group ?? null })),
          customer: custMode === "cf" ? null : cust,
          discount: discountCents > 0 ? { type: discType, value: discType === "percent" ? discountCents : discountCents } : null,
          discountNote: discNote || null,
          redeemPoints: redeem && canRedeem,
        },
      });
      setPay({ saleId: r.saleId, total: r.total });
      setCartOpen(false);
    } catch (e) {
      const err = e as Error & { details?: { shortages?: { supply: string; needed: number; stock: number; unit: string }[] } };
      setCreateError({ msg: err.message, shortages: err.details?.shortages });
    } finally {
      setCreating(false);
    }
  }

  const groups = [...new Set(validLines.filter((l) => l.group).map((l) => l.group!))];

  const cart = (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between border-b border-line px-5 py-4">
        <h2 className="font-display text-xl font-semibold text-primary">Pedido</h2>
        {validLines.length > 0 && (
          <button onClick={reset} className="text-sm text-muted hover:text-danger">
            Vaciar
          </button>
        )}
      </div>
      <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
        {validLines.length === 0 ? (
          <div className="flex flex-col items-center gap-2 py-10 text-center text-muted">
            <Icon name="icecream" className="size-12 opacity-50" />
            <p>Toca un producto para agregarlo o arma un helado.</p>
          </div>
        ) : (
          <>
            {groups.map((g) => {
              const gl = validLines.filter((l) => l.group === g);
              const sum = gl.reduce((a, l) => a + byId.get(l.productId)!.price_cents * l.quantity, 0);
              return (
                <div key={g} className="animate-rise rounded-2xl border border-accent/30 bg-accent/5 p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="flex items-center gap-1.5 font-brand text-accent">
                      <Icon name="icecream" className="size-4" /> {g}
                    </span>
                    <button onClick={() => removeGroup(g)} className="text-muted hover:text-danger" aria-label={`Quitar ${g}`}>
                      <Icon name="trash" className="size-4" />
                    </button>
                  </div>
                  <ul className="text-sm text-muted">
                    {gl.map((l) => (
                      <li key={l.key} className="flex justify-between">
                        <span>{byId.get(l.productId)!.name}</span>
                        <span className="tabular">{formatMoney(byId.get(l.productId)!.price_cents)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="tabular mt-1 text-right font-brand">{formatMoney(sum)}</p>
                </div>
              );
            })}
            <ul className="divide-y divide-line">
              {validLines
                .filter((l) => !l.group)
                .map((l) => {
                  const p = byId.get(l.productId)!;
                  return (
                    <li key={l.key} className="flex animate-rise items-center gap-3 py-2.5">
                      <Photo src={p.image_url} size={44} className="size-11 shrink-0 rounded-lg object-cover" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-brand text-sm">{p.name}</p>
                        <p className="tabular text-xs text-muted">
                          {formatMoney(p.price_cents)}
                          {p.promo_percent > 0 && <span className="ml-1 text-accent">−{p.promo_percent} %</span>}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button onClick={() => setQty(l.key, l.quantity - 1)} className="grid size-8 place-items-center rounded-lg border border-line hover:bg-surface-2" aria-label="Quitar uno">
                          <Icon name={l.quantity === 1 ? "trash" : "minus"} className="size-4" />
                        </button>
                        <span className="tabular w-7 text-center font-brand">{l.quantity}</span>
                        <button onClick={() => setQty(l.key, l.quantity + 1)} className="grid size-8 place-items-center rounded-lg border border-line hover:bg-surface-2" aria-label="Agregar uno">
                          <Icon name="plus" className="size-4" />
                        </button>
                      </div>
                    </li>
                  );
                })}
            </ul>

            <details className="rounded-2xl border border-line p-3">
              <summary className="cursor-pointer font-brand text-sm">
                Cliente: {custMode === "cf" ? "Consumidor final" : cust.name || "Identificado"}
              </summary>
              <div className="mt-3 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {(["cf", "id"] as const).map((m) => (
                    <button key={m} onClick={() => setCustMode(m)} className={`rounded-xl border-2 p-2 text-sm font-brand ${custMode === m ? "border-accent text-accent" : "border-line"}`}>
                      {m === "cf" ? "Consumidor final" : "Con datos"}
                    </button>
                  ))}
                </div>
                {custMode === "id" && (
                  <>
                    <div className="grid grid-cols-[7rem_1fr] gap-2">
                      <Select value={cust.idType} onChange={(e) => setCust({ ...cust, idType: e.target.value })} aria-label="Tipo de identificación">
                        <option value="cedula">Cédula</option>
                        <option value="ruc">RUC</option>
                        <option value="pasaporte">Pasaporte</option>
                      </Select>
                      <Input placeholder="Número" value={cust.idNumber} onChange={(e) => { setCust({ ...cust, idNumber: e.target.value.trim() }); setFound(null); setRedeem(false); }} onBlur={lookup} inputMode="numeric" aria-label="Número de identificación" />
                    </div>
                    <Input placeholder="Nombre o razón social" value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} aria-label="Nombre" />
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Correo (opcional)" value={cust.email} onChange={(e) => setCust({ ...cust, email: e.target.value })} aria-label="Correo" />
                      <Input placeholder="Dirección (opcional)" value={cust.address} onChange={(e) => setCust({ ...cust, address: e.target.value })} aria-label="Dirección" />
                    </div>
                    {found && (
                      <div className="rounded-xl bg-surface-2 p-3 text-sm">
                        <p className="flex items-center gap-1.5 font-brand"><Icon name="gift" className="size-4 text-accent" /> {found.points} de 10 puntos</p>
                        <div className="mt-1.5 h-2 rounded-full bg-line"><div className="h-full rounded-full bg-accent" style={{ width: `${Math.min(100, found.points * 10)}%` }} /></div>
                        {found.points >= 10 && (
                          <label className="mt-2 flex items-center gap-2">
                            <input type="checkbox" checked={redeem} onChange={(e) => setRedeem(e.target.checked)} disabled={!canRedeem} className="size-4 accent-[var(--accent)]" />
                            Canjear un helado gratis {canRedeem ? "" : "(agrega una copa, sabor o paleta)"}
                          </label>
                        )}
                      </div>
                    )}
                  </>
                )}
              </div>
            </details>

            <details className="rounded-2xl border border-line p-3">
              <summary className="cursor-pointer font-brand text-sm">Descuento {totals.orderDiscount > 0 ? `(${formatMoney(totals.orderDiscount)})` : ""}</summary>
              <div className="mt-3 space-y-2">
                <div className="grid grid-cols-[6.5rem_1fr] gap-2">
                  <Select value={discType} onChange={(e) => setDiscType(e.target.value as "percent" | "amount")} aria-label="Tipo de descuento">
                    <option value="percent">%</option>
                    <option value="amount">USD</option>
                  </Select>
                  <Input inputMode="decimal" placeholder={discType === "percent" ? "10" : "1.00"} value={discValue} onChange={(e) => setDiscValue(e.target.value)} aria-label="Valor del descuento" />
                </div>
                <Input placeholder="Motivo (opcional)" value={discNote} onChange={(e) => setDiscNote(e.target.value)} aria-label="Motivo del descuento" />
              </div>
            </details>
          </>
        )}
      </div>

      <div className="border-t border-line bg-surface-2/50 px-5 py-4">
        <dl className="tabular space-y-1 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Productos</dt><dd>{formatMoney(totals.gross)}</dd></div>
          {totals.discount > 0 && <div className="flex justify-between text-accent"><dt>Descuentos</dt><dd>−{formatMoney(totals.discount)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Subtotal</dt><dd>{formatMoney(totals.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">IVA {bpToPercent(rateBp)} %</dt><dd>{formatMoney(totals.iva)}</dd></div>
          <div className="flex justify-between pt-1 font-brand text-2xl text-primary"><dt>Total</dt><dd>{formatMoney(totals.total)}</dd></div>
        </dl>
        {createError && (
          <div role="alert" className="mt-3 rounded-xl bg-danger/10 p-3 text-sm text-danger">
            <p className="flex items-center gap-2 font-brand"><Icon name="alert" className="size-4" /> {createError.msg}</p>
            {createError.shortages?.map((s) => (
              <p key={s.supply} className="ml-6">{s.supply}: se necesitan {s.needed} {s.unit}, hay {s.stock}</p>
            ))}
          </div>
        )}
        <Button size="lg" variant="accent" className="mt-3 w-full" icon="cash" disabled={!validLines.length} loading={creating} onClick={checkout}>
          Cobrar
        </Button>
      </div>
    </div>
  );

  return (
    <div className="flex h-[calc(100dvh-4rem)]">
      <section className="flex min-w-0 flex-1 flex-col">
        <div className="space-y-3 border-b border-line px-4 py-3 md:px-6">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Icon name="search" className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
              <Input placeholder="Buscar producto…" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" aria-label="Buscar producto" />
            </div>
            <Button variant="primary" icon="icecream" onClick={() => setBuilderOpen(true)} disabled={!list.length}>
              <span className="hidden sm:inline">Armar helado</span>
            </Button>
          </div>
          <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1" role="tablist" aria-label="Categorías">
            {[["todos", "Todos"] as [string, string], ...cats].map(([slug, name]) => (
              <button
                key={slug}
                role="tab"
                aria-selected={cat === slug}
                onClick={() => setCat(slug)}
                className={`h-10 shrink-0 rounded-full px-4 font-brand text-sm transition ${cat === slug ? "bg-primary text-primary-ink" : "bg-surface text-muted hover:text-ink"}`}
              >
                {name}
              </button>
            ))}
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 pb-28 md:p-6 lg:pb-6">
          {products.error && !products.data ? (
            <ErrorState message={products.error} onRetry={() => products.reload()} />
          ) : products.loading && !products.data ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {Array.from({ length: 12 }).map((_, i) => <Skeleton key={i} className="aspect-[4/5]" />)}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {visible.map((p) => {
                const out = p.available !== null && p.available - inCart(p.id) < 1;
                const n = inCart(p.id);
                return (
                  <button
                    key={p.id}
                    onClick={() => add(p)}
                    disabled={out}
                    className="group relative flex flex-col overflow-hidden rounded-2xl border border-line bg-surface text-left shadow-soft transition active:scale-[.97] disabled:opacity-50 enabled:hover:-translate-y-0.5 enabled:hover:border-accent/50"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-2">
                      <Photo src={p.image_url} fill sizes="(min-width: 1536px) 16vw, (min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw" className="object-cover transition duration-500 group-enabled:group-hover:scale-105" />
                      {p.promo_percent > 0 && <span className="absolute left-2 top-2 rounded-full bg-accent px-2.5 py-0.5 font-brand text-xs text-white">−{p.promo_percent} %</span>}
                      {n > 0 && <span className="absolute right-2 top-2 grid size-7 animate-pop place-items-center rounded-full bg-primary font-brand text-sm text-primary-ink">{n}</span>}
                      {out && <span className="absolute inset-x-0 bottom-0 bg-danger/90 py-1 text-center font-brand text-xs text-white">Sin stock</span>}
                    </div>
                    <div className="flex flex-1 flex-col p-3">
                      <span className="line-clamp-2 font-brand text-sm leading-tight">{p.name}</span>
                      <span className="tabular mt-auto pt-1 font-brand text-primary">{formatMoney(p.price_cents)}</span>
                    </div>
                  </button>
                );
              })}
              {!visible.length && <p className="col-span-full py-10 text-center text-muted">No hay productos que coincidan.</p>}
            </div>
          )}
        </div>
      </section>

      {/* Pedido: panel lateral en pantallas grandes, hoja inferior en celular */}
      <aside className="hidden w-[340px] shrink-0 xl:w-[400px] border-l border-line bg-surface lg:block">{cart}</aside>
      <div className="fixed inset-x-3 bottom-3 z-30 lg:hidden">
        <button onClick={() => setCartOpen(true)} className="flex h-14 w-full items-center justify-between rounded-2xl bg-accent px-5 font-brand text-white shadow-2xl">
          <span className="flex items-center gap-2"><Icon name="receipt" /> Ver pedido ({validLines.reduce((a, l) => a + l.quantity, 0)})</span>
          <span className="tabular text-lg">{formatMoney(totals.total)}</span>
        </button>
      </div>
      <div className={`fixed inset-0 z-40 bg-black/40 transition lg:hidden ${cartOpen ? "opacity-100" : "pointer-events-none opacity-0"}`} onClick={() => setCartOpen(false)} />
      <div className={`fixed inset-x-0 bottom-0 z-50 h-[88dvh] rounded-t-3xl bg-surface shadow-2xl transition-transform duration-300 lg:hidden ${cartOpen ? "translate-y-0" : "translate-y-full"}`}>
        <button onClick={() => setCartOpen(false)} className="mx-auto mt-2 block h-1.5 w-12 rounded-full bg-line" aria-label="Cerrar pedido" />
        <div className="h-[calc(100%-14px)]">{cart}</div>
      </div>

      <Builder
        open={builderOpen}
        onClose={() => setBuilderOpen(false)}
        products={list}
        remaining={(p) => (p.available === null ? Infinity : p.available - inCart(p.id))}
        onAdd={(items) => {
          const label = `Helado armado ${builderCount + 1}`;
          setBuilderCount((c) => c + 1);
          items.forEach((p) => add(p, 1, label));
          setBuilderOpen(false);
          toast(`${label} agregado al pedido.`);
        }}
      />

      {pay && (
        <PaymentDialog
          open
          saleId={pay.saleId}
          total={pay.total}
          onPaid={() => {
            reset();
            products.reload(true);
          }}
          onClose={() => {
            setPay(null);
            products.reload(true);
          }}
        />
      )}
    </div>
  );
}

/* ---------------- Constructor de helado paso a paso ---------------- */
const short = (name: string) => {
  const n = name.replace("Bola de ", "");
  return n.charAt(0).toUpperCase() + n.slice(1);
};

function Builder({
  open,
  onClose,
  products,
  remaining,
  onAdd,
}: {
  open: boolean;
  onClose: () => void;
  products: Product[];
  remaining: (p: Product) => number;
  onAdd: (items: Product[]) => void;
}) {
  const [step, setStep] = useState(0);
  const [base, setBase] = useState<Product | null>(null);
  const [slots, setSlots] = useState<(Product | null)[]>([null, null, null]);
  const [active, setActive] = useState<number | null>(0); // bola que se va a llenar o cambiar
  const [tops, setTops] = useState<Product[]>([]);
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      setStep(0);
      setBase(null);
      setSlots([null, null, null]);
      setActive(0);
      setTops([]);
      setHint(null);
    }
  }, [open]);

  const bases = products.filter((p) => p.kind === "cono");
  const flavs = products.filter((p) => p.kind === "sabor");
  const toppings = products.filter((p) => p.kind === "topping");
  const flavors = slots.filter((x): x is Product => !!x);
  const price = [base, ...flavors, ...tops].reduce((a, p) => a + (p?.price_cents ?? 0), 0);
  const used = (p: Product) => flavors.filter((f) => f.id === p.id).length;

  function chooseBase(p: Product) {
    const max = p.slug === "cono-galleta" ? 2 : 3;
    setBase(p);
    // ajusta el número de bolas permitido por la base, conservando las elegidas
    const kept = slots.filter(Boolean).slice(0, max);
    const next = [...kept, ...Array(max - kept.length).fill(null)];
    const empty = next.findIndex((x) => !x);
    setSlots(next);
    setActive(empty === -1 ? null : empty);
    setStep(1);
  }

  function pickFlavor(p: Product) {
    const target = active ?? slots.findIndex((x) => !x);
    if (target === -1 || target === null) {
      setHint("Ya elegiste todas las bolas. Toca una bola de arriba para cambiarla o quítala con la X.");
      return;
    }
    const replacing = slots[target];
    const extra = replacing?.id === p.id ? 0 : 1;
    if (remaining(p) - used(p) < extra) {
      setHint(`No hay stock suficiente de ${short(p.name)}.`);
      return;
    }
    const next = slots.map((x, i) => (i === target ? p : x));
    setSlots(next);
    const empty = next.findIndex((x) => !x);
    setActive(empty === -1 ? null : empty);
    setHint(null);
  }

  function removeSlot(i: number) {
    const next = slots.map((x, j) => (j === i ? null : x));
    setSlots(next);
    setActive(i);
    setHint(null);
  }

  const steps = ["Base", "Sabores", "Toppings"];
  const canNext = step === 0 ? !!base : flavors.length > 0;

  const tile = (p: Product, state: "off" | "on", onClick: () => void, disabled: boolean, extra?: React.ReactNode) => (
    <button
      key={p.id}
      onClick={onClick}
      disabled={disabled}
      aria-pressed={state === "on"}
      className={`relative flex items-center gap-3 rounded-2xl border-2 p-2 text-left transition active:scale-[.98] disabled:opacity-40 ${
        state === "on" ? "border-accent bg-accent/5" : "border-line hover:border-accent/40 hover:bg-surface-2"
      }`}
    >
      <Photo src={p.image_url} size={56} className="size-14 shrink-0 rounded-xl object-cover" />
      <span className="min-w-0 flex-1">
        <span className="block truncate font-brand text-sm">{short(p.name)}</span>
        <span className="tabular text-xs text-muted">{formatMoney(p.price_cents)}</span>
      </span>
      {extra}
    </button>
  );

  return (
    <Modal open={open} onClose={onClose} title="Arma tu helado" wide>
      <ol className="mb-5 flex items-center gap-2">
        {steps.map((s, i) => (
          <li key={s} className="flex flex-1 items-center gap-2">
            <button
              onClick={() => (i === 0 || (base && (i < 2 || flavors.length))) && setStep(i)}
              className={`grid size-8 shrink-0 place-items-center rounded-full font-brand text-sm transition ${i <= step ? "bg-accent text-white" : "bg-surface-2 text-muted"}`}
              aria-label={`Paso ${i + 1}: ${s}`}
            >
              {i < step ? <Icon name="check" className="size-4" /> : i + 1}
            </button>
            <span className={`hidden font-brand text-sm sm:block ${i === step ? "text-ink" : "text-muted"}`}>{s}</span>
            {i < steps.length - 1 && <span className={`h-0.5 flex-1 rounded ${i < step ? "bg-accent" : "bg-line"}`} />}
          </li>
        ))}
      </ol>

      <div className="grid gap-5 md:grid-cols-[1fr_210px]">
        <div className="min-w-0">
          {step === 0 && (
            <>
              <p className="mb-3 text-sm text-muted">¿En qué lo servimos?</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {bases.map((p) =>
                  tile(p, base?.id === p.id ? "on" : "off", () => chooseBase(p), remaining(p) < 1,
                    base?.id === p.id ? <Icon name="check" className="size-5 text-accent" /> : null),
                )}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              {/* Bolas elegidas: cada una se puede quitar o cambiar */}
              <div className="mb-3 flex flex-wrap gap-2" aria-label="Bolas elegidas">
                {slots.map((f, i) => (
                  <div
                    key={i}
                    className={`flex h-12 min-w-36 flex-1 items-center gap-2 rounded-2xl border-2 pl-2 pr-1 text-sm transition ${
                      active === i ? "border-accent bg-accent/5" : f ? "border-line bg-surface" : "border-dashed border-line"
                    }`}
                  >
                    {f ? (
                      <>
                        <button onClick={() => { setActive(active === i ? null : i); setHint(null); }} className="flex min-w-0 flex-1 items-center gap-2 text-left" title="Cambiar este sabor">
                          <span className="size-6 shrink-0 rounded-full border border-black/10" style={{ background: f.color ?? "#F6E7B8" }} />
                          <span className="min-w-0">
                            <span className="block truncate font-brand">{short(f.name)}</span>
                            <span className="block text-[11px] leading-none text-muted">{active === i ? "Elige el nuevo sabor" : `Bola ${i + 1} · tocar para cambiar`}</span>
                          </span>
                        </button>
                        <button onClick={() => removeSlot(i)} className="grid size-9 shrink-0 place-items-center rounded-xl text-muted hover:bg-danger/10 hover:text-danger" aria-label={`Quitar bola ${i + 1}`}>
                          <Icon name="x" className="size-4" />
                        </button>
                      </>
                    ) : (
                      <button onClick={() => setActive(i)} className={`flex-1 text-left ${active === i ? "font-brand text-accent" : "text-muted"}`}>
                        Bola {i + 1}{active === i ? " · elige un sabor" : i === 0 ? "" : " (opcional)"}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              {hint && <p role="status" className="mb-3 rounded-xl bg-warn/10 px-3 py-2 text-sm text-warn">{hint}</p>}
              <div className="grid gap-2 sm:grid-cols-2">
                {flavs.map((p) => {
                  const n = used(p);
                  return tile(p, n ? "on" : "off", () => pickFlavor(p), remaining(p) - n < 1 && !(active !== null && slots[active]?.id === p.id),
                    n ? <span className="grid size-6 place-items-center rounded-full bg-accent font-brand text-xs text-white">{n}</span> : <Icon name="plus" className="size-5 text-muted" />);
                })}
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <p className="mb-3 text-sm text-muted">Toca para agregar o quitar. Puedes elegir varios o ninguno.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {toppings.map((p) => {
                  const sel = tops.some((t) => t.id === p.id);
                  return tile(p, sel ? "on" : "off", () => setTops(sel ? tops.filter((t) => t.id !== p.id) : [...tops, p]), !sel && remaining(p) < 1,
                    <span className={`grid size-6 place-items-center rounded-md border-2 ${sel ? "border-accent bg-accent text-white" : "border-line"}`}>{sel && <Icon name="check" className="size-4" />}</span>);
                })}
              </div>
            </>
          )}
        </div>

        {/* Vista previa en vivo */}
        <div className="rounded-2xl bg-surface-2 p-4 md:sticky md:top-20 md:self-start">
          <svg viewBox="0 0 120 150" className="mx-auto h-36" aria-hidden>
            {flavors.slice().reverse().map((f, ri) => {
              const idx = flavors.length - 1 - ri;
              return <circle key={`${idx}-${f.id}`} cx={60 + (idx === 1 ? 7 : idx === 2 ? -5 : 0)} cy={70 - idx * 22} r="24" fill={f.color ?? "#F6E7B8"} stroke="#5C3317" strokeWidth="2" style={{ animation: "pop .35s both" }} />;
            })}
            {tops.length > 0 && flavors.length > 0 && <path d={`M44 ${62 - (flavors.length - 1) * 22} q16 -14 32 0`} stroke="#fff" strokeWidth="6" fill="none" strokeLinecap="round" />}
            {base?.slug === "vaso" ? (
              <path d="M34 80 H86 L80 140 H40 Z" fill="#fff" stroke="#5C3317" strokeWidth="2" />
            ) : base?.slug === "canasta" ? (
              <path d="M30 80 Q60 72 90 80 L80 120 Q60 128 40 120 Z" fill="#E2A65A" stroke="#5C3317" strokeWidth="2" />
            ) : (
              <path d="M36 82 H84 L62 146 Q60 150 58 146 Z" fill={base ? (base.slug === "cono-waffle" ? "#D9944A" : "#E8B36B") : "none"} stroke="#5C3317" strokeWidth="2" strokeDasharray={base ? "0" : "4 4"} />
            )}
          </svg>
          <ul className="mt-2 space-y-1 text-sm">
            <li className="flex items-center justify-between gap-2">
              <span className={base ? "" : "text-muted"}>{base?.name ?? "Sin base"}</span>
              {base && step > 0 && <button onClick={() => setStep(0)} className="text-xs text-accent hover:underline">Cambiar</button>}
            </li>
            {flavors.map((f, i) => <li key={i}>{f.name}</li>)}
            {tops.map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-2 text-muted">
                + {t.name}
                <button onClick={() => setTops(tops.filter((x) => x.id !== t.id))} className="grid size-6 place-items-center rounded-md hover:bg-danger/10 hover:text-danger" aria-label={`Quitar ${t.name}`}>
                  <Icon name="x" className="size-3.5" />
                </button>
              </li>
            ))}
          </ul>
          <p className="tabular mt-3 border-t border-line pt-2 text-right font-brand text-2xl text-primary">{formatMoney(price)}</p>
        </div>
      </div>

      <div className="mt-5 flex justify-between gap-2">
        <Button variant="ghost" onClick={() => (step ? setStep(step - 1) : onClose())} icon="arrowLeft">
          {step ? "Atrás" : "Cancelar"}
        </Button>
        {step < 2 ? (
          <Button onClick={() => setStep(step + 1)} disabled={!canNext}>
            {step === 1 && flavors.length === 0 ? "Elige al menos un sabor" : "Siguiente"}
          </Button>
        ) : (
          <Button variant="accent" icon="plus" onClick={() => base && onAdd([base, ...flavors, ...tops])} disabled={!base || !flavors.length}>
            Agregar {formatMoney(price)}
          </Button>
        )}
      </div>
    </Modal>
  );
}
