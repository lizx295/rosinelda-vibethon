import type { NextConfig } from "next";

const year = "public, max-age=31536000, immutable";
const week = "public, max-age=604800, stale-while-revalidate=2592000";

const nextConfig: NextConfig = {
  // Todo se lee en vivo de Turso; el sitio público usa ISR (revalidate) y revalidación a demanda.
  cacheComponents: false,
  // Oculta el indicador flotante de Next.js (solo aparece en desarrollo)
  devIndicators: false,
  experimental: {
    // En desarrollo, React manda su información de depuración por un canal aparte.
    // Si ese canal llega desfasado, la navegación del panel falla con
    // "chunk.reason.enqueueModel is not a function". Producción no usa este canal.
    reactDebugChannel: false,
  },
  images: {
    // Fotos de producto en Vercel Blob: se sirven redimensionadas y en AVIF/WebP desde el caché de Vercel
    remotePatterns: [{ protocol: "https", hostname: "*.public.blob.vercel-storage.com" }],
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 2678400, // 31 días
    deviceSizes: [360, 480, 640, 768, 1024, 1280, 1600],
    imageSizes: [44, 48, 56, 64, 80, 96, 128, 160, 256, 384],
  },
  async headers() {
    return [
      // Videos y artes con nombre fijo por versión: caché de un año en el navegador y la CDN
      { source: "/media/videos/:path*", headers: [{ key: "Cache-Control", value: year }] },
      { source: "/media/artes/:path*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/media/fotos/:path*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/media/ilustraciones/:path*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/(icon.svg|logo-rosinelda.svg|logo-rosinelda-circular.svg)", headers: [{ key: "Cache-Control", value: week }] },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
