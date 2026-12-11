import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Sin Cache Components ni Partial Prefetching (experimentales): todo se lee en vivo de Turso
  // y evitamos errores "Connection closed" en la navegación del panel.
  cacheComponents: false,
  // Oculta el indicador flotante de Next.js (solo aparece en desarrollo)
  devIndicators: false,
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
