# Temporada navideña · guía para reutilizarla cada año

Lo navideño del menú se queda guardado en el código: nunca se borra. Cada año solo se **enciende** (diciembre) y se **apaga** (después del 6 de enero).

Bitácora:
- **2026**: primera temporada navideña. Creada el 7 de diciembre de 2026. Incluye los menús 7–14, el diseño Pino y un QR por menú.

---

## 1. Calendario

| Cuándo | Qué hacer |
|---|---|
| **Inicio de diciembre** | Encender Navidad (paso 2). |
| **Después del 6 de enero** (Día de Reyes) | Apagar Navidad (paso 3). |
| Cualquier momento | Si cambian precios, productos u horario, regenerar (paso 4). |

## 2. Encender Navidad

1. En `temporada.mjs`, cambia la línea:
   ```js
   export const TEMPORADA_ACTIVA = 'navidad';
   ```
2. Desde la carpeta `hot-yodog-menu`:
   ```bash
   node generate-social.mjs
   node verify.mjs
   git add .
   git commit -m "feat(menu): activar temporada navideña"
   git push
   ```
3. Revisa https://hot-yodog-menu.vercel.app. Debe abrir con focos, nieve, Yoyo con gorro y el saludo «¡Felices fiestas!».
4. Comparte o imprime las imágenes navideñas: menús **7–14** de la sección «Descargar imágenes».

## 3. Apagar Navidad

Lo mismo con `'normal'`:

```js
export const TEMPORADA_ACTIVA = 'normal';
```

```bash
node generate-social.mjs
node verify.mjs
git add .
git commit -m "feat(menu): regresar a temporada normal"
git push
```

Qué pasa al apagarla:
- La web abre en temporada normal. Quien quiera puede volver a Navidad con el selector o con `?temporada=navidad`.
- Las páginas `/menu/7` a `/menu/14` **siguen en línea**: un QR navideño impreso nunca da error.
- Las imágenes de los menús 1–6 vuelven a ser las de la temporada normal.

## 4. Si cambian precios, productos u horario

1. Edita `dist/index.html`, dentro de `<!-- HOJA -->…<!-- /HOJA -->`.
2. Corre `node generate-social.mjs` y `node verify.mjs`. Así se actualizan las 14 imágenes y las 14 páginas, de las dos temporadas.
3. Haz commit y push.

La URL de cada menú no cambia, así que los QR ya impresos muestran los precios nuevos. Las imágenes ya publicadas o impresas sí quedan con los precios viejos: vuelve a compartirlas.

Primera vez en otra computadora:
- Ejecuta una vez `cd tools && npm install`.
- La carpeta hermana `hot-yo'dog_landing` debe tener sus dependencias instaladas (`npm install`).

## 5. Menús navideños y sus QR

| N | Diseño | Promo | Imagen (`dist/downloads/`) | Página |
|---|---|---|---|---|
| 7 | Pino | Sí | `menu-navidad-pino` | `/menu/7` |
| 8 | Clásico | Sí | `menu-navidad-clasico` | `/menu/8` |
| 9 | Rojo y blanco | Sí | `menu-navidad-rojo-blanco` | `/menu/9` |
| 10 | Blanco y rojo | Sí | `menu-navidad-blanco-rojo` | `/menu/10` |
| 11 | Pino | No | `menu-navidad-pino-sin-promo` | `/menu/11` |
| 12 | Clásico | No | `menu-navidad-clasico-sin-promo` | `/menu/12` |
| 13 | Rojo y blanco | No | `menu-navidad-rojo-blanco-sin-promo` | `/menu/13` |
| 14 | Blanco y rojo | No | `menu-navidad-blanco-rojo-sin-promo` | `/menu/14` |

Reglas que no se rompen:
- **No cambies ni reutilices números.** Un diseño nuevo va al final de `MENUS` en `temporada.mjs` (15, 16…).
- **No quites `cleanUrls: true` de `vercel.json`**: sin eso, `/menu/N` da 404 y los QR fallan.
- El dominio de los QR es `SITIO` en `temporada.mjs`. Si cambias de dominio, mantén funcionando el anterior.

## 6. Dónde vive cada pieza (para mejorarla)

| Pieza | Archivo |
|---|---|
| Interruptor de temporada y lista de menús | `temporada.mjs` |
| Estilos web: focos con estrella, nieve dentro y fuera de la hoja, nieve en la promo, saludo, destellos, acebo, tema Pino | `dist/menu.css`, bloque `═════ Temporadas ═════` |
| Logo que usa cada temporada y diseño en la web | `dist/designs.js`, mapa `ART` |
| Saludo «¡Felices fiestas!», destellos junto al título, acebo junto a «Hot yo’dogs» y botones Navidad/Pino | `dist/index.html` (clase `solo-navidad`) |
| Imágenes 1080 × 1920: paletas, adornos, QR | `generate-social.mjs` |
| Logos y texturas generados | `dist/assets/navidad/` (no editar a mano: los rehace el generador) |
| Arte base: gorro de Santa, focos, nieve, acebo, logo navideño | `../hot-yo'dog_landing/src/brand/seasons/navidad.mjs` |

**Regla: lo que lleva la imagen, lo lleva la web.** Las páginas `/menu/N` deben verse igual que su imagen descargable. Si agregas un adorno a las imágenes (`generate-social.mjs`), agrégalo también en tres lugares:
1. la hoja de `dist/index.html` con la clase `solo-navidad`;
2. `dist/menu.css`;
3. la lista `ADORNOS` de `verify.mjs`.

`node verify.mjs` falla si la web o alguna página se queda sin un adorno. En 2026 pasó: la web salió sin nieve, sin destellos y sin acebo dentro de la hoja, y se corrigió.

Si mejoras el arte base en `navidad.mjs`, el cambio llega al menú y al kit de marca. En el menú, corre `node generate-social.mjs`; en el kit, `npm run navidad:build`.

Para agregar **otra temporada** (por ejemplo, Fiestas Patrias):
1. Crea `../hot-yo'dog_landing/src/brand/seasons/<nombre>.mjs` tomando `navidad.mjs` como ejemplo.
2. Agrega los menús con números nuevos al final de `MENUS`.
3. Copia el bloque de estilos `[data-temporada=navidad]` en `dist/menu.css`.
4. Agrega el botón en el selector de `dist/index.html` y en `dist/designs.js`.

## 7. Otras partes de Hot Yo’dog con Navidad

Estas no dependen de `temporada.mjs`; se cambian aparte:
- **Kit de marca** (`hot-yo'dog_landing`): tiene el selector Normal | Navidad. Siempre abre en Normal, salvo que la persona ya haya elegido Navidad en ese navegador o que el enlace lleve `?temporada=navidad`. Para compartir directo lo navideño, usa el enlace con `?temporada=navidad`.
- **App** (`hot-yodog_app`): Ajustes → Temporada. Cada dispositivo la cambia a mano en diciembre y de vuelta en enero.

## 8. Ideas pendientes para el próximo año

- Letrero imprimible con QR para el puesto, como el de la web de Mariscos.
- Promoción navideña propia, distinta a la del resto del año, con texto e imagen.
- Variante de Año Nuevo o Reyes (1–6 de enero), con su propio número de menú.
