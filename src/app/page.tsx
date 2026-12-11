import { Suspense } from "react";
import { connection } from "next/server";
import { siteUrl } from "@/lib/site";
import { activePromotions, flavorOfTheDay, listProducts, publicSettings } from "@/lib/queries";
import { formatMoney, percentOf } from "@/lib/money";
import { Logo, Swirl } from "@/components/Logo";
import { Icon, type IconName } from "@/components/Icon";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Hero } from "@/components/site/Hero";
import { Catalog } from "@/components/site/Catalog";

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

function SectionTitle({ eyebrow, title, children }: { eyebrow: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-10 max-w-2xl">
      <p className="mb-2 font-brand text-sm uppercase tracking-[0.2em] text-accent">{eyebrow}</p>
      <h2 className="font-display text-4xl font-semibold leading-tight text-primary md:text-5xl">{title}</h2>
      {children && <p className="mt-3 text-lg text-muted">{children}</p>}
    </div>
  );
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
  await connection(); // siempre datos frescos de Turso: lo que cambie el panel aparece aquí
  const [products, promos, flavor, s] = await Promise.all([listProducts({ onlyActive: true }), activePromotions(), flavorOfTheDay(), publicSettings()]);
  const publicProducts = products.map(({ available, ...p }) => ({ ...p, sold_out: available !== null && available < 1 }));
  const wa = (s.store_whatsapp ?? "").replace(/\D/g, "");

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
            <img src={flavor.image_url ?? ""} alt={flavor.name} className="size-28 rounded-3xl object-cover md:size-32" />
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

      {/* Promociones */}
      <section id="promociones" className="mx-auto max-w-6xl scroll-mt-24 px-5 py-24">
        <SectionTitle eyebrow="Promociones" title="Para compartir y repetir">Ofertas vigentes en el local. Se actualizan desde el panel de gestión.</SectionTitle>
        {promos.length ? (
          <div className="grid gap-6 md:grid-cols-3">
            {promos.map((p, i) => (
              <article key={p.id} className="group relative isolate flex min-h-96 animate-rise flex-col justify-end overflow-hidden rounded-[2rem] p-3 text-crema shadow-soft" style={{ animationDelay: `${i * 80}ms` }}>
                <img src={p.image_url ?? "/media/artes/portada.jpg"} alt="" className="absolute inset-0 -z-20 size-full object-cover transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#2b1609]/70 via-transparent to-transparent" />
                {p.badge && <span className="absolute left-5 top-5 rounded-full bg-rosa px-3 py-1 font-brand text-sm text-white shadow-lg">{p.badge}</span>}
                <div className="glass-cafe rounded-[1.5rem] p-5">
                <h3 className="font-display text-2xl font-semibold">{p.title}</h3>
                <p className="mt-1 text-sm opacity-90">{p.description}</p>
                {p.product_name && p.price_cents !== null && (
                  <p className="tabular mt-3 font-brand text-xl">
                    {p.discount_percent > 0 && <s className="mr-2 text-base opacity-70">{formatMoney(Number(p.price_cents))}</s>}
                    {formatMoney(Number(p.price_cents) - percentOf(Number(p.price_cents), Number(p.discount_percent)))}
                  </p>
                )}
                {p.ends_on && <p className="mt-1 text-xs opacity-80">Válida hasta el {p.ends_on.split("-").reverse().join("/")}</p>}
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="text-muted">Pronto tendremos nuevas promociones.</p>
        )}
      </section>

      {/* Catálogo */}
      <section id="catalogo" className="scroll-mt-24 bg-surface-2/60 py-24">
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
        <div className="relative grid grid-cols-2 gap-4">
          <img src="/media/fotos/waffles.jpg" alt="Waffles Rosinelda" className="aspect-[3/4] w-full rounded-[2rem] object-cover shadow-soft" />
          <img src="/media/fotos/frozen-de-sabores.jpg" alt="Frozen de sabores" className="mt-12 aspect-[3/4] w-full rounded-[2rem] object-cover shadow-soft" />
          <div className="absolute -bottom-6 left-1/2 grid size-28 -translate-x-1/2 place-items-center rounded-full border-4 border-bg bg-surface shadow-soft">
            <Swirl className="h-20" />
          </div>
        </div>
      </section>

      {/* Contacto */}
      <section id="contacto" className="scroll-mt-24 bg-cafe py-24 text-crema">
        <div className="mx-auto grid max-w-6xl gap-12 px-5 md:grid-cols-2">
          <div>
            <p className="mb-2 font-brand text-sm uppercase tracking-[0.2em] text-amarillo">Visítanos</p>
            <h2 className="font-display text-4xl font-semibold md:text-5xl">Te esperamos en Ibarra</h2>
            <ul className="mt-8 space-y-4">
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
              <a href={mapsPlace(s)} target="_blank" rel="noreferrer" className="glass glass-interactive inline-flex h-12 items-center gap-2 rounded-full px-6 font-brand">
                Abrir en Google Maps
              </a>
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
      <footer className="border-t border-line bg-bg py-10">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-5 text-sm text-muted">
          <Logo className="h-12" />
          <p>Proyecto de demostración · VibeThon 2026 · IEEE Computer Society UTN SBC</p>
        </div>
      </footer>
    </div>
  );
}
