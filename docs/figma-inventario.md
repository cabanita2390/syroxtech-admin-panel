# Inventario del diseño (Figma)

Fuente: copia de trabajo del archivo de diseño (`WTHG80oeWFMR4ffeGZxz73`).
Fecha de revisión: 2026-11-24.

> **Hallazgo clave:** el Figma **no tiene frames ni componentes**. La página `Page 1` contiene solo **10 imágenes** (capturas de un admin real llamado "Tennis Star"). No hay variables, estilos, auto-layout ni Code Connect: todo lo de abajo sale de **mirar las capturas**. Los valores de estilo son aproximados.

Leyenda: ✅ visible en el Figma · ❓ ambiguo o no aparece (ver la sección 8, "Decisiones de alcance") · ➕ extra, fuera del mínimo del enunciado.

---

## 1. Vistas

| # | Nodo | Vista | Ruta (breadcrumb) | Propósito |
|---|------|-------|-------------------|-----------|
| 1 | `2001:45` (image 14) | **Login** | — | Inicio de sesión |
| 2 | `2001:3` (image 1) | **Inicio / Dashboard** | `Inicio` | Resumen: inventario, ventas recientes, más vendidos |
| 3 | `2001:6` (image 2) | **Categorías · listado** | `Inicio / Categorias` | Tabla de categorías |
| 4 | `2001:24` (image 8) | **Modal "Nueva Categoría"** | (sobre la vista 3) | Crear categoría |
| 5 | `2001:12` (image 4) | **Productos · listado** | `Inicio / Productos` | Tabla de productos |
| 6 | `2001:18` (image 6) | **Crear Producto (parte 1)** | `Inicio / Productos / New` | Página completa (no modal) |
| 7 | `2001:21` (image 7) | **Crear Producto (parte 2)** | `Inicio / Productos / New` | Opciones y variantes |
| 8 | `2001:33` (image 11) | **Ventas · listado** | `Inicio / Ventas` | Tabla de ventas |
| 9 | `2001:36` (image 12) | **Modal "Gestionar Orden" (parte 1)** | (sobre la vista 8) | Detalle de una venta |
| 10 | `2001:39` (image 13) | **Modal "Gestionar Orden" (parte 2)** | (sobre la vista 8) | Historial y cambio de estado |

**No aparecen en el Figma:** editar categoría, ver detalle de categoría, editar producto, confirmación de eliminar, formulario de "Nuevo Pedido" / "Generar Venta", ni estados de carga o error.

---

## 2. Layout común (vistas 2, 3, 5, 6, 8)

- **Sidebar** a la izquierda (~280 px), con el título "Tennis Star" y un botón `<` para colapsarla. Ítem activo con fondo gris claro y redondeado. Ítems con icono (estilo lucide):
  Inicio · Ventas · Categorias · Marcas · Productos · Clientes · Estadísticas · Descuentos · Puntos de Lealtad · Membresías · Notificaciones · Configuración · Ayuda.
  - En el alcance: **Inicio, Ventas, Categorías, Productos**. Las demás no tienen vista en el Figma. ❓ ¿Se muestran deshabilitadas, se ocultan o no se ponen?
- **Topbar**: breadcrumb (`Inicio /Categorias`), y a la derecha: campana de notificaciones, botón de tema claro/oscuro (sol) y avatar del usuario.
- **Contenido**: título de página (h1 grande, en negrita), botón principal arriba a la derecha (`+ Nueva …`, fondo oscuro) y una tarjeta con borde que contiene buscador + tabla.

---

## 3. Detalle por vista

### 3.1 Login (`2001:45`)
- Tarjeta centrada con borde. Logo de "Tennis Star" (imagen), título **"Inicia Sesión"**, subtítulo "Ingresa a tu cuenta para continuar".
- Campos: **Correo electrónico** (email, placeholder `ejemplo@mail.com`) y **Contraseña** (password).
- Link "¿Olvidaste tu contraseña?" ➕ (el enunciado dice login básico, así que queda fuera).
- Checkbox "Mantener sesión iniciada" (podría alargar la duración del JWT o de la cookie).
- Botón **Enviar** a todo el ancho; se ve gris, como deshabilitado hasta que el formulario es válido.
- ❓ Logo y marca: el panel debe ser **genérico**. Propuesta: nombre y logo configurables (env/config), con "Tennis Star" solo como valor del seed o de la demo.

### 3.2 Inicio / Dashboard (`2001:3`) ➕
Tres tarjetas:
1. **Inventario de Productos**: total (128 "Productos en inventario"), **Valor: $190,192.00**, lista de productos con unidades ("2 uds."), "+68 productos más", botones `+ Añadir` y `… Ver Todos`. Depende de **stock**, que está fuera del alcance.
2. **Ventas Recientes**: tarjetas con cliente, `Order #ab1850e7`, `Status: SHIPPED`, total en verde (`$99.00`) y fecha ISO cruda.
3. **Productos Más Vendidos**: estado vacío "No hay productos top para mostrar." ✅ (es el único estado vacío que aparece en todo el Figma).

### 3.3 Categorías · listado (`2001:6`)
- Header: "Categorias" + botón **`+ Nueva Categoría`**.
- Buscador: **"Buscar por nombre..."**.
- Tabla (columnas con icono de orden ↑↓ = **ordenables**):

| Columna | Contenido | Orden |
|---|---|---|
| Posición | entero (0, 1, 2…; se repite entre hermanos) | ✅ |
| Nombre | texto | ✅ |
| Subcategorías | badge outline "7 subcategorías" (conteo de hijas) | ✅ |
| Categoría Padre | badge: **verde "Principal"** si no tiene padre; **azul con el nombre del padre** si lo tiene | ✅ |
| Acciones | 👁 ver · ✏️ editar · 🗑 eliminar (rojo) | — |

- No se ve paginación en la captura (está cortada). ❓
- Las filas se ven ordenadas por jerarquía (padre seguido de sus hijas).

### 3.4 Modal "Nueva Categoría" (`2001:24`)
- Dialog centrado con overlay oscuro, título "Nueva Categoría" y botón ✕.
- Campos:
  - **Nombre**: texto, placeholder "Nombre de la categoría". Obligatorio en apariencia (sin asterisco). ❓
  - **Categoría Padre**: select nativo con la opción por defecto **"Principal (sin padre)"**. Opcional.
  - **Posición**: número, valor por defecto `1`.
- Botón **Crear** (oscuro, a la derecha). No hay botón Cancelar (se cierra con ✕).
- Editar: no hay captura. Supuesto razonable: el mismo modal con título "Editar Categoría" y botón "Guardar". ❓
- Ver (👁): no hay captura. ❓ ¿Modal de solo lectura o se omite?

### 3.5 Productos · listado (`2001:12`)
- Header: "Productos" + **`Importar Productos`** (outline) ➕ + **`+ Nuevo Producto`**.
- Barra de filtros dentro de una tarjeta: buscador con icono "Buscar productos por nombre...", botón **Filtros** (embudo) ➕ y botón **Limpiar**.
- Texto **"Mostrando 10 de 78 productos"**, lo que implica **paginación** (probablemente del servidor).
- Tabla:

| Columna | Contenido | Orden |
|---|---|---|
| (imagen) | miniatura del producto | ✅ (sí tiene icono ↑↓) |
| Nombre | nombre en negrita + descripción truncada debajo | ✅ |
| Categoría | texto (Niño, Hombre) | ✅ |
| Marca | texto (Adidas, Coqueta, Quirelli) | ✅ |
| Stock Total | badge "12 unidades": verde, o amarillo si hay poco (8) | ✅ (fuera del alcance: **sin stock**) |
| Estado | badge verde "Activo" | ✅ |
| Acciones | ✏️ editar · 🗑 eliminar (aquí **no** hay 👁) | — |

### 3.6 Crear Producto (`2001:18`, `2001:21`)
Es una **página** (`/productos/new`), no un modal. Una tarjeta con tres secciones:

**Información Básica del Producto**
| Campo | Tipo aparente | Obligatorio |
|---|---|---|
| Nombre del Producto | texto | ✅ `*` |
| Descripción | textarea | no |
| Género | select ("Selecciona un género") | ✅ `*` · ❓ valores (¿Hombre / Mujer / Niño / Unisex?) |
| Marca | combobox con búsqueda ("Buscar marca...") | ✅ `*` → implica la entidad **Marca** |
| Imágenes del Producto | botón "Subir Imágenes" (varias) | no · ➕ (requiere almacenamiento de archivos) |

**Opciones del Producto** ➕: "Define las características que tendrán variaciones (ej: Color, Talla, Material)". Botón `Agregar Opción`; cada opción tiene un nombre (con un badge de preview), "Valores disponibles", `Agregar Valor` y 🗑.

**Variantes del Producto** ➕: botón "SKU Único" (deshabilitado) y el estado vacío "Define opciones de producto para generar variantes automáticamente." ✅

Botón final: **"Crear Producto con Variantes"**.

**Falta en el formulario y sí aparece en la tabla o el dashboard:**
- **Categoría** (columna de la tabla) ❓. ¿Se agrega al formulario?
- **Precio** (el dashboard muestra el valor del inventario y las ventas tienen total) ❓. No hay campo de precio visible; en el original probablemente vive en las variantes.
- **Estado** Activo/Inactivo (columna de la tabla) ❓.

### 3.7 Ventas · listado (`2001:33`)
- Header: "Ventas" + botón **`+ Nuevo Pedido`**. Este es el equivalente visual de **"Generar Venta"** del enunciado.
- Tarjeta "Listado de Ventas" + buscador "Buscar por nombre..." (por cliente).
- Tabla:

| Columna | Contenido | Orden |
|---|---|---|
| Cliente | avatar con inicial + nombre + email | ✅ |
| Número de Orden | código hex de 8 caracteres en mayúsculas, monoespaciado (`AB1850E7`, los primeros 8 del UUID) + fecha corta "18 ago 25" | ✅ |
| Estado | badge: **Enviado** (azul/violeta), **En Preparación** (naranja), **Cancelado** (rojo claro) | ✅ |
| Total | monto `$1,299.00` + método debajo ("Tarjeta") | ✅ |
| Pago | badge sólido: **Pagado** (negro), **Fallido** (rojo) | ✅ |
| Acciones | 👁 ver · ✏️ editar (aquí **no** hay eliminar) | — |

Enums inferidos (el dashboard muestra los valores en inglés): `PREPARING` = En Preparación, `SHIPPED` = Enviado, `CANCELLED` = Cancelado; "Completar Pedido" sugiere también `COMPLETED`/`DELIVERED` ❓. Pago: `PAID` = Pagado, `FAILED` = Fallido (¿`PENDING`? ❓).

### 3.8 Modal "Gestionar Orden" (`2001:36`, `2001:39`) ➕
Dialog grande con scroll. Tarjetas:
- **Estado Actual**: badge "Enviado" + "Orden #AB1850E7".
- **Información del Cliente**: nombre, email, teléfono, ID (UUID).
- **Información de Pago**: Método "Tarjeta de Crédito", Estado "Pagado", **Total $99.00**.
- **Información de Envío**: dirección y tracking.
- **Historial de Modificaciones**: línea de tiempo con estado, fecha, nota ("Pedido enviado con tracking…") y "Por: Armando admin" (el usuario que hizo el cambio).
- Textarea "Notas para el cambio de estado (opcional)" + "Acciones Disponibles" → botón **Completar Pedido**.
- No se muestran **productos ni cantidades** de la orden en ninguna parte. ❓

### 3.9 "Generar Venta": cómo se ve
**No hay diseño.** Solo existe el botón `+ Nuevo Pedido` en Ventas. A partir de lo que el listado necesita mostrar, el formulario debería pedir como mínimo:
- **Cliente** (nombre + email, ¿y teléfono?): ¿se elige de una lista (entidad Cliente) o se escribe? ❓
- **Productos + cantidad** (uno o varios ítems) → **total calculado en el servidor** ❓ (o un total escrito a mano).
- **Método de pago** (Tarjeta, …) ❓.
- Estado inicial `PREPARING` y pago `PAID` por defecto ❓.
- Propuesta: usar un `FormDialog` (mismo patrón que Nueva Categoría) con una lista de ítems dinámica (producto + cantidad) y el total en vivo.

---

## 4. Estilos

Sin variables en el Figma; todo es aproximado a partir de las capturas. **Es el look por defecto de shadcn/ui** (tema neutral/slate), así que encaja sin personalizar casi nada:

| Token | Valor observado | shadcn |
|---|---|---|
| Fondo | blanco `#fff` | `--background` |
| Texto | casi negro `~#0f172a` / secundario gris `~#64748b` | `--foreground` / `--muted-foreground` |
| Primario (botones) | casi negro `~#111827`, texto blanco | `--primary` (neutral/slate) |
| Bordes | gris muy claro `~#e2e8f0` | `--border` |
| Destructivo | rojo `~#dc2626` (iconos 🗑, badge Fallido) | `--destructive` |
| Badges de estado | verde (Activo, Principal), azul (padre, Enviado), amarillo/naranja (stock bajo, En Preparación), rojo claro (Cancelado) | `Badge` + variantes propias (`success`, `info`, `warning`) |
| Tipografía | **Inter** (o similar), h1 ~30 px bold, cuerpo 14 px | Inter / Geist |
| Radios | ~6–8 px (inputs, botones, tarjetas); tarjetas ~12 px | `--radius: 0.5rem` |
| Espaciado | celdas de tabla ~52 px de alto; padding de tarjeta ~24 px | escala de Tailwind |
| Sombras | tarjetas con sombra muy suave | `shadow-sm` |
| Iconos | trazo fino, tipo **lucide** | `lucide-react` (lo trae shadcn) |
| Tema | botón sol/luna → modo oscuro | `next-themes` ➕ |

---

## 5. Elementos que sugieren extras

- **Dashboard** con métricas (inventario, ventas recientes, más vendidos).
- **Búsqueda** en las 3 tablas; **orden** en casi todas las columnas; **paginación** ("Mostrando 10 de 78").
- **Filtros** e **Importar Productos** (CSV) en Productos.
- **Modo oscuro** (toggle en la topbar).
- **Sidebar colapsable**.
- **Variantes y opciones** de producto, **subida de imágenes**.
- **Gestionar Orden**: detalle, historial de estados con auditoría por usuario y transiciones de estado.
- Módulos del menú sin diseño (Marcas, Clientes, Estadísticas, Descuentos, Lealtad, Membresías, Notificaciones, Configuración, Ayuda).

---

## 6. Modelo de datos propuesto (Prisma)

Derivado de lo visible; es el punto de partida del modelo. El esquema final, ajustado a las decisiones de la sección 8, está en `apps/api/prisma/schema.prisma`.

```prisma
model User {                // login + "Por: Armando admin"
  id           String   @id @default(uuid())
  email        String   @unique
  name         String
  passwordHash String
  createdAt    DateTime @default(now())
}

model Category {            // vista 3.3 / modal 3.4
  id        String     @id @default(uuid())
  name      String
  position  Int        @default(0)
  parentId  String?
  parent    Category?  @relation("CategoryTree", fields: [parentId], references: [id], onDelete: Restrict) // ❓ Restrict vs Cascade
  children  Category[] @relation("CategoryTree")
  products  Product[]
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt
}

model Brand {               // "Marca *" en el formulario; sin vista propia en el Figma
  id       String    @id @default(uuid())
  name     String    @unique
  products Product[]
}

enum ProductGender { MEN WOMEN KIDS UNISEX }   // ❓ valores
enum ProductStatus { ACTIVE INACTIVE }

model Product {             // vistas 3.5 / 3.6, sin stock ni variantes
  id          String        @id @default(uuid())
  name        String
  description String?
  gender      ProductGender
  status      ProductStatus @default(ACTIVE)
  price       Decimal       @db.Decimal(12, 2)   // ❓ no aparece en el formulario
  imageUrl    String?                           // ❓ URL simple en vez de subida de archivos
  brandId     String
  brand       Brand         @relation(fields: [brandId], references: [id])
  categoryId  String?                           // ❓ no aparece en el formulario
  category    Category?     @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  saleItems   SaleItem[]
  createdAt   DateTime      @default(now())
  updatedAt   DateTime      @updatedAt
}

model Customer {            // columna Cliente + "Información del Cliente"
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  phone     String?
  sales     Sale[]
  createdAt DateTime @default(now())
}

enum SaleStatus    { PREPARING SHIPPED COMPLETED CANCELLED }   // ❓ COMPLETED
enum PaymentStatus { PENDING PAID FAILED }                     // ❓ PENDING
enum PaymentMethod { CARD CASH TRANSFER }                      // ❓ solo se ve "Tarjeta"

model Sale {                // vista 3.7; "Generar Venta" = create
  id              String        @id @default(uuid())   // orderNumber = primeros 8 hex en mayúsculas (derivado)
  customerId      String
  customer        Customer      @relation(fields: [customerId], references: [id])
  status          SaleStatus    @default(PREPARING)
  paymentMethod   PaymentMethod @default(CARD)
  paymentStatus   PaymentStatus @default(PAID)
  total           Decimal       @db.Decimal(12, 2)     // calculado en el servidor a partir de items
  shippingAddress String?                              // ➕ modal Gestionar Orden
  trackingNumber  String?                              // ➕
  items           SaleItem[]
  history         SaleStatusChange[]                   // ➕
  createdAt       DateTime      @default(now())
}

model SaleItem {            // ❓ no se ve en el Figma, pero hace falta para el total y para "Más Vendidos"
  id        String  @id @default(uuid())
  saleId    String
  sale      Sale    @relation(fields: [saleId], references: [id], onDelete: Cascade)
  productId String
  product   Product @relation(fields: [productId], references: [id], onDelete: Restrict)
  quantity  Int
  unitPrice Decimal @db.Decimal(12, 2)   // precio congelado al momento de la venta
}

model SaleStatusChange {    // ➕ "Historial de Modificaciones"
  id        String     @id @default(uuid())
  saleId    String
  sale      Sale       @relation(fields: [saleId], references: [id], onDelete: Cascade)
  status    SaleStatus
  note      String?
  userId    String
  createdAt DateTime   @default(now())
}
```

Fuera del modelo por el alcance: stock, opciones y variantes con SKU, imágenes múltiples, pasarela de pagos.

---

## 7. Componentes reutilizables que salen del inventario

**Layout**
- `AppShell` = `AppSidebar` (items declarados en config, ítem activo por ruta, colapsable) + `Topbar` (`Breadcrumbs` automático desde la ruta, `ThemeToggle`, `UserMenu` con logout).
- `PageHeader` (título + slot de acciones), usado en las 4 vistas.

**Datos / tablas**
- `DataTable<T>`: columnas declarativas (`header`, `accessor`/`cell`, `sortable`), búsqueda, orden y paginación **controlados por URL o estado** y conectados al servidor; estados de carga (skeleton), vacío ("No hay … para mostrar") y error con reintento; contador "Mostrando X de Y".
- `DataTableToolbar` (buscador con debounce + slot para filtros + "Limpiar").
- `RowActions` (ver / editar / eliminar, configurable por recurso: Productos no tiene ver, Ventas no tiene eliminar).
- `StatusBadge` (mapa valor → {label, variante de color}), que cubre Principal/padre, Activo, Stock, Enviado/En Preparación/Cancelado, Pagado/Fallido.
- Celdas reutilizables: `MediaCell` (miniatura + título + subtítulo truncado), `AvatarCell` (inicial + nombre + email), `MoneyCell` (formato de moneda + subtítulo), `CodeCell` (monoespaciado + fecha).

**Formularios y modales**
- `FormDialog` (título, formulario, submit con estado pendiente; sirve para crear y editar).
- `ConfirmDialog` (eliminar; destructivo).
- `ResourceForm` + campos tipados conectados a react-hook-form + Zod: `TextField`, `TextareaField`, `NumberField`, `SelectField`, `ComboboxField` (búsqueda async: Marca, Categoría Padre, Producto), `CheckboxField`, `MoneyField`, `FieldArray` (ítems de la venta).
- `DetailDialog` / `InfoCard` (Gestionar Orden; también el 👁 de Categorías).

**Por recurso** (`features/<recurso>/`): `columns`, `schema` (Zod), `fields`, `api` + hooks de TanStack Query. Agregar un CRUD = declarar esa configuración.

---

## 8. Decisiones de alcance

Cómo se resolvió cada punto marcado ❓:

1. **Marcas**: CRUD completo con la misma infraestructura genérica que Categorías. Sirve además como ejemplo de un CRUD armado solo con configuración.
2. **Producto**: el formulario incluye nombre, descripción, género, marca, categoría, precio, estado (Activo/Inactivo) e imagen como URL opcional.
3. **Género**: Hombre / Mujer / Niño / Unisex.
4. **Variantes, opciones, SKU, subida de imágenes, importar CSV y filtros avanzados**: fuera de alcance (el panel no maneja stock).
5. **Generar Venta**: diálogo con nombre y email del cliente, varios ítems (producto + cantidad) y método de pago. El servidor calcula el total con el precio vigente, que queda congelado en cada ítem. El cliente se busca por email y se reutiliza o se crea. Estado inicial: En Preparación; pago inicial: Pagado.
6. **Columna "Stock Total"**: se omite.
7. **Eliminar una categoría con hijas o productos**: se bloquea con un mensaje claro (409), sin cascada.
8. **Ver (👁) categoría**: se omite. **Gestionar Orden**: se reemplaza por un detalle de venta de solo lectura.
9. **Marca blanca**: nombre de la tienda, locale y moneda configurables por variables de entorno ("Tennis Star" en los datos de ejemplo).
10. **Sidebar**: muestra solo los módulos implementados, declarados en un único archivo de configuración.
11. **Moneda y formato**: `es-MX` / MXN por defecto, configurables.
12. **Inicio**: dashboard con métricas de ventas, ventas recientes y productos más vendidos, sin el bloque de inventario.
