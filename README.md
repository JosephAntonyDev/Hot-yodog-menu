# Hot Yo’dog · Menú y pedidos por WhatsApp

Web para ver el menú y **armar el pedido**: el cliente elige sus hot dogs, dice si es a domicilio o pasa a recoger, cómo paga, y el pedido llega completo al WhatsApp del negocio. En línea en https://hot-yodog-menu.vercel.app

Hecha con [Astro](https://astro.build) (páginas estáticas) y una isla de React para el carrito. No usa base de datos ni cobra en línea: el pedido se confirma por WhatsApp.

| Página | Qué es |
|---|---|
| `/` | Página para pedir: portada con estado Abierto/Cerrado, menú con botones «Agregar», carrito y envío por WhatsApp, horario y ubicación. |
| `/carta` | La carta clásica en una hoja, con selector de temporada, diseño y promoción, y las 14 imágenes para descargar. |
| `/menu/1` … `/menu/14` | Cada diseño de carta con número fijo. Es lo que abren los QR impresos: **no se cambian nunca**. |

## Lo que se edita seguido

Todo está en `src/data/`. Guarda, haz commit y push: Vercel publica solo en ~1 minuto.

| Quiero cambiar… | Archivo |
|---|---|
| Precios, productos, ingredientes, sellos («El de siempre»), promoción | `src/data/menu.ts` |
| Ocultar un producto agotado | `src/data/menu.ts`: ponle `disponible: false` |
| Teléfono / WhatsApp, dirección, horario | `src/data/negocio.ts` |
| Un día de descanso o vacaciones | `src/data/negocio.ts` → `diasCerrados: ['2026-12-25']` |
| Un aviso arriba del menú con fechas | `src/data/negocio.ts` → `avisos` |
| Formas de pago que se preguntan al pedir | `src/data/negocio.ts` → `pago.metodos` |
| Redes sociales (si se dejan vacías no se muestran) | `src/data/negocio.ts` → `redes` |
| Temporada (Normal / Navidad) | `src/data/temporada.ts` → `TEMPORADA_ACTIVA` |
| Fotos | `src/assets/fotos/` (ver su README) |

Si cambias algo que también sale en las **imágenes descargables** (precios, productos, promoción, horario, teléfono, dirección o temporada), regenera las imágenes antes del push (ver «Imágenes»).

## Cómo funciona el pedido

- Cada botón «Agregar» es también un enlace a WhatsApp: si el JavaScript no carga, el cliente igual puede pedir ese producto.
- Con JavaScript, el botón se vuelve un contador (− 1 +) y aparece abajo la barra «Ver mi pedido».
- En la hoja del pedido solo el **nombre** es obligatorio. Lo demás es opcional: a domicilio o paso a recoger, dirección (si no la escribe, el mensaje dice que mandará su ubicación por WhatsApp), forma de pago, con cuánto paga (solo efectivo) y notas.
- Si pidió un combinado sin refresco, se sugiere **una sola vez** «Hazlo combo» (ahorra $10).
- Fuera de horario se puede mandar un **pedido anticipado**: el mensaje lo dice.
- El carrito se guarda en el teléfono del cliente (no su nombre ni su dirección).
- El estado Abierto / Cierra pronto / Cerrado usa la hora de Tuxtla, no la del teléfono.

Ejemplo del mensaje que llega:

```
*Pedido Hot Yo’dog* 🌭

- 1× Combo (Hot dog combinado + Coca-Cola de vidrio) — $70
- 1× Hot dog especial — $55

*Total: $125* + envío
*Entrega:* A domicilio
*Nombre:* Ana
*Dirección:* Calle 5 Sur 120, portón negro
*Pago:* Efectivo (pago con $200)
```

## Trabajar en tu computadora

Necesitas Node 22.18 o más nuevo. Una vez:

```bash
npm install
```

| Comando | Para qué |
|---|---|
| `npm run dev` | Vista previa con recarga automática en http://localhost:4321 |
| `npm run build` | Revisa los tipos y genera `dist/` (lo mismo que hace Vercel) |
| `npm run imagenes` | Regenera las 14 imágenes con QR, la imagen para compartir y los íconos |
| `npm run verificar` | Revisa lo generado: enlaces, precios, WhatsApp, los 14 menús, los adornos navideños y lee cada QR desde su PNG |

Antes de un push con cambios de contenido:

```bash
npm run imagenes
npm run build
npm run verificar
```

## Imágenes

`npm run imagenes` (`generate-social.mjs`) escribe en `public/`:
- `downloads/`: las 14 cartas 1080 × 1920 con su QR, en PNG, SVG y vista previa.
- `og-image.jpg`: la imagen que aparece al compartir el enlace por WhatsApp (1200 × 630, menos de 300 KB).
- `apple-touch-icon.png`, `favicon-32.png` y `assets/patron-yoyo.svg`.

Toma los productos, precios, horario y temporada de `src/data/`. Usa el arte de marca del proyecto hermano `hot-yo'dog_landing`, que debe estar al lado (`../hot-yo'dog_landing`) con sus dependencias instaladas. Vercel no corre este paso: las imágenes se suben ya hechas.

## Menús numerados y QR

Cada combinación de temporada, diseño y promoción es un menú con número fijo. Tiene su propia página y una imagen con un QR que abre **ese mismo menú**.

| N | Temporada | Diseño | Promo | Imagen (`public/downloads/`) |
|---|---|---|---|---|
| 1 | Normal | Clásico | Sí | `menu-clasico` |
| 2 | Normal | Rojo y blanco | Sí | `menu-rojo-blanco` |
| 3 | Normal | Blanco y rojo | Sí | `menu-blanco-rojo` |
| 4 | Normal | Clásico | No | `menu-clasico-sin-promo` |
| 5 | Normal | Rojo y blanco | No | `menu-rojo-blanco-sin-promo` |
| 6 | Normal | Blanco y rojo | No | `menu-blanco-rojo-sin-promo` |
| 7 | Navidad | Pino | Sí | `menu-navidad-pino` |
| 8 | Navidad | Clásico | Sí | `menu-navidad-clasico` |
| 9 | Navidad | Rojo y blanco | Sí | `menu-navidad-rojo-blanco` |
| 10 | Navidad | Blanco y rojo | Sí | `menu-navidad-blanco-rojo` |
| 11 | Navidad | Pino | No | `menu-navidad-pino-sin-promo` |
| 12 | Navidad | Clásico | No | `menu-navidad-clasico-sin-promo` |
| 13 | Navidad | Rojo y blanco | No | `menu-navidad-rojo-blanco-sin-promo` |
| 14 | Navidad | Blanco y rojo | No | `menu-navidad-blanco-rojo-sin-promo` |

Reglas:
- **Nunca cambies ni reutilices un número**: los QR pueden estar impresos. Un diseño nuevo va al final de `MENUS` en `src/data/temporada.ts` (15, 16…).
- El QR usa `SITIO` (`src/data/temporada.ts`). Si algún día cambias de dominio, mantén también la dirección anterior funcionando.
- Cada página `/menu/N` lleva un botón «Arma tu pedido» que lleva a la página para pedir.
- Al cambiar precios, la URL no cambia: los QR impresos muestran lo nuevo. Las imágenes ya compartidas sí quedan con lo viejo.

## Temporadas (Navidad)

```ts
// src/data/temporada.ts
export const TEMPORADA_ACTIVA: NombreTemporada = 'navidad'; // o 'normal'
```

1. **Después del 6 de enero**: pon `'normal'`, corre `npm run imagenes`, `npm run build`, `npm run verificar`, y haz commit y push.
2. **Próximo diciembre**: pon `'navidad'` y repite.

En `/carta` también se puede forzar con `?temporada=navidad` o `?temporada=normal`. Los menús 7–14 siguen en línea todo el año.

📄 Guía completa: [docs/TEMPORADA-NAVIDAD.md](docs/TEMPORADA-NAVIDAD.md).

## Dónde está cada cosa

```
src/
  data/          ← lo que se edita: menú, negocio, temporada
  lib/           horario (Abierto/Cerrado) e íconos
  components/    portada, menú, carrito (Pedido.tsx), información, pie
  components/carta/HojaCarta.astro   la hoja de /carta y /menu/N
  pages/         index (pedir), carta, menu/[n], 404
  styles/        global.css (marca), menu-web.css, pedido.css, carta.css
  assets/fotos/  fotos del producto (Astro las optimiza a WebP)
public/          logos, arte navideño, imágenes descargables, designs.js (selector de /carta)
generate-social.mjs   imágenes con QR
verify.mjs            revisión de lo publicado
```

## Publicar

Repositorio `hot-yodog-menu`, remoto `origin`, rama `main`. Vercel publica en cada push y **compila con Astro** (`vercel.json`: `framework: astro`, `npm run build`, salida `dist`). Si la compilación falla, Vercel deja la versión anterior en línea.

`cleanUrls: true` en `vercel.json` **es obligatorio**: así `/menu/7` sirve `menu/7.html`. Sin esto, los QR impresos darían error 404.

Marca: colores de la mascota Yoyo (tomate `#A9322A`, crema `#FFF5DF`, tinta `#25231F`, azul `#6CBCEB`), tipografías Lilita One y DM Sans. Precios en MXN. No se inventaron teléfono, dirección ni costo de envío.
