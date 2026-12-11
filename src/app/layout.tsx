import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Almendra, Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";
import { siteUrl } from "@/lib/site";

const myriad = localFont({ src: "./fonts/MyriadPro-Bold.otf", variable: "--font-myriad", weight: "700", display: "swap" });
const body = Source_Sans_3({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display-serif", display: "swap", axes: ["SOFT", "WONK"] });
const logo = Almendra({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-logo-script", display: "swap" });

const url = siteUrl();
const description =
  "Heladería, frutería y cafetería en Ibarra desde 1988. Helados, copas, jugos y postres 100 % naturales con frutas del Ecuador, en Bartolomé García y Av. Teodoro Gómez (Yacucalle). Abierto todos los días de 09:00 a 19:45.";

export const metadata: Metadata = {
  metadataBase: new URL(url),
  title: { default: "Rosinelda · Heladería, frutería y cafetería en Ibarra desde 1988", template: "%s · Rosinelda" },
  description,
  applicationName: "Rosinelda",
  keywords: [
    "Rosinelda", "heladería en Ibarra", "helados Ibarra", "cafetería Ibarra", "frutería Ibarra", "helados naturales",
    "copas de helado", "jugos naturales", "Yacucalle", "Imbabura", "Ecuador", "postres Ibarra",
  ],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "es_EC",
    url: "/",
    siteName: "Rosinelda",
    title: "Rosinelda · El placer de saborear",
    description,
    images: [{ url: "/media/fotos/copa-rosinelda.jpg", width: 1200, alt: "Copa Rosinelda, helado con frutas y crema" }],
  },
  twitter: { card: "summary_large_image", title: "Rosinelda · Heladería en Ibarra", description, images: ["/media/fotos/copa-rosinelda.jpg"] },
  robots: { index: true, follow: true },
  category: "food",
  icons: { icon: "/icon.svg" },
  other: { "geo.region": "EC-I", "geo.placename": "Ibarra", "geo.position": "0.342893;-78.12089", ICBM: "0.342893, -78.12089" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fff6ec" },
    { media: "(prefers-color-scheme: dark)", color: "#1b110b" },
  ],
};

// Aplica el tema guardado antes de pintar para evitar parpadeos
const themeScript = `try{var t=localStorage.getItem('theme');if(!t)t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es-EC" suppressHydrationWarning className={`${myriad.variable} ${body.variable} ${display.variable} ${logo.variable}`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-dvh font-sans">{children}</body>
    </html>
  );
}
