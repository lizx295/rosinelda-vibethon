import { handle } from "@/lib/api";
import { activePromotions, flavorOfTheDay, listProducts, publicSettings } from "@/lib/queries";

/** API pública (sin sesión) que alimenta el sitio promocional. */
export const revalidate = 300;

export const GET = handle(async () => {
  const [products, promotions, flavor, settings] = await Promise.all([listProducts({ onlyActive: true }), activePromotions(), flavorOfTheDay(), publicSettings()]);
  return {
    products: products.map(({ available, ...p }) => ({ ...p, sold_out: available !== null && available < 1 })),
    promotions,
    flavor,
    settings,
  };
});
