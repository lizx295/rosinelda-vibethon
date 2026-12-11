import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Almendra, Fraunces, Source_Sans_3 } from "next/font/google";
import "./globals.css";

const myriad = localFont({ src: "./fonts/MyriadPro-Bold.otf", variable: "--font-myriad", weight: "700", display: "swap" });
const body = Source_Sans_3({ subsets: ["latin"], variable: "--font-body", display: "swap" });
const display = Fraunces({ subsets: ["latin"], variable: "--font-display-serif", display: "swap", axes: ["SOFT", "WONK"] });
const logo = Almendra({ subsets: ["latin"], weight: ["400", "700"], variable: "--font-logo-script", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Rosinelda · Heladería, frutería y cafetería en Ibarra", template: "%s · Rosinelda" },
  description: "Helados artesanales 100 % naturales desde 1988 en Ibarra, Imbabura. Copas, waffles, crepes, café y más.",
  icons: { icon: "/icon.svg" },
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
