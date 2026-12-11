"use client";
import { useEffect, useRef } from "react";
import { Icon } from "@/components/Icon";

/** Portada con video del local y capas de fruta en parallax (micro-interacción). */
export function Hero() {
  const layer1 = useRef<HTMLDivElement>(null);
  const layer2 = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (layer1.current) layer1.current.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
        if (layer2.current) layer2.current.style.transform = `translate3d(0, ${y * -0.18}px, 0) rotate(${y * 0.02}deg)`;
        if (text.current) {
          text.current.style.transform = `translate3d(0, ${y * 0.2}px, 0)`;
          text.current.style.opacity = String(Math.max(0, 1 - y / 600));
        }
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <section className="relative isolate flex min-h-[92dvh] items-end overflow-hidden bg-cafe text-crema">
      <video className="absolute inset-0 -z-20 size-full object-cover" autoPlay muted loop playsInline poster="/media/videos/hero-poster.jpg" aria-hidden>
        <source src="/media/videos/hero-vertical.mp4" type="video/mp4" media="(max-width: 640px)" />
        <source src="/media/videos/hero.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2b1609] via-[#2b1609]/55 to-[#2b1609]/10" />
      {/* Capas parallax: frutas del manual de marca */}
      <div ref={layer1} className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-full opacity-90" aria-hidden>
        <img src="/media/artes/frutas.png" alt="" className="absolute -right-10 top-10 w-[110%] max-w-none blur-[1px] md:w-full" />
      </div>
      <div ref={layer2} className="pointer-events-none absolute -left-10 bottom-24 -z-10 hidden md:block" aria-hidden>
        <svg viewBox="0 0 120 120" className="size-40 opacity-90" style={{ animation: "drip 5s ease-in-out infinite" }}>
          <circle cx="60" cy="60" r="44" fill="#F5CE3E" />
          <circle cx="60" cy="60" r="36" fill="#FFF6EC" opacity=".6" />
          {Array.from({ length: 8 }).map((_, i) => <path key={i} d="M60 60 L60 24" stroke="#F5CE3E" strokeWidth="3" transform={`rotate(${i * 45} 60 60)`} />)}
        </svg>
      </div>

      <div ref={text} className="mx-auto w-full max-w-6xl px-5 pb-20 pt-40 md:pb-28">
        <p className="mb-4 inline-flex animate-rise items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 font-brand text-sm backdrop-blur">
          <Icon name="sparkle" className="size-4 text-amarillo" /> Ibarra · Imbabura · desde 1988
        </p>
        <h1 className="max-w-3xl animate-rise font-display text-5xl font-semibold leading-[1.02] [animation-delay:80ms] sm:text-7xl md:text-8xl">
          El placer de <span className="italic text-amarillo">saborear</span>
        </h1>
        <p className="mt-5 max-w-xl animate-rise text-lg opacity-90 [animation-delay:160ms] md:text-xl">
          Helados artesanales 100 % naturales, frutas escogidas una a una y el café de siempre. Heladería, frutería y cafetería.
        </p>
        <div className="mt-8 flex animate-rise flex-wrap gap-3 [animation-delay:240ms]">
          <a href="#catalogo" className="inline-flex h-13 items-center gap-2 rounded-full bg-rosa px-7 font-brand text-white shadow-xl transition hover:-translate-y-0.5 hover:brightness-110">
            Ver el menú <Icon name="chevronDown" className="size-5" />
          </a>
          <a href="#contacto" className="inline-flex h-13 items-center gap-2 rounded-full border border-white/40 px-7 font-brand backdrop-blur transition hover:bg-white/10">
            <Icon name="pin" className="size-5" /> Cómo llegar
          </a>
        </div>
      </div>
      {/* Borde inferior ondulado como chorreado de helado */}
      <svg className="absolute inset-x-0 -bottom-px w-full text-bg" viewBox="0 0 1440 80" preserveAspectRatio="none" aria-hidden>
        <path fill="currentColor" d="M0 40 C 120 80 200 10 320 40 S 520 80 640 36 S 860 0 980 44 S 1200 80 1320 36 S 1440 40 1440 40 V80 H0Z" />
      </svg>
    </section>
  );
}
