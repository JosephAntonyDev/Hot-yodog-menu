# Hot Yo’dog · Menú digital

Web independiente en HTML y CSS: no instala dependencias ni compila. En línea en https://hot-yodog-menu.vercel.app

## Publicar

El repositorio es `hot-yodog-menu` (no `dist`) y su remoto es `origin` en GitHub, rama `main`. Vercel publica solo al recibir un push:

```bash
git add .
git commit -m "Describe el cambio"
git push
```

Configuración en Vercel (ya incluida en `vercel.json`):
- Root Directory: la raíz del repositorio, no `dist`.
- Framework Preset: Other. Build Command vacío. Output Directory: `dist`.
- `cleanUrls: true`. **Es obligatorio**: así `/menu/7` sirve `dist/menu/7.html`. Sin esto, los QR impresos darían error 404.

## Editar

- Contenido, precios y horario: `dist/index.html` (solo dentro de `<!-- HOJA -->…<!-- /HOJA -->`; las páginas `/menu/N` se copian de ahí).
- Estilos: `dist/menu.css`. Selector de temporada y diseño: `dist/designs.js`.
- Logo, fuentes y licencias: `dist/assets/`. Arte navideño: `dist/assets/navidad/`.
- **Después de cualquier cambio de contenido**, regenera con `node generate-social.mjs` y revisa con `node verify.mjs`.

Precios en MXN. No se inventaron teléfono, dirección ni costo de envío.

## Menús numerados y QR

Cada combinación de temporada, diseño y promoción es un menú con número fijo. Tiene su propia página y una imagen 1080 × 1920 con un QR que abre **ese mismo menú**, no la página general.

| N | Temporada | Diseño | Promo | Imagen (`dist/downloads/`) |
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

Ejemplo: el QR del menú 4 abre https://hot-yodog-menu.vercel.app/menu/4.

Reglas:
- **Nunca cambies ni reutilices un número**: los QR pueden estar impresos o compartidos. Para un diseño nuevo, agrégalo al final de `MENUS` en `temporada.mjs` con el siguiente número (15, 16…).
- La lista vive en `temporada.mjs`; el generador crea las imágenes, las páginas y la sección de descargas a partir de ella.
- El QR usa `SITIO` (`temporada.mjs`). Si algún día cambias de dominio, actualízalo y regenera; mantén también la dirección anterior funcionando para los QR viejos.
- Al editar precios o productos, la URL no cambia: los QR impresos siguen sirviendo y muestran lo nuevo. La imagen descargada sí hay que regenerarla.

## Temporadas (Navidad)

La web tiene un selector **Temporada: Normal | Navidad**. En Navidad aparecen Yoyo con gorro de Santa, focos, nieve, el saludo «¡Felices fiestas!» y el diseño verde **Pino**. Fuera de Navidad el botón Pino se oculta.

La temporada con la que abre la web está en una sola línea de `temporada.mjs`:

```js
export const TEMPORADA_ACTIVA = 'navidad'; // o 'normal'
```

Calendario:
1. **Después del 6 de enero**: pon `'normal'`, corre `node generate-social.mjs`, `node verify.mjs`, y haz commit y push.
2. **Próximo diciembre**: pon `'navidad'` y repite los mismos pasos.

No se borra nada al cambiar: los menús 7–14 siguen en línea todo el año y sus QR funcionan. También se puede forzar una temporada con la URL: `?temporada=navidad` o `?temporada=normal`.

Dónde está lo navideño, por si quieres mejorarlo el próximo año:
- Web: bloque `═════ Temporadas ═════` en `dist/menu.css` (focos, nieve, saludo y tema `.theme-pino`), y el mapa `ART` en `dist/designs.js` (qué logo se usa en cada temporada y diseño).
- Imágenes: paletas y adornos (focos, nieve, acebo y destellos) en `generate-social.mjs`.
- Arte base (gorro, focos, nieve y logo navideño): `../hot-yo'dog_landing/src/brand/seasons/navidad.mjs`, el mismo que usa el kit de marca y la app.

## Generar imágenes y páginas

Solo en tu computadora; Vercel no ejecuta nada de esto. Una vez:

```bash
cd tools && npm install && cd ..
```

Cada vez que cambie el contenido o la temporada:

```bash
node generate-social.mjs   # imágenes con QR, páginas /menu/N, arte navideño y descargas
node verify.mjs            # revisa enlaces, contenido, los 14 menús y lee cada QR desde su PNG
```

El generador reutiliza `sharp`, `opentype.js` y el arte de marca del proyecto hermano `hot-yo'dog_landing`, que debe estar al lado con sus dependencias instaladas. `tools/` aporta `qrcode`, que crea los QR, y `jsqr`, que los lee en la verificación. El generador toma los productos, el teléfono, la dirección y el horario del HTML. Si cambias el texto de la promoción, revisa también `generate-social.mjs`. No hay publicación automática.

## Historial

La configuración local de Sites fue retirada; la publicación privada anterior no es una dependencia del menú. El Git vacío que había dentro de `dist` quedó respaldado en la carpeta hermana `hot-yodog-menu-dist-git-backup`.
