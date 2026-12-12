/**
 * Carga de datos de demostración de La Rosinelda.
 *   npm run db:seed          → crea el esquema y carga todo (borra lo anterior)
 *
 * Lee TURSO_DATABASE_URL / TURSO_AUTH_TOKEN (o usa file:local.db) y, si existe
 * BLOB_READ_WRITE_TOKEN, sube las imágenes del catálogo a Vercel Blob.
 * Todos los datos (precios, clientes, teléfonos, RUC, direcciones) son ficticios.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import path from "node:path";
import bcrypt from "bcryptjs";
import { put } from "@vercel/blob";
import { db, run, one, all } from "../src/lib/db";
import { createSale, paySale } from "../src/lib/sales";
import type { Session } from "../src/lib/session";
import { scoop, cone, topping, cup } from "./illustrations";

const ROOT = path.resolve(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const ILLU_DIR = path.join(PUBLIC, "media", "ilustraciones");

/* ------------------------------------------------------------------ imágenes */

async function publish(localPath: string, contentType: string): Promise<string> {
  const rel = localPath.replace(PUBLIC, "").replace(/\\/g, "/"); // /media/...
  if (!process.env.BLOB_READ_WRITE_TOKEN) return rel;
  const blob = await put(`rosinelda${rel}`, readFileSync(localPath), {
    access: "public",
    contentType,
    addRandomSuffix: false,
    allowOverwrite: true,
  });
  return blob.url;
}

async function photo(slug: string) {
  return publish(path.join(PUBLIC, "media", "fotos", `${slug}.jpg`), "image/jpeg");
}
async function illustration(name: string, svg: string) {
  mkdirSync(ILLU_DIR, { recursive: true });
  const file = path.join(ILLU_DIR, `${name}.svg`);
  writeFileSync(file, svg);
  return publish(file, "image/svg+xml");
}
function video(slug: string): string | null {
  return existsSync(path.join(PUBLIC, "media", "videos", `${slug}.mp4`)) ? `/media/videos/${slug}.mp4` : null;
}

/* --------------------------------------------------------------- utilidades */

/** Genera una cédula ecuatoriana ficticia con dígito verificador válido. */
function fakeCedula(prov: number, seq: number): string {
  const base = String(prov).padStart(2, "0") + "1" + String(seq).padStart(6, "0");
  const coef = [2, 1, 2, 1, 2, 1, 2, 1, 2];
  const sum = coef.reduce((a, k, i) => {
    let v = Number(base[i]) * k;
    if (v > 9) v -= 9;
    return a + v;
  }, 0);
  return base + String((10 - (sum % 10)) % 10);
}

let rng = 1988;
function rand() {
  rng = (rng * 1103515245 + 12345) % 2147483648;
  return rng / 2147483648;
}
const pick = <T,>(arr: T[]) => arr[Math.floor(rand() * arr.length)];

/* ------------------------------------------------------------------- datos */

const SUPPLIES: [string, "g" | "ml" | "u", number, number, number][] = [
  // nombre, unidad, stock inicial, mínimo, costo de referencia (centavos por kg/l o unidad)
  ["Helado de vainilla", "g", 14000, 3000, 650],
  ["Helado de chocolate", "g", 14000, 3000, 700],
  ["Helado de fresa", "g", 14000, 3000, 680],
  ["Helado de mora", "g", 12000, 2500, 680],
  ["Helado de coco", "g", 10000, 2500, 700],
  ["Helado de maracuyá", "g", 10000, 2500, 690],
  ["Helado de guanábana", "g", 10000, 2500, 720],
  ["Helado de ron pasas", "g", 9000, 2000, 760],
  ["Pulpa de fruta", "g", 9000, 2000, 300],
  ["Cono de galleta", "u", 320, 60, 6],
  ["Cono waffle", "u", 160, 40, 14],
  ["Canasta de galleta", "u", 130, 30, 12],
  ["Vaso para llevar", "u", 420, 80, 5],
  ["Palito de madera", "u", 520, 100, 1],
  ["Cucharita", "u", 1100, 200, 2],
  ["Servilleta", "u", 2400, 300, 1],
  ["Crema chantilly", "g", 7000, 1500, 520],
  ["Salsa de chocolate", "ml", 5000, 1000, 480],
  ["Salsa de mora", "ml", 4000, 900, 420],
  ["Queso rallado", "g", 4000, 900, 780],
  ["Fresas frescas", "g", 9000, 2000, 350],
  ["Durazno en almíbar", "g", 5000, 1000, 400],
  ["Banano", "u", 70, 15, 8],
  ["Frutas picadas mixtas", "g", 8000, 1800, 300],
  ["Barquillo", "u", 360, 60, 4],
  ["Granola", "g", 2500, 500, 600],
  ["Maní picado", "g", 1800, 400, 700],
  ["Gomitas", "g", 1500, 300, 900],
  ["Cereza marrasquino", "u", 240, 50, 6],
  ["Café en grano", "g", 3500, 800, 1600],
  ["Leche entera", "ml", 24000, 5000, 95],
  ["Hielo", "g", 40000, 8000, 10],
  ["Jarabe de sabores", "ml", 3500, 800, 450],
  ["Chocolate en polvo", "g", 2500, 500, 900],
  ["Azúcar", "g", 12000, 2000, 110],
  ["Mezcla para waffle", "g", 6000, 1200, 380],
  ["Mezcla para crepe", "g", 5000, 1000, 360],
  ["Pan de molde", "u", 96, 24, 9],
  ["Jamón", "g", 3500, 800, 900],
  ["Queso de sánduche", "g", 3500, 800, 850],
  ["Lechuga y tomate", "g", 2500, 500, 250],
  ["Papas chips", "g", 2500, 500, 650],
  ["Huevos", "u", 210, 36, 15],
  ["Croissant", "u", 48, 10, 45],
  ["Mantequilla", "g", 2500, 400, 820],
  ["Jugo de naranja", "ml", 9000, 2000, 120],
];

const CATEGORIES: [string, string, string, number][] = [
  ["Copas", "copas", "copa", 1],
  ["Sabores", "sabores", "sabor", 2],
  ["Conos y vasos", "conos", "cono", 3],
  ["Toppings", "toppings", "topping", 4],
  ["Bebidas", "bebidas", "bebida", 5],
  ["Cafetería", "cafeteria", "cafeteria", 6],
  ["Helados de palo", "helados-de-palo", "paleta", 7],
];

type P = {
  cat: string;
  name: string;
  slug: string;
  price: number;
  desc: string;
  recipe: [string, number][];
  img: () => Promise<string>;
  color?: string;
  featured?: boolean;
};

const FLAVORS: [string, string, string][] = [
  ["Vainilla", "#F6E7B8", "Clásica vainilla de leche, suave y cremosa."],
  ["Chocolate", "#7A4A2A", "Chocolate intenso hecho con cacao ecuatoriano."],
  ["Fresa", "#F59AB5", "Fresas frescas de la sierra, 100 % naturales."],
  ["Mora", "#8E1F4F", "Mora andina con su punto ácido."],
  ["Coco", "#F4F1EA", "Coco rallado y leche de coco."],
  ["Maracuyá", "#F5CE3E", "Maracuyá tropical, refrescante."],
  ["Guanábana", "#EDEAD8", "Guanábana cremosa, la favorita de Ibarra."],
  ["Ron pasas", "#C9A27A", "Pasas maceradas, sabor de siempre."],
];

const cupStd: [string, number][] = [["Cucharita", 1], ["Servilleta", 1]];

const PRODUCTS: P[] = [
  // Copas (con fotografía real del local)
  { cat: "copas", name: "Copa Rosinelda", slug: "copa-rosinelda", price: 475, featured: true, img: () => photo("copa-rosinelda"),
    desc: "La copa de la casa: fresa, chocolate y vainilla con fresas, durazno, salsa de mora y crema.",
    recipe: [["Helado de fresa", 90], ["Helado de chocolate", 90], ["Helado de vainilla", 90], ["Fresas frescas", 60], ["Durazno en almíbar", 40], ["Salsa de mora", 25], ["Crema chantilly", 30], ["Cereza marrasquino", 1], ...cupStd] },
  { cat: "copas", name: "Copa Tropical", slug: "copa-tropical", price: 450, featured: true, img: () => photo("copa-tropical"),
    desc: "Maracuyá y coco sobre frutas tropicales picadas, barquillos y crema.",
    recipe: [["Helado de maracuyá", 90], ["Helado de coco", 90], ["Frutas picadas mixtas", 120], ["Crema chantilly", 30], ["Barquillo", 2], ["Salsa de mora", 20], ...cupStd] },
  { cat: "copas", name: "Copa Amor", slug: "copa-amor", price: 425, featured: true, img: () => photo("copa-amor"),
    desc: "Fresa y chocolate con fresas frescas, salsa de chocolate y barquillos.",
    recipe: [["Helado de fresa", 90], ["Helado de chocolate", 90], ["Fresas frescas", 80], ["Salsa de chocolate", 20], ["Crema chantilly", 30], ["Barquillo", 2], ...cupStd] },
  { cat: "copas", name: "Copa Mix", slug: "copa-mix", price: 425, img: () => photo("copa-mix"),
    desc: "Mora y vainilla con queso rallado, crema y fresas.",
    recipe: [["Helado de mora", 90], ["Helado de vainilla", 90], ["Queso rallado", 25], ["Crema chantilly", 30], ["Fresas frescas", 40], ["Barquillo", 1], ...cupStd] },
  { cat: "copas", name: "Copa Payaso", slug: "copa-payaso", price: 350, img: () => photo("copa-payaso"),
    desc: "La preferida de los niños: chocolate y vainilla con sombrero de cono y gomitas.",
    recipe: [["Helado de chocolate", 90], ["Helado de vainilla", 90], ["Cono de galleta", 1], ["Gomitas", 15], ["Barquillo", 2], ["Salsa de chocolate", 20], ...cupStd] },
  { cat: "copas", name: "Copa Frisky", slug: "copa-frisky", price: 400, img: () => photo("copa-frisky"),
    desc: "Fresa y vainilla con fresas, queso rallado y salsa de mora.",
    recipe: [["Helado de fresa", 90], ["Helado de vainilla", 90], ["Fresas frescas", 60], ["Queso rallado", 20], ["Salsa de mora", 20], ...cupStd] },
  { cat: "copas", name: "Banana Split", slug: "banana-split", price: 525, featured: true, img: () => photo("banana-split"),
    desc: "Banano entero con tres bolas, queso rallado, salsa de mora y crema.",
    recipe: [["Banano", 1], ["Helado de chocolate", 90], ["Helado de vainilla", 90], ["Helado de fresa", 90], ["Queso rallado", 25], ["Salsa de mora", 20], ["Crema chantilly", 30], ["Fresas frescas", 30], ...cupStd] },
  { cat: "copas", name: "Fresas con crema", slug: "fresas-con-crema", price: 375, img: () => photo("fresas-con-crema"),
    desc: "Fresas frescas con crema batida y queso rallado.",
    recipe: [["Fresas frescas", 150], ["Crema chantilly", 60], ["Queso rallado", 20], ...cupStd] },
  { cat: "copas", name: "Duraznos con crema", slug: "duraznos-con-crema", price: 375, img: () => photo("duraznos-con-crema"),
    desc: "Duraznos en almíbar con crema y una fresa.",
    recipe: [["Durazno en almíbar", 150], ["Crema chantilly", 60], ["Fresas frescas", 20], ...cupStd] },
  { cat: "copas", name: "Ensalada de frutas", slug: "ensalada-de-frutas", price: 395, img: () => photo("ensalada-de-frutas"),
    desc: "Frutas de temporada con helado, crema, fresas y queso rallado.",
    recipe: [["Frutas picadas mixtas", 250], ["Fresas frescas", 60], ["Queso rallado", 25], ["Crema chantilly", 40], ["Helado de vainilla", 90], ...cupStd] },

  // Helados de palo
  { cat: "helados-de-palo", name: "Heladito de palo de frutas", slug: "helados-de-palo", price: 125, img: () => photo("helados-de-palo"),
    desc: "Paleta artesanal de pulpa natural: mora, naranjilla o coco.",
    recipe: [["Pulpa de fruta", 90], ["Azúcar", 10], ["Palito de madera", 1]] },

  // Bebidas
  { cat: "bebidas", name: "Frozen de sabores", slug: "frozen-de-sabores", price: 350, featured: true, img: () => photo("frozen-de-sabores"),
    desc: "Batido helado con crema y salsa de chocolate.",
    recipe: [["Helado de vainilla", 120], ["Leche entera", 150], ["Hielo", 100], ["Crema chantilly", 30], ["Salsa de chocolate", 15]] },
  { cat: "bebidas", name: "Granizado de sabores", slug: "granizado-de-sabores", price: 250, img: () => photo("granizado-de-sabores"),
    desc: "Hielo raspado con jarabe de colores.",
    recipe: [["Hielo", 300], ["Jarabe de sabores", 40]] },
  { cat: "bebidas", name: "Granizado natural", slug: "granizado-natural", price: 295, img: () => photo("granizado-natural"),
    desc: "Hielo raspado con pulpa natural de fruta y fresas.",
    recipe: [["Hielo", 250], ["Pulpa de fruta", 120], ["Fresas frescas", 30], ["Leche entera", 50]] },
  { cat: "bebidas", name: "Affogato", slug: "affogato", price: 295, img: () => photo("affogato"),
    desc: "Espresso caliente sobre una bola de vainilla.",
    recipe: [["Café en grano", 18], ["Helado de vainilla", 90]] },
  { cat: "bebidas", name: "Latte frío", slug: "latte-frio", price: 275, img: () => photo("latte-frio"),
    desc: "Espresso doble con leche fría y hielo.",
    recipe: [["Café en grano", 18], ["Leche entera", 200], ["Hielo", 100], ["Azúcar", 10]] },
  { cat: "bebidas", name: "Mocaccino", slug: "mocaccino", price: 295, img: () => photo("mocaccino"),
    desc: "Café, chocolate y leche espumada con crema.",
    recipe: [["Café en grano", 18], ["Leche entera", 180], ["Chocolate en polvo", 20], ["Crema chantilly", 25]] },
  { cat: "bebidas", name: "Café americano", slug: "cafe-americano", price: 150, img: () => illustration("cafe-americano", cup("cafe")),
    desc: "Café de altura recién molido.",
    recipe: [["Café en grano", 18], ["Azúcar", 10]] },
  { cat: "bebidas", name: "Jugo natural", slug: "jugo-natural", price: 225, img: () => illustration("jugo-natural", cup("jugo")),
    desc: "Jugo de fruta natural del día.",
    recipe: [["Pulpa de fruta", 150], ["Azúcar", 15], ["Hielo", 100]] },

  // Cafetería
  { cat: "cafeteria", name: "Sánduche club", slug: "sanduches", price: 375, img: () => photo("sanduches"),
    desc: "Triple de jamón y queso con vegetales y chips.",
    recipe: [["Pan de molde", 3], ["Jamón", 60], ["Queso de sánduche", 40], ["Lechuga y tomate", 30], ["Papas chips", 40], ["Servilleta", 1]] },
  { cat: "cafeteria", name: "Crepes con helado", slug: "crepes", price: 425, featured: true, img: () => photo("crepes"),
    desc: "Crepe con fresas, salsa de chocolate y bola de vainilla.",
    recipe: [["Mezcla para crepe", 120], ["Helado de vainilla", 90], ["Fresas frescas", 60], ["Salsa de chocolate", 20], ["Crema chantilly", 20], ["Servilleta", 1]] },
  { cat: "cafeteria", name: "Waffles Rosinelda", slug: "waffles", price: 450, featured: true, img: () => photo("waffles"),
    desc: "Waffle crujiente con helado, banano, fresas y nueces.",
    recipe: [["Mezcla para waffle", 150], ["Helado de vainilla", 90], ["Fresas frescas", 50], ["Banano", 1], ["Salsa de chocolate", 20], ["Mantequilla", 10], ["Servilleta", 1]] },
  { cat: "cafeteria", name: "Desayuno Rosinelda", slug: "desayuno", price: 495, img: () => photo("desayuno"),
    desc: "Huevos revueltos, croissant, jugo de naranja y café.",
    recipe: [["Huevos", 2], ["Croissant", 1], ["Mantequilla", 10], ["Jugo de naranja", 250], ["Café en grano", 15], ["Leche entera", 50], ["Servilleta", 1]] },

  // Sabores por bola
  ...FLAVORS.map(([name, color, desc]): P => ({
    cat: "sabores", name: `Bola de ${name.toLowerCase()}`, slug: `bola-${name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "-")}`,
    price: 100, desc, color, img: () => illustration(`sabor-${name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\s+/g, "-")}`, scoop(color)),
    recipe: [[`Helado de ${name.toLowerCase()}`, 90]],
  })),

  // Conos y vasos
  { cat: "conos", name: "Cono de galleta", slug: "cono-galleta", price: 50, img: () => illustration("cono-galleta", cone("galleta")), desc: "Cono clásico crocante.", recipe: [["Cono de galleta", 1], ["Servilleta", 1]] },
  { cat: "conos", name: "Cono waffle", slug: "cono-waffle", price: 90, img: () => illustration("cono-waffle", cone("waffle")), desc: "Cono grande de waffle horneado.", recipe: [["Cono waffle", 1], ["Servilleta", 1]] },
  { cat: "conos", name: "Canasta de galleta", slug: "canasta", price: 75, img: () => illustration("canasta", cone("canasta")), desc: "Canastita comestible para dos o tres bolas.", recipe: [["Canasta de galleta", 1], ["Cucharita", 1]] },
  { cat: "conos", name: "Vaso para llevar", slug: "vaso", price: 40, img: () => illustration("vaso", cone("vaso")), desc: "Vaso térmico con cucharita.", recipe: [["Vaso para llevar", 1], ["Cucharita", 1]] },

  // Toppings
  { cat: "toppings", name: "Crema chantilly", slug: "top-chantilly", price: 50, img: () => illustration("top-chantilly", topping("chantilly")), desc: "Crema batida de la casa.", recipe: [["Crema chantilly", 30]] },
  { cat: "toppings", name: "Salsa de chocolate", slug: "top-chocolate", price: 40, img: () => illustration("top-chocolate", topping("chocolate")), desc: "Salsa tibia de chocolate.", recipe: [["Salsa de chocolate", 20]] },
  { cat: "toppings", name: "Salsa de mora", slug: "top-mora", price: 40, img: () => illustration("top-mora", topping("mora")), desc: "Mermelada casera de mora.", recipe: [["Salsa de mora", 20]] },
  { cat: "toppings", name: "Queso rallado", slug: "top-queso", price: 50, img: () => illustration("top-queso", topping("queso")), desc: "El toque ibarreño.", recipe: [["Queso rallado", 25]] },
  { cat: "toppings", name: "Fresas frescas", slug: "top-fresas", price: 75, img: () => illustration("top-fresas", topping("fresas")), desc: "Fresas picadas.", recipe: [["Fresas frescas", 50]] },
  { cat: "toppings", name: "Barquillo", slug: "top-barquillo", price: 30, img: () => illustration("top-barquillo", topping("barquillo")), desc: "Barquillo crocante.", recipe: [["Barquillo", 1]] },
  { cat: "toppings", name: "Granola", slug: "top-granola", price: 40, img: () => illustration("top-granola", topping("granola")), desc: "Granola tostada con miel.", recipe: [["Granola", 20]] },
  { cat: "toppings", name: "Maní picado", slug: "top-mani", price: 40, img: () => illustration("top-mani", topping("mani")), desc: "Maní tostado.", recipe: [["Maní picado", 15]] },
  { cat: "toppings", name: "Gomitas", slug: "top-gomitas", price: 40, img: () => illustration("top-gomitas", topping("gomitas")), desc: "Gomitas de colores.", recipe: [["Gomitas", 20]] },
  { cat: "toppings", name: "Cereza", slug: "top-cereza", price: 25, img: () => illustration("top-cereza", topping("cereza")), desc: "Cereza marrasquino.", recipe: [["Cereza marrasquino", 1]] },
];

const SETTINGS: Record<string, string> = {
  iva_rate_bp: "1500",
  store_name: "Heladería Rosinelda",
  store_legal_name: "Rosinelda Heladería Cafetería S.A.S. (demo)",
  store_ruc: "1091999988001",
  store_tagline: "El placer de saborear",
  // Datos públicos del local (Visit Ibarra, Tripadvisor y su página de Facebook, consultados en dic. 2026)
  store_address: "Bartolomé García 345 y Av. Teodoro Gómez de la Torre, sector Yacucalle, Ibarra, Imbabura",
  store_city: "Ibarra",
  store_region: "Imbabura",
  store_postal: "100150",
  store_lat: "0.342893",
  store_lng: "-78.12089",
  store_phone: "(06) 264 0108",
  store_whatsapp: "+593 99 257 9079",
  store_email: "",
  store_hours: "Lunes a domingo · 09:00 a 19:45",
  store_open: "09:00",
  store_close: "19:45",
  store_instagram: "",
  store_facebook: "rosineldaec",
  store_since: "1988",
  invoice_establishment: "001",
  invoice_point: "001",
  about_text:
    "Desde 1988, en el sector Yacucalle de Ibarra, preparamos helados, jugos y postres 100 % naturales con frutas del Ecuador. Somos heladería, frutería y cafetería: más de 50 productos, de las copas y los helados de fruta a los antojos tradicionales como humitas, quimbolitos, tamales y quesadillas para acompañar el café.",
};

/* ---------------------------------------------------------------- ejecución */

async function main() {
  // Protección: la carga borra y recrea todas las tablas. Contra Turso solo con el comando explícito.
  if (process.env.TURSO_DATABASE_URL && !process.argv.includes("--confirmar-produccion")) {
    console.error("✗ Esto borraría la base de PRODUCCIÓN en Turso. Si de verdad quieres hacerlo, usa: npm run db:seed:prod");
    process.exit(1);
  }
  const c = db();
  console.log("→ Base:", process.env.TURSO_DATABASE_URL ?? "file:local.db");
  console.log("→ Imágenes:", process.env.BLOB_READ_WRITE_TOKEN ? "Vercel Blob" : "carpeta /public (sin BLOB_READ_WRITE_TOKEN)");

  const drop = [
    "inventory_movements", "invoices", "payments", "sale_items", "sales", "promotions",
    "recipe_items", "products", "categories", "supplies", "customers", "users", "settings",
  ];
  await c.execute("PRAGMA foreign_keys = OFF");
  for (const t of drop) await c.execute(`DROP TABLE IF EXISTS ${t}`);
  await c.execute("PRAGMA foreign_keys = ON");
  await c.executeMultiple(readFileSync(path.join(ROOT, "db", "schema.sql"), "utf8"));
  console.log("✓ Esquema creado");

  for (const [k, v] of Object.entries(SETTINGS)) await run("INSERT INTO settings (key, value) VALUES (?, ?)", [k, v]);

  const users = [
    ["admin", "Valeria Andrade (admin)", "Rosinelda2026!", "admin"],
    ["cajero", "Mateo Guerrero (caja)", "Caja2026!", "cajero"],
  ];
  for (const [u, n, p, r] of users) await run("INSERT INTO users (username, name, password_hash, role) VALUES (?, ?, ?, ?)", [u, n, bcrypt.hashSync(p, 10), r]);
  const admin = (await one<{ id: number }>("SELECT id FROM users WHERE username = 'admin'"))!.id;
  const cashier = (await one<{ id: number }>("SELECT id FROM users WHERE username = 'cajero'"))!.id;
  console.log("✓ Usuarios");

  for (const [name, unit, stock, min, cost] of SUPPLIES) {
    const r = await run("INSERT INTO supplies (name, unit, stock, min_stock, cost_cents) VALUES (?, ?, ?, ?, ?)", [name, unit, stock, min, cost]);
    await run(
      "INSERT INTO inventory_movements (supply_id, type, quantity, stock_after, note, user_id, created_at) VALUES (?, 'ingreso', ?, ?, 'Inventario inicial', ?, datetime('now', '-8 days'))",
      [r.lastId, stock, stock, admin],
    );
  }
  const supplyId = new Map((await all<{ id: number; name: string }>("SELECT id, name FROM supplies")).map((s) => [s.name, Number(s.id)]));
  console.log("✓ Insumos:", SUPPLIES.length);

  for (const [name, slug, kind, order] of CATEGORIES) await run("INSERT INTO categories (name, slug, kind, sort_order) VALUES (?, ?, ?, ?)", [name, slug, kind, order]);
  const catId = new Map((await all<{ id: number; slug: string }>("SELECT id, slug FROM categories")).map((x) => [x.slug, Number(x.id)]));

  for (const p of PRODUCTS) {
    const image = await p.img();
    const r = await run(
      "INSERT INTO products (category_id, name, slug, description, price_cents, image_url, video_url, color, featured) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
      [catId.get(p.cat)!, p.name, p.slug, p.desc, p.price, image, video(p.slug), p.color ?? null, p.featured ? 1 : 0],
    );
    for (const [sup, q] of p.recipe) {
      const sid = supplyId.get(sup);
      if (!sid) throw new Error(`Insumo desconocido en receta de ${p.name}: ${sup}`);
      await run("INSERT INTO recipe_items (product_id, supply_id, quantity) VALUES (?, ?, ?)", [r.lastId, sid, q]);
    }
  }
  const productId = new Map((await all<{ id: number; slug: string }>("SELECT id, slug FROM products")).map((x) => [x.slug, Number(x.id)]));
  console.log("✓ Productos y recetas:", PRODUCTS.length);

  // Promociones
  const promoImg = async (slug: string) => (await one<{ image_url: string }>("SELECT image_url FROM products WHERE slug = ?", [slug]))!.image_url;
  const promos = [
    ["Martes de Banana Split", "Todos los martes la Banana Split tiene 20 % de descuento.", "20 % menos", "banana-split", 20],
    ["Copa Amor para compartir", "Celebra con la Copa Amor y llévate 15 % de descuento.", "15 % menos", "copa-amor", 15],
    ["Desayuno completo", "Huevos, croissant, jugo de naranja y café de altura desde las 09:00.", "Hasta las 11:00", "desayuno", 0],
  ] as const;
  for (const [title, desc, badge, slug, pct] of promos) {
    await run(
      "INSERT INTO promotions (title, description, badge, product_id, discount_percent, image_url, starts_on, ends_on) VALUES (?, ?, ?, ?, ?, ?, date('now', '-10 days'), date('now', '+60 days'))",
      [title, desc, badge, productId.get(slug)!, pct, await promoImg(slug)],
    );
  }
  console.log("✓ Promociones");

  // Clientes (ficticios, cédulas con dígito verificador válido)
  await run("INSERT INTO customers (id_type, id_number, name) VALUES ('consumidor_final', '9999999999999', 'Consumidor final')");
  const people = [
    ["Ana Lucía Pozo", "ana.pozo@correo.demo", "0991000001", "Av. Mariano Acosta, Ibarra"],
    ["Carlos Benítez", "carlos.b@correo.demo", "0991000002", "Calle Sucre 4-12, Ibarra"],
    ["María José Cevallos", "mjcevallos@correo.demo", "0991000003", "Yacucalle, Ibarra"],
    ["Diego Almeida", "dalmeida@correo.demo", "0991000004", "La Victoria, Ibarra"],
    ["Fernanda Yépez", "fer.yepez@correo.demo", "0991000005", "Atuntaqui, Imbabura"],
  ];
  const customers: { idNumber: string; name: string }[] = [];
  for (let i = 0; i < people.length; i++) {
    const [name, email, phone, address] = people[i];
    const ced = fakeCedula(10, 400100 + i * 17);
    customers.push({ idNumber: ced, name });
    await run("INSERT INTO customers (id_type, id_number, name, email, phone, address) VALUES ('cedula', ?, ?, ?, ?, ?)", [ced, name, email, phone, address]);
  }
  await run(
    "INSERT INTO customers (id_type, id_number, name, email, address) VALUES ('ruc', '1091888877001', 'Eventos Yahuarcocha Cía. Ltda. (demo)', 'compras@yahuarcocha.demo', 'Av. El Retorno, Ibarra')",
  );
  console.log("✓ Clientes");

  // Historial de ventas de los últimos 7 días, generado con el mismo flujo de la app
  const sessions: Session[] = [
    { uid: cashier, name: "Mateo Guerrero (caja)", username: "cajero", role: "cajero" },
    { uid: admin, name: "Valeria Andrade (admin)", username: "admin", role: "admin" },
  ];
  const sellable = ["copa-rosinelda", "copa-tropical", "copa-amor", "copa-mix", "copa-payaso", "copa-frisky", "banana-split", "fresas-con-crema",
    "frozen-de-sabores", "granizado-natural", "latte-frio", "mocaccino", "affogato", "cafe-americano", "waffles", "crepes", "sanduches",
    "helados-de-palo", "jugo-natural", "desayuno"];
  const flavorSlugs = PRODUCTS.filter((p) => p.cat === "sabores").map((p) => p.slug);
  const flavorWeights = ["bola-fresa", "bola-fresa", "bola-mora", "bola-mora", "bola-mora", "bola-chocolate", "bola-chocolate", "bola-guanabana", ...flavorSlugs];
  const bases = ["cono-galleta", "cono-galleta", "cono-waffle", "canasta", "vaso"];
  const tops = ["top-chantilly", "top-chocolate", "top-queso", "top-fresas", "top-barquillo"];
  let count = 0;
  let rejected = 0;
  const local = new Date(Date.now() - 5 * 3600 * 1000);
  // Minutos desde la apertura (09:00 hora local) hasta ahora: las ventas de hoy caen en horario de atención
  const elapsedToday = Math.max(1, Math.min(local.getUTCHours() * 60 + local.getUTCMinutes() - 9 * 60, 11 * 60));
  for (let day = 6; day >= 0; day--) {
    const n = day === 0 ? 9 : 7 + Math.floor(rand() * 6);
    for (let k = 0; k < n; k++) {
      const items: { productId: number; quantity: number; groupLabel?: string }[] = [];
      const lines = 1 + Math.floor(rand() * 3);
      for (let l = 0; l < lines; l++) items.push({ productId: productId.get(pick(sellable))!, quantity: 1 + (rand() < 0.25 ? 1 : 0) });
      if (rand() < 0.55) {
        const label = "Helado armado 1";
        items.push({ productId: productId.get(pick(bases))!, quantity: 1, groupLabel: label });
        const scoops = 1 + Math.floor(rand() * 3);
        for (let s = 0; s < scoops; s++) items.push({ productId: productId.get(pick(flavorWeights))!, quantity: 1, groupLabel: label });
        if (rand() < 0.6) items.push({ productId: productId.get(pick(tops))!, quantity: 1, groupLabel: label });
      }
      const useCustomer = rand() < 0.35;
      const cust = useCustomer ? pick(customers) : null;
      const user = pick(sessions);
      const sale = await createSale(
        { items, customer: cust ? { idType: "cedula", idNumber: cust.idNumber } : null, discount: rand() < 0.1 ? { type: "percent", value: 10 } : null, discountNote: null },
        user,
      );
      const r = rand();
      if (r < 0.08) {
        await paySale(sale.saleId, { method: "tarjeta", cardNumber: "4000000000000002" }, user);
        rejected++;
      }
      const method = r < 0.5 ? "efectivo" : r < 0.8 ? "tarjeta" : "transferencia";
      const received = Math.ceil(sale.total / 500) * 500;
      await paySale(
        sale.saleId,
        method === "efectivo"
          ? { method, receivedCents: received }
          : method === "tarjeta"
            ? { method, cardNumber: "4111111111111111" }
            : { method, reference: `TRX${String(100000 + count * 7919).slice(-6)}${day}` },
        user,
      );
      // Fecha retroactiva (hora local 10:00–20:59, guardada en UTC)
      // Días anteriores: entre 10:00 y 20:59 hora local. Hoy: repartidas desde las 09:00 hasta la hora actual
      // (si todavía no abre, en los últimos minutos).
      const when =
        day === 0
          ? `datetime('now', '-${Math.floor(rand() * elapsedToday)} minutes')`
          : `datetime(date('now', '-5 hours', '-${day} days'), '+${10 + Math.floor(rand() * 11) + 5} hours', '+${Math.floor(rand() * 60)} minutes')`;
      const today = day === 0;
      const kitchen = today ? (k >= n - 2 ? "en_preparacion" : k >= n - 3 ? "listo" : "entregado") : "entregado";
      await c.execute({ sql: `UPDATE sales SET created_at = ${when}, paid_at = ${when}, kitchen_status = ? WHERE id = ?`, args: [kitchen, sale.saleId] });
      for (const t of ["payments", "invoices", "inventory_movements"]) {
        await c.execute({ sql: `UPDATE ${t} SET created_at = ${when} WHERE sale_id = ?`, args: [sale.saleId] });
      }
      count++;
    }
  }
  console.log(`✓ Ventas de demostración: ${count} (con ${rejected} intentos de tarjeta rechazados)`);

  // Una factura anulada para demostrar la devolución de stock
  const { voidInvoice } = await import("../src/lib/sales");
  const lastInv = await one<{ id: number }>("SELECT id FROM invoices ORDER BY number DESC LIMIT 1 OFFSET 3");
  if (lastInv) await voidInvoice(Number(lastInv.id), "Cliente desistió del pedido (demo)", sessions[1]);

  // Mermas para que haya insumos con stock bajo en la demo
  const low: [string, number][] = [["Gomitas", 220], ["Cereza marrasquino", 35], ["Croissant", 6], ["Banano", 12]];
  for (const [name, target] of low) {
    const s = await one<{ id: number; stock: number }>("SELECT id, stock FROM supplies WHERE name = ?", [name]);
    const q = Number(s!.stock) - target;
    if (q <= 0) continue;
    await run("UPDATE supplies SET stock = stock - ? WHERE id = ?", [q, s!.id]);
    await run(
      "INSERT INTO inventory_movements (supply_id, type, quantity, stock_after, note, user_id) VALUES (?, 'ajuste', ?, (SELECT stock FROM supplies WHERE id = ?), 'Merma por vencimiento (demo)', ?)",
      [s!.id, -q, s!.id, admin],
    );
  }
  // Dejar a Ana con 9 puntos para demostrar el canje en la siguiente compra
  await run("UPDATE customers SET points = 9 WHERE id_number = ?", [customers[0].idNumber]);
  console.log("✓ Mermas y puntos de demo");
  console.log("\nCredenciales:\n  admin / Rosinelda2026!\n  cajero / Caja2026!");
  console.log(`Cliente con 9 puntos: ${customers[0].name} · cédula ${customers[0].idNumber}`);
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e);
    process.exit(1);
  },
);
