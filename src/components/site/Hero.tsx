"use client";
import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/Icon";

const FRUITS = [
  // tamaños en px CSS ≤ la mitad del archivo: se ven nítidas también en pantallas retina
  { src: "/media/artes/fruta-fresa.webp", w: 186, h: 242, r: "-12deg", d: "6s", delay: "0s", className: "left-[6%] top-[13%] w-12 sm:w-16 md:left-auto md:right-[6%] md:top-[44%] lg:w-20" },
  { src: "/media/artes/fruta-frambuesa.webp", w: 216, h: 274, r: "10deg", d: "7s", delay: "-2s", className: "bottom-[14%] right-[26%] hidden w-14 md:block lg:w-[88px]" },
  { src: "/media/artes/fruta-kiwi.webp", w: 235, h: 240, r: "0deg", d: "8s", delay: "-4s", className: "bottom-[26%] right-[10%] hidden w-20 md:block lg:w-24" },
  { src: "/media/artes/fruta-cereza.webp", w: 137, h: 317, r: "8deg", d: "6.5s", delay: "-1s", className: "left-[3%] top-[20%] hidden w-12 md:block lg:w-14" },
];

/** Portada con video del local y capas de fruta en parallax (micro-interacción). */
export function Hero() {
  const layer1 = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [ready, setReady] = useState(false);
  const text = useRef<HTMLDivElement>(null);

  // Sin animaciones (preferencia del sistema): se queda la imagen fija y no se descarga el video
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) video.current?.pause();
  }, []);

  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const y = window.scrollY;
        if (layer1.current) layer1.current.style.transform = `translate3d(0, ${y * 0.35}px, 0)`;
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
      {/* Primer cuadro del video: aparece al instante (horizontal o vertical según la pantalla) */}
      <picture className="absolute inset-0 -z-30" aria-hidden>
        <source srcSet="/media/videos/hero-loop-poster-movil.jpg" media="(max-aspect-ratio: 4/5)" />
        <img src="/media/videos/hero-loop-poster.jpg" alt="" fetchPriority="high" className="size-full object-cover" />
      </picture>
      {/* Bucle de 16 s (1,3 MB en computadora, 0,6 MB vertical en celular) que entra con un fundido al estar listo */}
      <video
        ref={video}
        className={`absolute inset-0 -z-20 size-full object-cover transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}
        autoPlay
        muted
        loop
        playsInline
        preload="auto"
        onPlaying={() => setReady(true)}
        aria-hidden
      >
        <source src="/media/videos/hero-loop-movil.mp4" type="video/mp4" media="(max-aspect-ratio: 4/5)" />
        <source src="/media/videos/hero-loop.mp4" type="video/mp4" />
      </video>
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2b1609] via-[#2b1609]/55 to-[#2b1609]/10" />
      {/* Capas parallax: frutas nítidas del manual de marca (archivo "FRUTAS ALTA") */}
      <div ref={layer1} className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        {FRUITS.map((f) => (
          <img
            key={f.src}
            src={f.src}
            alt=""
            width={f.w}
            height={f.h}
            decoding="async"
            className={`float absolute h-auto drop-shadow-[0_14px_18px_rgba(0,0,0,.45)] ${f.className}`}
            style={{ "--r": f.r, "--d": f.d, animationDelay: f.delay } as React.CSSProperties}
          />
        ))}
      </div>

      <div ref={text} className="mx-auto w-full max-w-6xl px-5 pb-20 pt-40 md:pb-28">
        <p className="glass mb-4 inline-flex animate-rise items-center gap-2 rounded-full px-4 py-1.5 font-brand text-sm">
          <Icon name="sparkle" className="size-4 text-amarillo" /> Ibarra · Imbabura · desde 1988
        </p>
        <h1 className="max-w-3xl animate-rise font-display text-[clamp(2.75rem,11vw,6rem)] font-semibold leading-[1.02] [animation-delay:80ms]">
          El placer de <span className="italic text-amarillo">saborear</span>
        </h1>
        <p className="mt-5 max-w-xl animate-rise text-lg opacity-90 [animation-delay:160ms] md:text-xl">
          Helados artesanales 100 % naturales, frutas escogidas una a una y el café de siempre. Heladería, frutería y cafetería.
        </p>
        <div className="mt-8 flex animate-rise flex-wrap gap-3 [animation-delay:240ms]">
          <a href="#catalogo" className="inline-flex h-13 items-center gap-2 rounded-full bg-rosa px-7 font-brand text-white shadow-xl transition hover:-translate-y-0.5 hover:brightness-110">
            Ver el menú <Icon name="chevronDown" className="size-5" />
          </a>
          <a href="#contacto" className="glass glass-interactive inline-flex h-13 items-center gap-2 rounded-full px-7 font-brand">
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
