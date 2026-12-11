import { Suspense } from "react";
import { siteUrl } from "@/lib/site";
import { activePromotions, flavorOfTheDay, listProducts, publicSettings } from "@/lib/queries";
import { formatMoney, percentOf } from "@/lib/money";
import { Logo, RoundLogo } from "@/components/Logo";
import { Icon, type IconName } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Hero } from "@/components/site/Hero";
import { Catalog } from "@/components/site/Catalog";
import { BrandTitle, CoffeeWall, Drip, NaturalRibbon, OutlineWord, SaborearPill } from "@/components/site/Brand";
import { Photo } from "@/components/Photo";

/**
 * Caché: la página se genera una vez y se sirve desde la red de Vercel.
 * Se regenera sola cada 5 minutos y al instante cuando el panel cambia productos,
 * precios, promociones, stock o datos del local (ver refreshPublicSite en src/lib/api.ts).
 */
export const revalidate = 300;

/* ------------------------------------------------------------------ layout */

function Nav() {
  return (
    <header className="fixed inset-x-0 top-0 z-50">
      <div className="mx-3 mt-3 flex max-w-6xl items-center sm:mx-4 lg:mx-auto gap-3 glass-cafe rounded-full px-3 py-2 text-crema sm:px-4 md:px-5">
        <a href="#inicio" className="h-11" aria-label="Rosinelda, inicio">
          <Logo className="h-10 sm:h-11" light />
        </a>
        <nav className="ml-auto hidden items-center gap-1 font-brand text-sm md:flex" aria-label="Secciones">
          {[["#catalogo", "Menú"], ["#promociones", "Promociones"], ["#nosotros", "Nosotros"], ["#contacto", "Contacto"]].map(([h, l]) => (
            <a key={h} href={h} className="rounded-full px-3 py-2 transition hover:bg-white/15">{l}</a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2 md:ml-2">
          <ThemeToggle className="border-white/70 !bg-crema !text-cafe shadow-md ring-2 ring-black/10 hover:!bg-white" />
        </div>
      </div>
    </header>
  );
}

function SectionTitle({ eyebrow, title, children, light }: { eyebrow?: string; title: string; children?: React.ReactNode; light?: boolean }) {
  return <BrandTitle eyebrow={eyebrow} title={title} light={light}>{children}</BrandTitle>;
}

/* ------------------------------------------------------------ mapa y SEO */

type Settings = Record<string, string>;
const coords = (s: Settings) => (s.store_lat && s.store_lng ? `${s.store_lat},${s.store_lng}` : "");
const placeQuery = (s: Settings) => `${s.store_name ?? "Rosinelda"}, ${s.store_address ?? "Ibarra, Ecuador"}`;
function mapsEmbed(s: Settings) {
  const q = coords(s) || placeQuery(s);
  return `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=17&hl=es&output=embed`;
}
function mapsDir(s: Settings) {
  return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(coords(s) || placeQuery(s))}`;
}
function mapsPlace(s: Settings) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(coords(s) || placeQuery(s))}`;
}

/** Datos estructurados (schema.org) para que Google muestre la ficha del local. */
function LocalBusinessJsonLd({ s, url }: { s: Settings; url: string }) {
  const phone = (s.store_phone ?? "").replace(/\D/g, "").replace(/^0/, "");
  const data = {
    "@context": "https://schema.org",
    "@type": ["IceCreamShop", "CafeOrCoffeeShop"],
    "@id": `${url}/#local`,
    name: s.store_name ?? "Heladería Rosinelda",
    alternateName: "Rosinelda",
    slogan: s.store_tagline,
    description: s.about_text,
    url,
    image: [`${url}/media/fotos/copa-rosinelda.jpg`, `${url}/media/fotos/banana-split.jpg`],
    logo: `${url}/icon.svg`,
    telephone: phone ? `+593${phone}` : undefined,
    priceRange: "$",
    servesCuisine: ["Helados", "Postres", "Café", "Jugos naturales", "Comida ecuatoriana"],
    foundingDate: s.store_since,
    address: {
      "@type": "PostalAddress",
      streetAddress: "Bartolomé García 345 y Av. Teodoro Gómez de la Torre",
      addressLocality: s.store_city ?? "Ibarra",
      addressRegion: s.store_region ?? "Imbabura",
      postalCode: s.store_postal,
      addressCountry: "EC",
    },
    geo: s.store_lat ? { "@type": "GeoCoordinates", latitude: Number(s.store_lat), longitude: Number(s.store_lng) } : undefined,
    hasMap: mapsPlace(s),
    openingHoursSpecification: s.store_open
      ? [{ "@type": "OpeningHoursSpecification", dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"], opens: s.store_open, closes: s.store_close }]
      : undefined,
    hasMenu: `${url}/#catalogo`,
    sameAs: [s.store_facebook && `https://www.facebook.com/${s.store_facebook.replace(/^@/, "")}/`].filter(Boolean),
  };
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

/* ------------------------------------------------------------ datos en vivo */

async function LiveSections() {
  const [products, promos, flavor, s] = await Promise.all([listProducts({ onlyActive: true }), activePromotions(), flavorOfTheDay(), publicSettings()]);
  const publicProducts = products.map(({ available, ...p }) => ({ ...p, sold_out: available !== null && available < 1 }));
  const wa = (s.store_whatsapp ?? "").replace(/\D/g, "");
  // Favoritos de la casa: productos destacados con fotografía real (como la portada de la marca)
  const withPhoto = publicProducts.filter((p) => p.image_url && !/\.svg/i.test(p.image_url));
  const favorites = [...withPhoto.filter((p) => p.featured), ...withPhoto.filter((p) => !p.featured)].slice(0, 6);

  const telHref = (v?: string) => {
    const d = (v ?? "").replace(/\D/g, "");
    return d ? `tel:+593${d.replace(/^(593|0)/, "")}` : undefined;
  };
  const fb = (s.store_facebook ?? "").replace(/^@/, "");
  const ig = (s.store_instagram ?? "").replace(/^@/, "");
  const contact: { icon: IconName; label: string; value: string; href?: string }[] = [
    { icon: "pin", label: "Dirección", value: s.store_address, href: mapsDir(s) },
    { icon: "clock", label: "Horario", value: s.store_hours },
    { icon: "phone", label: "Teléfono", value: s.store_phone, href: telHref(s.store_phone) },
    { icon: "whatsapp", label: "WhatsApp", value: s.store_whatsapp, href: wa ? `https://wa.me/${wa}` : undefined },
    { icon: "mail", label: "Correo", value: s.store_email, href: `mailto:${s.store_email}` },
    { icon: "instagram", label: "Instagram", value: ig && `@${ig}`, href: ig ? `https://www.instagram.com/${ig}/` : undefined },
    { icon: "facebook", label: "Facebook", value: fb && `facebook.com/${fb}`, href: fb ? `https://www.facebook.com/${fb}/` : undefined },
  ];

  return (
    <>
      <LocalBusinessJsonLd s={s} url={siteUrl()} />
      {/* Helado del día */}
      {flavor && (
        <section className="mx-auto -mt-6 max-w-6xl px-5">
          <div className="relative grid animate-rise items-center gap-6 overflow-hidden rounded-[2rem] border border-line bg-surface p-6 shadow-soft md:grid-cols-[auto_1fr_auto] md:p-8">
            <Photo src={flavor.image_url} alt={flavor.name} size={128} className="size-28 rounded-full object-cover ring-4 ring-rosa/25 ring-offset-4 ring-offset-surface md:size-32" />
            <div>
              <p className="inline-flex items-center gap-1.5 rounded-full bg-accent/10 px-3 py-1 font-brand text-sm text-accent">
                <Icon name="star" className="size-4" /> Helado del día
              </p>
              <h2 className="mt-2 font-display text-3xl font-semibold text-primary">{flavor.name.replace("Bola de ", "Helado de ")}</h2>
              <p className="text-muted">El sabor más pedido de la semana en Rosinelda: {Number(flavor.sold)} bolas servidas. {flavor.description}</p>
            </div>
            <a href="#catalogo" className="inline-flex h-12 items-center gap-2 justify-self-start rounded-full bg-primary px-6 font-brand text-primary-ink md:justify-self-end">
              Ver sabores <Icon name="chevronRight" className="size-4" />
            </a>
          </div>
        </section>
      )}

      {/* Favoritos de la casa: estilo de la portada de la marca */}
      {favorites.length > 0 && (
        <section className="relative isolate overflow-hidden pb-6 pt-24" aria-labelledby="favoritos">
          <div className="absolute inset-x-0 top-28 -z-10 flex justify-center text-primary/[0.08]">
            <OutlineWord className="text-[17vw] md:text-[13vw]">Naturales</OutlineWord>
          </div>
          <img src="/media/artes/fruta-fresa.webp" alt="" aria-hidden width={93} height={121} className="float absolute right-[5%] top-10 -z-10 w-10 drop-shadow-lg md:left-[4%] md:right-auto md:top-20 md:w-14" style={{ "--r": "-14deg" } as React.CSSProperties} />
          <img src="/media/artes/fruta-kiwi.webp" alt="" aria-hidden width={118} height={120} className="float absolute bottom-6 right-[5%] -z-10 w-12 drop-shadow-lg md:w-16" style={{ "--d": "7s" } as React.CSSProperties} />
          <div className="mx-auto flex max-w-6xl items-start justify-between gap-6 px-5">
            <div id="favoritos">
              <SectionTitle eyebrow="Favoritos de la casa" title="El placer de saborear">Copas, frutas y café preparados al momento, como desde 1988.</SectionTitle>
            </div>
            <NaturalRibbon className="hidden h-24 shrink-0 drop-shadow-md sm:block" />
          </div>
          <ul className="flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-10 pt-2 [scrollbar-width:none] md:justify-center md:gap-0 md:overflow-visible">
            {favorites.map((p, i) => (
              <li key={p.id} className={`shrink-0 snap-center md:-ml-5 md:first:ml-0 ${i % 2 ? "md:mt-14" : ""}`}>
                <a
                  href="#catalogo"
                  className="group relative block size-44 overflow-hidden rounded-full border-[6px] border-surface shadow-xl transition duration-300 hover:z-10 hover:-translate-y-2 hover:scale-105 focus-visible:z-10 sm:size-48 lg:size-52"
                >
                  <Photo src={p.image_url} alt="" fill sizes="(min-width: 1024px) 208px, 192px" className="object-cover transition duration-700 group-hover:scale-110" />
                  <span className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/5 to-transparent" />
                  <span className="absolute inset-x-4 bottom-7 text-center font-display text-lg font-semibold leading-tight text-white drop-shadow-md">{p.name}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Promociones */}
      <section id="promociones" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24">
        <SectionTitle eyebrow="Promociones" title="Para compartir y repetir">Ofertas vigentes en el local. Se actualizan desde el panel de gestión.</SectionTitle>
        {promos.length ? (
          <div className="grid gap-6 md:grid-cols-3">
            {promos.map((p, i) => (
              <article key={p.id} className="group relative isolate flex aspect-[4/5] animate-rise flex-col overflow-hidden rounded-[2rem] text-white shadow-soft" style={{ animationDelay: `${i * 80}ms` }}>
                <Photo src={p.image_url ?? "/media/fotos/copa-rosinelda.jpg"} fill sizes="(min-width: 768px) 33vw, 100vw" className="-z-20 object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-b from-black/55 via-transparent to-black/65" />
                <NaturalRibbon className="absolute right-5 top-0 h-16 drop-shadow-md" />
                <div className="p-6 pr-24">
                  {p.badge && <span className="mb-3 inline-block rounded-full bg-rosa px-3 py-1 font-brand text-xs uppercase tracking-wide">{p.badge}</span>}
                  <h3 className="border-l-4 border-rosa pl-3 font-display text-3xl font-semibold leading-[1.05] drop-shadow">{p.title}</h3>
                </div>
                <div className="mt-auto p-6">
                  <p className="text-sm text-white/90">{p.description}</p>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    {p.product_name && p.price_cents !== null && (
                      <span className="tabular rounded-full bg-white px-4 py-1.5 font-brand text-lg text-cafe shadow">
                        {p.discount_percent > 0 && <s className="mr-2 text-sm text-muted">{formatMoney(Number(p.price_cents))}</s>}
                        {formatMoney(Number(p.price_cents) - percentOf(Number(p.price_cents), Number(p.discount_percent)))}
                      </span>
                    )}
                    {p.ends_on && <span className="text-xs text-white/80">Hasta el {p.ends_on.split("-").reverse().join("/")}</span>}
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-muted">Pronto tendremos nuevas promociones.</p>
        )}
      </section>

      {/* Catálogo */}
      <section id="catalogo" className="relative isolate scroll-mt-24 overflow-hidden bg-surface-2/70 py-24">
        <CoffeeWall />
        <div className="mx-auto max-w-6xl px-5">
          <SectionTitle eyebrow="Nuestro menú" title="Copas, sabores, café y antojos">Precios en dólares, sin IVA. Pasa el cursor sobre un producto (o desliza en tu celular) para verlo en video.</SectionTitle>
          <Catalog products={publicProducts} />
        </div>
      </section>

      {/* Nosotros */}
      <section id="nosotros" className="mx-auto grid max-w-6xl scroll-mt-24 items-center gap-12 px-5 py-24 md:grid-cols-2">
        <div>
          <SectionTitle eyebrow="Nuestra historia" title={`Tradición ibarreña desde ${s.store_since ?? "1988"}`} />
          <p className="text-lg text-muted">{s.about_text}</p>
          <ul className="mt-8 grid gap-4 sm:grid-cols-3">
            {([["sparkle", "100 % natural", "Frutas frescas, sin colorantes"], ["icecream", "Artesanal", "Preparado cada día en el local"], ["star", "Alta calidad", "Nutritivo y sabroso"]] as [IconName, string, string][]).map(([ic, t, d]) => (
              <li key={t} className="rounded-2xl border border-line bg-surface p-4">
                <Icon name={ic} className="size-7 text-accent" />
                <p className="mt-2 font-brand">{t}</p>
                <p className="text-sm text-muted">{d}</p>
              </li>
            ))}
          </ul>
        </div>
        <div className="relative mx-auto aspect-square w-full max-w-md">
          <div className="absolute left-0 top-0 aspect-square w-[58%] overflow-hidden rounded-full border-[6px] border-surface shadow-xl">
            <Photo src="/media/fotos/waffles.jpg" alt="Waffles con helado y frutas" fill sizes="(min-width: 768px) 260px, 58vw" className="object-cover" />
          </div>
          <div className="absolute bottom-0 right-0 aspect-square w-[58%] overflow-hidden rounded-full border-[6px] border-surface shadow-xl">
            <Photo src="/media/fotos/mocaccino.jpg" alt="Mocaccino de la cafetería" fill sizes="(min-width: 768px) 260px, 58vw" className="object-cover" />
          </div>
          <div className="absolute bottom-[6%] left-[6%] grid aspect-square w-[40%] place-items-center rounded-full bg-surface p-2 shadow-xl">
            <RoundLogo className="size-full" />
          </div>
          <img src="/media/artes/fruta-cereza.webp" alt="" aria-hidden width={69} height={159} className="float absolute right-[8%] top-[4%] w-8 drop-shadow-lg md:w-10" />
        </div>
      </section>

      {/* Contacto */}
      <section id="contacto" className="relative scroll-mt-24 bg-cafe pb-24 pt-28 text-crema">
        <Drip color="var(--bg)" className="absolute inset-x-0 top-0" seed={7} />
        <div className="mx-auto grid max-w-6xl gap-12 px-5 md:grid-cols-2">
          <div>
            <SectionTitle eyebrow="Visítanos" title="Te esperamos en Ibarra" light />
            <ul className="space-y-4">
              {contact.filter((c) => c.value).map((c) => (
                <li key={c.label} className="flex items-start gap-4">
                  <span className="glass grid size-11 shrink-0 place-items-center rounded-2xl"><Icon name={c.icon} className="size-5 text-amarillo" /></span>
                  <span>
                    <span className="block text-sm opacity-70">{c.label}</span>
                    {c.href ? <a href={c.href} className="font-brand underline-offset-4 hover:underline" target={c.href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">{c.value}</a> : <span className="font-brand">{c.value}</span>}
                  </span>
                </li>
              ))}
            </ul>
            <p className="mt-6 text-xs opacity-60">Información pública del local. Precios, productos e inventario del sistema son de demostración.</p>
          </div>
          {/* Mapa de Google Maps (sin clave de API) con acceso directo a "Cómo llegar" */}
          <div className="flex flex-col gap-4">
            <div className="relative overflow-hidden rounded-[2rem] border border-white/15 bg-[#3b2214] shadow-2xl">
              <iframe
                title={`Mapa de Google con la ubicación de ${s.store_name ?? "Rosinelda"} en ${s.store_city ?? "Ibarra"}`}
                src={mapsEmbed(s)}
                className="block aspect-[4/3] w-full md:aspect-auto md:h-[420px]"
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <div className="flex flex-wrap gap-3">
              <a href={mapsDir(s)} target="_blank" rel="noreferrer" className="inline-flex h-12 items-center gap-2 rounded-full bg-rosa px-6 font-brand text-white transition hover:brightness-110">
                <Icon name="pin" className="size-5" /> Cómo llegar
              </a>
              {wa && (
                <a
                  href={`https://wa.me/${wa}?text=${encodeURIComponent("Hola Rosinelda, quisiera hacer un pedido.")}`}
                  target="_blank"
                  rel="noreferrer"
                  className="glass glass-interactive inline-flex h-12 items-center gap-2 rounded-full px-6 font-brand"
                >
                  <Icon name="whatsapp" className="size-5" /> Pedir por WhatsApp
                </a>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function LiveFallback() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-5 py-16" aria-busy="true" aria-label="Cargando menú">
      <div className="skeleton h-40 rounded-[2rem]" />
      <div className="grid gap-6 md:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-80 rounded-[2rem]" />)}</div>
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <div key={i} className="skeleton h-72 rounded-3xl" />)}</div>
    </div>
  );
}

export default function HomePage() {
  return (
    <div id="inicio">
      <Nav />
      <Hero />
      <Suspense fallback={<LiveFallback />}>
        <LiveSections />
      </Suspense>
      <footer className="relative bg-rosa text-white">
        <Drip color="var(--vibe-1)" className="absolute inset-x-0 top-0" seed={11} />
        <div className="mx-auto grid max-w-6xl items-center gap-8 px-5 pb-10 pt-24 md:grid-cols-[auto_1fr_auto]">
          <RoundLogo variant="rosa" className="size-32 justify-self-center md:size-36" />
          <div className="text-center md:text-left">
            <p className="font-display text-3xl font-semibold italic">El placer de saborear</p>
            <p className="mt-1 text-white/85">Heladería · frutería · cafetería en Ibarra desde 1988.</p>
            <nav className="mt-4 flex flex-wrap justify-center gap-x-5 gap-y-2 font-brand text-sm md:justify-start" aria-label="Pie de página">
              <a href="#catalogo" className="hover:underline">Menú</a>
              <a href="#promociones" className="hover:underline">Promociones</a>
              <a href="#nosotros" className="hover:underline">Nosotros</a>
              <a href="#contacto" className="hover:underline">Contacto</a>
            </nav>
          </div>
          <SaborearPill className="justify-self-center !bg-white !text-rosa md:justify-self-end" />
        </div>
        <p className="border-t border-white/20 px-5 py-4 text-center text-xs text-white/80">Proyecto de demostración · VibeThon 2026 · IEEE Computer Society UTN SBC</p>
      </footer>
    </div>
  );
}
