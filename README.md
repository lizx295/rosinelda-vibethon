# Rosinelda · Gestión y sitio promocional

**VibeThon 2026 · Reto Rosinelda** · IEEE Computer Society UTN SBC

Aplicación web única, responsiva para celular y computador, para **Rosinelda**, heladería, frutería y cafetería de Ibarra (Imbabura) desde 1988. Cumple dos funciones:

- **Gestión** (`/app`): vender, cobrar, facturar y controlar el inventario, con dos roles.
- **Promoción** (`/`): sitio público sin inicio de sesión con el local, el menú, las promociones y el contacto.

Todo funciona contra la base de datos en **Turso**. No hay datos escritos en el código ni pantallas simuladas: cada venta, pago, factura y movimiento de stock se guarda y se refleja en el resto de la aplicación.

> **Producción:** https://rosinelda-heladeria.vercel.app
> **Gestión:** https://rosinelda-heladeria.vercel.app/login
> **Repositorio:** https://github.com/lizx295/rosinelda-vibethon
> **Pitch en video (3:05):** https://youtu.be/FBuTM5Hu0yA
>
> Cada commit en `main` se publica solo en Vercel (repositorio conectado).

---

## Credenciales de demostración

| Rol | Usuario | Contraseña | Puede |
|---|---|---|---|
| Administrador | `admin` | `Rosinelda2026!` | Todo: catálogo, precios, inventario, promociones, IVA, anular facturas |
| Cajero | `cajero` | `Caja2026!` | Vender, cobrar y consultar (catálogo e inventario en solo lectura) |

**Datos útiles para probar**

| Qué | Valor |
|---|---|
| Tarjeta aprobada | `4111 1111 1111 1111` (o cualquier número válido por Luhn) |
| Tarjeta rechazada (fondos insuficientes) | `4000 0000 0000 0002` |
| Tarjeta rechazada (vencida) | cualquier número válido que termine en `0069` |
| Transferencia | cualquier referencia de 6 a 20 caracteres; una referencia ya usada se rechaza |
| Cliente con 9 puntos (la próxima compra completa 10 y permite canjear) | cédula `1014001000` · Ana Lucía Pozo |
| Producto con poco stock | Banana Split y Waffles (stock bajo de banano) |

---

## Módulos obligatorios: dónde verlos

| # | Módulo | Dónde | Qué demostrar |
|---|---|---|---|
| 1 | Catálogo | `/app/catalogo` | Crear, editar, desactivar; imagen en Vercel Blob; receta por producto. Un cambio de precio aparece en caja al instante (la caja recarga el catálogo y el servidor siempre recalcula con el precio vigente). |
| 2 | Punto de venta | `/app/pos` | Pedido con cantidades, descuentos (por promoción, en % o en USD) y subtotal, IVA y total al centavo. Constructor de helado paso a paso. |
| 3 | Pago simulado | diálogo «Cobrar» | Efectivo con vuelto, tarjeta aprobada o rechazada, transferencia con referencia. Cada intento queda guardado en `payments`. Un pago rechazado no cierra la venta. |
| 4 | Facturación | `/app/facturas` | Número secuencial único, cliente o «Consumidor final», detalle, IVA, total y forma de pago. Imprimir (con QR de demostración) y anular con motivo; la anulación devuelve el stock. |
| 5 | Inventario | `/app/inventario` | Stock actual y mínimo, ingreso de mercadería, salida automática por venta, alertas, sugerencia de reposición e historial (kardex). Sin stock suficiente no se puede vender. |
| 6 | Panel de gestión | `/app` | Ventas del día, más vendidos, stock bajo, total por forma de pago y gráficos por hora y por sabor. Todo calculado con consultas sobre las ventas registradas. |
| 7 | Acceso por rol | `/login` | Sesión con JWT en cookie `httpOnly`. El cajero no puede editar catálogo, precios ni inventario: lo bloquean la interfaz, el `proxy` y cada ruta de la API (responde 403). |
| 8 | Sitio promocional | `/` | Presentación, catálogo, promociones, «helado del día» y contacto. Lee la base en cada visita: un producto o promoción modificados en el panel aparecen de inmediato. |

**Ideas opcionales implementadas**: SEO local (metadatos, Open Graph, `robots.txt`, `sitemap.xml` y datos estructurados `IceCreamShop` de schema.org con dirección, coordenadas y horario), mapa de Google Maps con «Cómo llegar», videos de producto que se reproducen solos al deslizar en el celular, constructor de helado paso a paso con precio en vivo, punto de venta táctil para tablet, esqueletos de carga y mensajes de error claros, «helado del día» calculado con los sabores más vendidos, factura imprimible con QR de demostración, pantalla de cocina (en preparación, listo, entregado), sugerencia de reposición, programa de puntos (10 compras = helado gratis) y gráficos de ventas por hora y por sabor.

---

## Stack

| Componente | Elección |
|---|---|
| Framework | **Next.js 16** (App Router, Cache Components) + React 19 + TypeScript |
| Estilos | Tailwind CSS 4 con variables de diseño propias (sin plantillas) |
| Base de datos | **Turso** (libSQL) con `@libsql/client`; SQL escrito a mano, sin ORM |
| Backend | Rutas de API de Next.js (`src/app/api/**`) en el mismo proyecto |
| Hosting | **Vercel** |
| Imágenes | **Vercel Blob** (catálogo y promociones) |
| Autenticación | `jose` (JWT HS256) + `bcryptjs` |
| Otros | `qrcode` para el QR de la factura |

La aplicación no consume APIs externas: todos los datos salen del backend propio.

### Identidad visual

- **Vibe Pack**: es la carpeta oficial «Rosinelda» (manual de marca, logotipo, artes, fotos, videos y tipografía). Sus dos elementos obligatorios se ven en toda la aplicación:
  - **Logotipo en SVG**: el del manual de marca. Sus trazos vectoriales se extrajeron del PDF de branding sin redibujarlos (`public/logo-rosinelda.svg`, `public/icon.svg` y `src/components/logo-paths.ts`). En fondos oscuros el nombre pasa a crema para mantener el contraste.
  - **Paleta de 3 colores HEX**: café del logotipo `#5C300D`, rosado del manual y la portada `#E81F76`, y crema de los artes `#FFF6EC`. Viven en tres variables CSS (`--vibe-1`, `--vibe-2`, `--vibe-3`, en `src/app/globals.css`) y de ellas se derivan los temas claro y oscuro. Los demás colores del manual (celeste `#6BC4E8`, amarillo `#F5CE3E`, rojo `#F32735`, azul `#2B5597`) se usan solo en detalles.
  - **Interacción**: modo oscuro con un sol que se transforma en luna y un círculo que revela el nuevo tema desde el botón (View Transitions API). Además: menú lateral animado y contraíble, parallax de frutas en la portada, efecto *liquid glass* y videos de producto al pasar el cursor o deslizar.
- **Tipografías**: *Myriad Pro Bold* (archivo entregado en el Vibe Pack) para títulos de interfaz, botones y cifras; *Source Sans 3* como texto (la alternativa libre más cercana a Myriad Pro Regular, que no venía en la carpeta); *Fraunces* para titulares decorativos. *Harrington*, la fuente del nombre en el logo, no se carga: el logo va en trazos vectoriales.
- Sin emojis: todos los íconos son SVG propios (`src/components/Icon.tsx`).

---

## Mapa de la base de datos

```mermaid
erDiagram
    users ||--o{ sales : "registra"
    users ||--o{ payments : "cobra"
    users ||--o{ inventory_movements : "hace"
    categories ||--o{ products : "agrupa"
    products ||--o{ recipe_items : "receta"
    supplies ||--o{ recipe_items : "insumo"
    products ||--o{ sale_items : "se vende en"
    products ||--o{ promotions : "en promoción"
    customers ||--o{ sales : "compra"
    sales ||--|{ sale_items : "detalle"
    sales ||--o{ payments : "intentos"
    sales ||--o| invoices : "factura"
    payments ||--o| invoices : "pago aprobado"
    supplies ||--o{ inventory_movements : "kardex"
    sales ||--o{ inventory_movements : "salida por venta"
    invoices ||--o{ inventory_movements : "devolución por anulación"

    settings {
        text key PK "iva_rate_bp, datos del local"
    }
    users {
        int id PK
        text username UK
        text role "admin | cajero"
    }
    categories {
        int id PK
        text kind "sabor, cono, copa, topping, bebida, cafeteria, paleta"
    }
    products {
        int id PK
        int category_id FK
        int price_cents
        text image_url
        int active
    }
    supplies {
        int id PK
        text unit "g | ml | u"
        int stock "CHECK >= 0"
        int min_stock
    }
    recipe_items {
        int product_id PK
        int supply_id PK
        int quantity
    }
    customers {
        int id PK
        text id_number UK
        int points
    }
    sales {
        int id PK
        text status "pendiente, pagada, anulada, cancelada"
        int subtotal_cents
        int iva_rate_bp
        int iva_cents
        int total_cents
        text kitchen_status
    }
    sale_items {
        int id PK
        int sale_id FK
        text product_name
        int unit_price_cents
        int quantity
        int line_total_cents
    }
    payments {
        int id PK
        int sale_id FK
        text method
        text status "aprobado | rechazado"
        int change_cents
        text card_last4
    }
    invoices {
        int id PK
        int number UK
        int sale_id UK
        text status "emitida | anulada"
        text void_reason
    }
    inventory_movements {
        int id PK
        int supply_id FK
        text type "ingreso, venta, anulacion, ajuste"
        int quantity
        int stock_after
    }
    promotions {
        int id PK
        int product_id FK
        int discount_percent
        text starts_on
        text ends_on
    }
```

### Por qué se diseñó así

- **Dinero en centavos (`INTEGER`)** y el IVA en puntos básicos (`1500` = 15 %): no hay errores de coma flotante. El cálculo de totales es una sola función (`src/lib/money.ts`) que usan tanto la caja como el servidor, con redondeo *half-up* en enteros.
- **La venta guarda una copia** del nombre y del precio de cada línea (`sale_items`) y la tarifa de IVA usada: si mañana cambia el precio o el IVA, las facturas antiguas no cambian.
- **Pagos separados de la venta**: una venta nace `pendiente` y puede tener varios intentos (`payments`). Un índice único parcial impide dos pagos aprobados para la misma venta.
- **Factura 1 a 1 con la venta** (`sale_id UNIQUE`) y `number UNIQUE`: los números no se repiten. El siguiente número se calcula dentro de la misma transacción de escritura.
- **Recetas como tabla puente** (`recipe_items`): cada producto declara qué insumos consume. El stock vendible de un producto se calcula como `MIN(stock / cantidad)` de su receta.
- **Kardex** (`inventory_movements`) con el saldo después de cada movimiento: el stock de un insumo siempre es igual a la suma de sus movimientos. El script de datos lo verifica.
- `CHECK (stock >= 0)` en la base como última barrera contra stock negativo.

### Una venta se guarda completa o no se guarda

`src/lib/sales.ts → paySale()` hace todo en **una transacción de escritura de Turso**:

1. Verifica que la venta siga `pendiente`.
2. Simula el pago. Si es **rechazado**, guarda el intento y termina: la venta sigue pendiente, sin factura ni stock descontado.
3. Si es **aprobado**: recalcula los insumos de la receta y comprueba el stock, inserta el pago, toma el siguiente número de factura, crea la factura, descuenta cada insumo con `UPDATE … WHERE stock >= ?` y registra el kardex, marca la venta `pagada` y suma puntos al cliente.
4. Si cualquier paso falla, `ROLLBACK`: no queda venta sin pago, factura sin venta ni stock descontado de más.

`voidInvoice()` hace lo inverso, también en una transacción: anula la factura con su motivo, marca la venta `anulada` y devuelve al inventario exactamente lo que salió por esa venta.

---

## Rendimiento y caché

- **Sitio público con ISR**: la página `/` se genera una vez y se sirve desde la red de Vercel. Se regenera sola cada 5 minutos y **al instante** cuando el panel cambia algo visible (productos, precios, promociones, stock, datos del local o una venta que agota un producto): `handle()` en `src/lib/api.ts` llama a `revalidatePath("/")` tras cada cambio de esas rutas.
- **Panel con caché en el navegador** (*stale-while-revalidate*, `useApi` en `src/lib/client.ts`): al volver a una pantalla se ven al instante los últimos datos y se actualizan en segundo plano. Se vacía al cerrar sesión.
- **Imágenes optimizadas**: `next/image` entrega cada foto al tamaño en pantalla, en AVIF o WebP, cacheada 31 días (`src/components/Photo.tsx`).
- **Video de portada**: bucle de 16 s (1,3 MB en computadora y 0,6 MB vertical en celular, antes 7,6 MB y 84 s), con la primera imagen visible al instante y fundido al empezar.
- **Cabeceras de caché** para `/media/*` (videos un año, fotos y artes una semana) en `next.config.ts`.
- Funciones de Vercel y base de Turso en la misma zona (Washington / us-east-1); cada transacción se reintenta sola si Turso la cancela por un corte.

## Cómo ejecutarlo

Requisitos: Node 20 o superior.

```bash
npm install
cp .env.example .env.local     # AUTH_SECRET (y BLOB_READ_WRITE_TOKEN si vas a subir imágenes)
npm run db:seed                # crea la base LOCAL (local.db) con los datos de demostración
npm run db:check               # verifica la integridad: stock = kardex, 1 pago y 1 factura por venta, totales, numeración
npm run dev                    # http://localhost:3000 contra la base local
```

### Entornos: local, vista previa y producción

| Dónde | Base de datos | Cómo se usa |
|---|---|---|
| **Local** (`npm run dev`) | `local.db` (SQLite en tu computadora) | Para probar sin miedo: las ventas de prueba no tocan producción. |
| **Local contra producción** (`npm run dev:prod`) | Turso | Solo para revisar algo con los datos reales. Lee `.env.production.local`. |
| **Vista previa** (cualquier rama distinta de `main`) | Turso | Vercel publica cada rama en una URL propia para probarla antes de pasarla a producción. |
| **Producción** (rama `main`) | Turso | https://rosinelda-heladeria.vercel.app |

Comandos de base de datos:

| Comando | Qué hace |
|---|---|
| `npm run db:seed` | Borra y recrea la base **local** con los datos de demostración. |
| `npm run db:check` | Verifica la integridad de la base local. |
| `npm run db:check:prod` | Verifica la integridad de la base de **producción** (solo lectura). |
| `npm run db:seed:prod` | Borra y recrea la base de **producción**. Pide un comando explícito a propósito: el script se niega a borrar Turso si no se usa este. |

### Flujo de trabajo con ramas

`main` es siempre lo que está en producción. Cada cambio se hace en una rama aparte:

```bash
git switch main && git pull                  # partir de lo último
git switch -c mejora/nombre-del-cambio       # 1. crear una rama
npm run dev                                  # 2. probar en http://localhost:3000 (base local)
git add -A && git commit -m "Qué cambió"     # 3. guardar avances (varios commits, de a poco)
git push -u origin mejora/nombre-del-cambio  # 4. subir la rama → Vercel crea una URL de vista previa
# 5. cuando todo está bien, pasar a producción:
git switch main && git merge --no-ff mejora/nombre-del-cambio && git push
```

Al hacer `push` a `main`, Vercel publica la nueva versión en producción en menos de un minuto. Si algo sale mal, se vuelve a la versión anterior desde el panel de Vercel (*Instant Rollback*) o con `git revert`.

### Variables de entorno

| Variable | Para qué |
|---|---|
| `TURSO_DATABASE_URL` | URL `libsql://…` de la base en Turso (en local va en `.env.production.local`) |
| `TURSO_AUTH_TOKEN` | Token de la base |
| `AUTH_SECRET` | Secreto para firmar las sesiones (32 caracteres aleatorios o más) |
| `BLOB_READ_WRITE_TOKEN` | Token de Vercel Blob (lo crea Vercel al conectar un Blob store) |
| `NEXT_PUBLIC_SITE_URL` | URL pública para SEO (canonical, sitemap). En Vercel se detecta sola si falta. |

Los tokens se configuran en Vercel y **nunca** se suben al repositorio (`.env*.local` está en `.gitignore`).

### Datos de demostración

`npm run db:seed` (en `scripts/seed.ts`) **borra y vuelve a crear** todo:

- 7 categorías, 45 productos con fotos reales del local (y SVG propios para sabores, conos y toppings), 46 insumos y las recetas.
- 2 usuarios, 7 clientes ficticios (cédulas con dígito verificador válido), 3 promociones.
- Unas 66 ventas de los últimos 7 días generadas **con el mismo flujo de la app** (crear pedido, pagar, facturar, descontar stock), incluidos pagos rechazados, una factura anulada y mermas, para que el panel tenga datos reales.

En producción (`npm run db:seed:prod`) el script sube las imágenes del catálogo a Vercel Blob; en local usa las de `/public`.

### Prueba sugerida para el jurado (unos 3 minutos)

1. Abre `/` y revisa el sitio. Activa el modo oscuro con el botón del sol.
2. Entra en `/login` como **cajero**. En **Punto de venta**, toca *Armar helado*: cono waffle, dos sabores y un topping. Agrega una *Copa Amor*, que tiene un 15 % de promoción automática.
3. *Cobrar* → *Tarjeta* → `4000 0000 0000 0002`: queda **rechazado** y la venta sigue abierta. Cambia a *Efectivo* → $10: **aprobado**, con el vuelto.
4. *Ver e imprimir*: factura con número secuencial y QR.
5. En **Inventario → Historial de movimientos** aparecen las salidas de esa venta. En **Panel**, las cifras del día ya la incluyen.
6. Entra como **admin**. En **Catálogo**, cambia el precio de un producto y comprueba que se refleja en la caja y en `/`.
7. En **Facturas**, anula la factura con un motivo: el stock vuelve al inventario (movimiento «Anulación»).

---

## Estructura

```
db/schema.sql                 Esquema completo (tablas, CHECK, índices)
scripts/seed.ts               Datos de demostración
scripts/illustrations.ts      Ilustraciones SVG de sabores, conos y toppings
scripts/media.sh              Optimización de fotos y videos del material de Rosinelda
src/lib/db.ts                 Cliente Turso y helper de transacciones
src/lib/sales.ts              Venta, pago simulado, factura, anulación (lógica central)
src/lib/money.ts              Centavos, IVA y totales (compartido cliente/servidor)
src/lib/queries.ts            Consultas de catálogo, promociones y helado del día
src/proxy.ts                  Protección de rutas por sesión y rol
src/app/api/**                Backend (rutas de API)
src/app/app/**                Gestión (panel, caja, ventas, facturas, catálogo, inventario…)
src/app/page.tsx              Sitio promocional público
src/components/**             Interfaz: logo SVG, íconos, UI, gráficos, caja
```

---

## Uso de inteligencia artificial

El proyecto se desarrolló con **Claude Code** (modelo Claude Opus 5.5 de Anthropic) como asistente de programación, con la persona participante revisando y dirigiendo cada paso:

- **Análisis del material**: lectura de las bases de la VibeThon y del manual de marca de Rosinelda (colores, tipografías, logo), clasificación de las fotos y videos del local.
- **Diseño de la base de datos**: propuesta del esquema y de la estrategia transaccional (venta pendiente → pago → factura → stock), discutida y ajustada.
- **Generación de código**: rutas de API, lógica de ventas, interfaz y script de datos.
- **Multimedia**: optimización con `ffmpeg` de ~1,2 GB de fotos y videos a ~15 MB para la web.
- **Verificación**: consultas de consistencia (stock = suma del kardex; cada venta pagada con exactamente un pago aprobado y una factura), pruebas del flujo completo contra la API y la interfaz con un navegador automatizado, y capturas en escritorio, celular y modo oscuro.

La dirección, el horario, los teléfonos, la ubicación del mapa y la página de Facebook son **datos públicos del local**, tomados de Visit Ibarra, Tripadvisor y Facebook en diciembre de 2026. Precios, productos, inventario, RUC, razón social y clientes son **ficticios**, creados para la demostración. Las fotografías y videos de producto son material de Rosinelda entregado para el reto.
