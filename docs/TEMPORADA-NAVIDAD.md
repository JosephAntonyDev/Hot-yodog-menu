# Temporada navideña · guía para reutilizarla cada año

Lo navideño del menú se queda guardado en el código: nunca se borra. Cada año solo se **enciende** (diciembre) y se **apaga** (después del 6 de enero).

Bitácora:
- **2026**: primera temporada navideña. Creada el 7 de diciembre de 2026. Incluye los menús 7–14, el diseño Pino y un QR por menú. Ese mismo día la web pasó a Astro con pedidos por WhatsApp; la carta clásica se movió a `/carta` y la portada para pedir también se viste de Navidad.

---

## 1. Calendario

| Cuándo | Qué hacer |
|---|---|
| **Inicio de diciembre** | Encender Navidad (paso 2). |
| **Después del 6 de enero** (Día de Reyes) | Apagar Navidad (paso 3). |
| Cualquier momento | Si cambian precios, productos u horario, regenerar (paso 4). |

## 2. Encender Navidad

1. En `src/data/temporada.ts`, cambia la línea:
   ```ts
   export const TEMPORADA_ACTIVA: NombreTemporada = 'navidad';
   ```
2. Desde la carpeta `hot-yodog-menu`:
   ```bash
   npm run imagenes
   npm run build
   npm run verificar
   git add .
   git commit -m "feat(menu): activar temporada navideña"
   git push
   ```
3. Revisa https://hot-yodog-menu.vercel.app (página para pedir) y https://hot-yodog-menu.vercel.app/carta. Las dos deben abrir con focos, nieve, Yoyo con gorro y el saludo «¡Felices fiestas!».
4. Comparte o imprime las imágenes navideñas: menús **7–14** de la sección «Descargar imágenes» de `/carta`.

## 3. Apagar Navidad

Lo mismo con `'normal'`:

```ts
export const TEMPORADA_ACTIVA: NombreTemporada = 'normal';
```

```bash
npm run imagenes
npm run build
npm run verificar
git add .
git commit -m "feat(menu): regresar a temporada normal"
git push
```

Qué pasa al apagarla:
- La web abre en temporada normal. En `/carta` se puede volver a Navidad con el selector o con `?temporada=navidad`.
- Las páginas `/menu/7` a `/menu/14` **siguen en línea**: un QR navideño impreso nunca da error.
- Las imágenes de los menús 1–6 vuelven a ser las de la temporada normal.

## 4. Si cambian precios, productos u horario

1. Precios, productos y promoción: `src/data/menu.ts`. Horario, teléfono y dirección: `src/data/negocio.ts`.
2. Corre `npm run imagenes`, `npm run build` y `npm run verificar`. Así se actualizan las 14 imágenes y las 14 páginas, de las dos temporadas, y la página para pedir.
3. Haz commit y push.

La URL de cada menú no cambia, así que los QR ya impresos muestran los precios nuevos. Las imágenes ya publicadas o impresas sí quedan con los precios viejos: vuelve a compartirlas.

Primera vez en otra computadora:
- Ejecuta una vez `npm install` en `hot-yodog-menu`.
- La carpeta hermana `hot-yo'dog_landing` debe tener sus dependencias instaladas (`npm install`).

## 5. Menús navideños y sus QR

| N | Diseño | Promo | Imagen (`public/downloads/`) | Página |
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
- **No cambies ni reutilices números.** Un diseño nuevo va al final de `MENUS` en `src/data/temporada.ts` (15, 16…).
- **No quites `cleanUrls: true` de `vercel.json`**: sin eso, `/menu/N` da 404 y los QR fallan.
- El dominio de los QR es `SITIO` en `src/data/temporada.ts`. Si cambias de dominio, mantén funcionando el anterior.

## 6. Dónde vive cada pieza (para mejorarla)

| Pieza | Archivo |
|---|---|
| Interruptor de temporada y lista de menús | `src/data/temporada.ts` |
| Estilos web: focos con estrella, nieve dentro y fuera de la hoja, nieve en la promo, saludo, destellos, acebo, tema Pino | `src/styles/carta.css`, bloque `═════ Temporadas ═════` |
| Logo que usa cada temporada y diseño en `/carta` | `public/designs.js`, mapa `ART`; en `/menu/N` y la portada, `ARTE` de `src/data/temporada.ts` |
| Saludo «¡Felices fiestas!», destellos junto al título, acebo junto a «Hot yo’dogs» | `src/components/carta/HojaCarta.astro` (clase `solo-navidad`) |
| Botones Navidad/Pino del selector | `src/pages/carta.astro` |
| Navidad en la página para pedir: focos, nieve, saludo y logo con gorro en la portada | `src/components/Encabezado.astro` |
| Imágenes 1080 × 1920: paletas, adornos, QR | `generate-social.mjs` |
| Logos y texturas generados | `public/assets/navidad/` (no editar a mano: los rehace el generador) |
| Arte base: gorro de Santa, focos, nieve, acebo, logo navideño | `../hot-yo'dog_landing/src/brand/seasons/navidad.mjs` |

**Regla: lo que lleva la imagen, lo lleva la web.** Las páginas `/menu/N` deben verse igual que su imagen descargable. Si agregas un adorno a las imágenes (`generate-social.mjs`), agrégalo también en tres lugares:
1. `src/components/carta/HojaCarta.astro` con la clase `solo-navidad` (la usan `/carta` y todas las `/menu/N`);
2. `src/styles/carta.css`;
3. la lista `ADORNOS` de `verify.mjs`.

`npm run verificar` falla si `/carta` o alguna página `/menu/N` se queda sin un adorno. En 2026 pasó: la web salió sin nieve, sin destellos y sin acebo dentro de la hoja, y se corrigió.

Si mejoras el arte base en `navidad.mjs`, el cambio llega al menú y al kit de marca. En el menú, corre `npm run imagenes`; en el kit, `npm run navidad:build`.

Para agregar **otra temporada** (por ejemplo, Fiestas Patrias):
1. Crea `../hot-yo'dog_landing/src/brand/seasons/<nombre>.mjs` tomando `navidad.mjs` como ejemplo.
2. Agrega los menús con números nuevos al final de `MENUS`.
3. Agrega el nombre a `NombreTemporada` y a `ARTE` en `src/data/temporada.ts`.
4. Copia el bloque de estilos `[data-temporada=navidad]` en `src/styles/carta.css`.
5. Agrega el botón en el selector de `src/pages/carta.astro` y en `public/designs.js`.

## 7. Otras partes de Hot Yo’dog con Navidad

Estas no dependen de `src/data/temporada.ts`; se cambian aparte:
- **Kit de marca** (`hot-yo'dog_landing`): tiene el selector Normal | Navidad. Siempre abre en Normal, salvo que la persona ya haya elegido Navidad en ese navegador o que el enlace lleve `?temporada=navidad`. Para compartir directo lo navideño, usa el enlace con `?temporada=navidad`.
- **App** (`hot-yodog_app`): Ajustes → Temporada. Cada dispositivo la cambia a mano en diciembre y de vuelta en enero.

## 8. Ideas pendientes para el próximo año

- Letrero imprimible con QR para el puesto que lleve a la página para pedir.
- Promoción navideña propia, distinta a la del resto del año, con texto e imagen.
- Variante de Año Nuevo o Reyes (1–6 de enero), con su propio número de menú.
