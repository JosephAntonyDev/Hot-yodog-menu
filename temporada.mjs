/**
 * ═══════════════════════════════════════════════════════════════
 *  TEMPORADA — cambia aquí la temática del menú.
 *
 *  'normal'  → logo de siempre, sin adornos.
 *  'navidad' → Yoyo con gorro de Santa, focos, nieve, saludo
 *              «¡Felices fiestas!» y el tema verde pino.
 *
 *  Es la temporada con la que abre la web (la gente puede cambiarla con el
 *  selector). Para regresar a la normalidad (después del 6 de enero):
 *  pon 'normal', corre `node generate-social.mjs`, haz commit y push.
 *  El próximo diciembre, vuelve a poner 'navidad'. Todo lo navideño queda
 *  guardado: imágenes, páginas /menu/N y estilos.
 *
 *  Guía paso a paso: docs/TEMPORADA-NAVIDAD.md
 * ═══════════════════════════════════════════════════════════════
 */
export const TEMPORADA_ACTIVA = 'navidad';

/** Dirección pública del menú: la usan los QR. No uses localhost. */
export const SITIO = 'https://hot-yodog-menu.vercel.app';

/**
 * Cada menú tiene su página (SITIO/menu/N) y su imagen con un QR que abre esa
 * página. NO cambies ni reutilices números: los QR pueden estar impresos o
 * publicados. Para un diseño nuevo, agrégalo al final con el siguiente número.
 */
export const MENUS = [
  {n: 1, temporada: 'normal', tema: 'classic', promo: true, archivo: 'menu-clasico', nombre: 'Clásico'},
  {n: 2, temporada: 'normal', tema: 'red', promo: true, archivo: 'menu-rojo-blanco', nombre: 'Rojo y blanco'},
  {n: 3, temporada: 'normal', tema: 'white', promo: true, archivo: 'menu-blanco-rojo', nombre: 'Blanco y rojo'},
  {n: 4, temporada: 'normal', tema: 'classic', promo: false, archivo: 'menu-clasico-sin-promo', nombre: 'Clásico'},
  {n: 5, temporada: 'normal', tema: 'red', promo: false, archivo: 'menu-rojo-blanco-sin-promo', nombre: 'Rojo y blanco'},
  {n: 6, temporada: 'normal', tema: 'white', promo: false, archivo: 'menu-blanco-rojo-sin-promo', nombre: 'Blanco y rojo'},
  {n: 7, temporada: 'navidad', tema: 'pino', promo: true, archivo: 'menu-navidad-pino', nombre: 'Pino navideño'},
  {n: 8, temporada: 'navidad', tema: 'classic', promo: true, archivo: 'menu-navidad-clasico', nombre: 'Clásico navideño'},
  {n: 9, temporada: 'navidad', tema: 'red', promo: true, archivo: 'menu-navidad-rojo-blanco', nombre: 'Rojo y blanco navideño'},
  {n: 10, temporada: 'navidad', tema: 'white', promo: true, archivo: 'menu-navidad-blanco-rojo', nombre: 'Blanco y rojo navideño'},
  {n: 11, temporada: 'navidad', tema: 'pino', promo: false, archivo: 'menu-navidad-pino-sin-promo', nombre: 'Pino navideño'},
  {n: 12, temporada: 'navidad', tema: 'classic', promo: false, archivo: 'menu-navidad-clasico-sin-promo', nombre: 'Clásico navideño'},
  {n: 13, temporada: 'navidad', tema: 'red', promo: false, archivo: 'menu-navidad-rojo-blanco-sin-promo', nombre: 'Rojo y blanco navideño'},
  {n: 14, temporada: 'navidad', tema: 'white', promo: false, archivo: 'menu-navidad-blanco-rojo-sin-promo', nombre: 'Blanco y rojo navideño'},
];
