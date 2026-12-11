"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { formatMoney, percentOf } from "@/lib/money";
import { Icon } from "@/components/Icon";
import { Photo } from "@/components/Photo";

export type PublicProduct = {
  id: number; name: string; description: string; price_cents: number; image_url: string | null; video_url: string | null;
  category: string; category_slug: string; kind: string; featured: number; promo_percent: number; sold_out: boolean;
};

function Card({ p, i }: { p: PublicProduct; i: number }) {
  const v = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const [playing, setPlaying] = useState(false);
  const final = p.promo_percent ? p.price_cents - percentOf(p.price_cents, p.promo_percent) : p.price_cents;

  const play = () => {
    const el = v.current;
    if (!el) return;
    el.play().then(() => setPlaying(true)).catch(() => setPlaying(false));
  };
  const stop = (reset = true) => {
    const el = v.current;
    if (!el) return;
    el.pause();
    if (reset) el.currentTime = 0;
    setPlaying(false);
  };

  // En pantallas táctiles (sin hover) el video arranca solo cuando la tarjeta está a la vista
  useEffect(() => {
    if (!p.video_url || !box.current) return;
    if (!matchMedia("(hover: none)").matches || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const io = new IntersectionObserver(([e]) => (e.isIntersecting ? play() : stop(false)), { threshold: 0.6 });
    io.observe(box.current);
    return () => io.disconnect();
  }, [p.video_url]);

  return (
    <article
      className="group relative flex animate-rise flex-col overflow-hidden rounded-[1.75rem] border border-line bg-surface shadow-soft transition duration-300 hover:-translate-y-1 hover:shadow-xl"
      style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
      onMouseEnter={() => matchMedia("(hover: hover)").matches && play()}
      onMouseLeave={() => matchMedia("(hover: hover)").matches && stop()}
    >
      <div ref={box} className="relative aspect-[4/3] overflow-hidden bg-surface-2">
        <Photo src={p.image_url} alt={p.name} fill sizes="(min-width: 1280px) 25vw, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover transition duration-700 group-hover:scale-105" />
        {p.video_url && (
          <video
            ref={v}
            src={p.video_url}
            muted
            loop
            playsInline
            preload="metadata"
            className={`absolute inset-0 size-full object-cover transition-opacity duration-500 ${playing ? "opacity-100" : "opacity-0"}`}
            aria-hidden
          />
        )}
        <div className="absolute left-3 top-3 flex flex-wrap gap-1.5">
          {p.promo_percent > 0 && <span className="rounded-full bg-rosa px-2.5 py-1 font-brand text-xs text-white">−{p.promo_percent} %</span>}
          {p.featured ? <span className="inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 font-brand text-xs text-rosa shadow-sm"><Icon name="star" className="size-3.5" /> Favorito</span> : null}
          {p.sold_out && <span className="rounded-full bg-cafe/85 px-2.5 py-1 font-brand text-xs text-crema">Agotado hoy</span>}
        </div>
        {p.video_url && (
          <button
            type="button"
            onClick={() => (playing ? stop(false) : play())}
            aria-label={playing ? `Pausar video de ${p.name}` : `Ver video de ${p.name}`}
            className="glass glass-interactive absolute bottom-3 right-3 grid size-11 place-items-center rounded-full text-white"
          >
            <Icon name={playing ? "pause" : "play"} className="size-4" />
          </button>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-xs uppercase tracking-wider text-muted">{p.category}</p>
        <h3 className="mt-1 border-l-[3px] border-rosa pl-2.5 font-display text-xl font-semibold leading-tight text-primary">{p.name}</h3>
        <p className="mt-1 line-clamp-2 text-sm text-muted">{p.description}</p>
        <p className="mt-auto flex items-baseline gap-2 pt-4">
          <span className="tabular rounded-full bg-rosa/10 px-3 py-1 font-brand text-lg text-rosa">{formatMoney(final)}</span>
          {p.promo_percent > 0 && <s className="tabular text-sm text-muted">{formatMoney(p.price_cents)}</s>}
          <span className="text-xs text-muted">+ IVA</span>
        </p>
      </div>
    </article>
  );
}

export function Catalog({ products }: { products: PublicProduct[] }) {
  const cats = useMemo(() => {
    const m = new Map<string, string>();
    products.forEach((p) => m.set(p.category_slug, p.category));
    return [...m.entries()];
  }, [products]);
  const [cat, setCat] = useState(cats[0]?.[0] ?? "");
  const list = products.filter((p) => p.category_slug === cat);
  return (
    <div>
      <div className="-mx-5 mb-8 flex gap-2 overflow-x-auto px-5 pb-2" role="tablist" aria-label="Categorías del menú">
        {cats.map(([slug, name]) => (
          <button
            key={slug}
            role="tab"
            aria-selected={cat === slug}
            onClick={() => setCat(slug)}
            className={`h-11 shrink-0 rounded-full px-5 font-brand transition ${cat === slug ? "bg-primary text-primary-ink shadow-soft" : "glass-surface text-muted hover:text-ink"}`}
          >
            {name}
          </button>
        ))}
      </div>
      <div key={cat} className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {list.map((p, i) => <Card key={p.id} p={p} i={i} />)}
      </div>
    </div>
  );
}
