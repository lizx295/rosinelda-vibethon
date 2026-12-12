import type { IconName } from "@/components/Icon";

/** Cada sección del panel tiene su "sabor": un color propio para el menú, la barra y el título. */
export const SECTIONS: { href: string; label: string; icon: IconName; color: string; flavor: string; admin?: boolean }[] = [
  { href: "/app", label: "Panel", icon: "chart", color: "#e81f76", flavor: "Fresa" },
  { href: "/app/pos", label: "Punto de venta", icon: "pos", color: "#f5b72a", flavor: "Maracuyá" },
  { href: "/app/cocina", label: "Cocina", icon: "chef", color: "#ff8c42", flavor: "Mango" },
  { href: "/app/ventas", label: "Ventas", icon: "layers", color: "#3aa6cf", flavor: "Chicle" },
  { href: "/app/facturas", label: "Facturas", icon: "receipt", color: "#b07a4a", flavor: "Café" },
  { href: "/app/catalogo", label: "Catálogo", icon: "icecream", color: "#2bb39a", flavor: "Menta" },
  { href: "/app/inventario", label: "Inventario", icon: "box", color: "#8e6bd1", flavor: "Mora" },
  { href: "/app/clientes", label: "Clientes", icon: "users", color: "#ef5a5a", flavor: "Frutilla" },
  { href: "/app/promociones", label: "Promociones", icon: "tag", color: "#d6338a", flavor: "Frambuesa", admin: true },
  { href: "/app/ajustes", label: "Ajustes", icon: "settings", color: "#8a7362", flavor: "Vainilla", admin: true },
];

export function sectionFor(pathname: string) {
  return [...SECTIONS].reverse().find((s) => (s.href === "/app" ? pathname === "/app" : pathname.startsWith(s.href))) ?? SECTIONS[0];
}
