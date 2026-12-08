/**
 * ═══════════════════════════════════════════════════════════════
 *  MENÚ — productos, descripciones, precios y promoción.
 *
 *  • Cambiar un precio: modifica `precio` (pesos MXN, sin el signo $).
 *  • Ocultar algo agotado sin borrarlo: `disponible: false`.
 *  • Apagar la promoción: `promo.activa = false`.
 *
 *  De aquí salen la web para pedir, la carta (/carta), las páginas
 *  /menu/N y las imágenes descargables. Después de cambiar algo:
 *  `npm run imagenes` para rehacer las imágenes, luego commit y push.
 * ═══════════════════════════════════════════════════════════════
 */

export type IdProducto = 'tradicional' | 'combinado' | 'especial' | 'coca';

export interface Producto {
  id: IdProducto;
  nombre: string;
  /** Frase completa, como sale en la carta impresa. */
  descripcion: string;
  ingredientes: readonly string[];
  precio: number;
  /** Detalle corto honesto (no inventar "el más vendido" sin datos). */
  sello?: string;
  foto?: 'hotdog' | 'coca';
  disponible?: boolean;
}

export interface Categoria {
  id: string;
  numero: string;
  nombre: string;
  nota?: string;
  productos: readonly Producto[];
}

export const categorias: readonly Categoria[] = [
  {
    id: 'hot-dogs',
    numero: '01',
    nombre: 'Hot yo’dogs',
    nota: 'Al vapor',
    productos: [
      {
        id: 'tradicional',
        nombre: 'Tradicional',
        descripcion: 'Salchicha, jamón, tomate y cebolla.',
        ingredientes: ['Salchicha', 'Jamón', 'Tomate', 'Cebolla'],
        precio: 35,
        sello: 'El de siempre',
        foto: 'hotdog',
      },
      {
        id: 'combinado',
        nombre: 'Combinado',
        descripcion: 'Salchicha, jamón, pollo, tomate y cebolla.',
        ingredientes: ['Salchicha', 'Jamón', 'Pollo', 'Tomate', 'Cebolla'],
        precio: 45,
        sello: 'Con pollo',
      },
      {
        id: 'especial',
        nombre: 'Hot dog especial',
        descripcion: 'Jamón, salchicha, pollo, quesillo, tomate y cebolla.',
        ingredientes: ['Jamón', 'Salchicha', 'Pollo', 'Quesillo', 'Tomate', 'Cebolla'],
        precio: 55,
        sello: 'El más completo',
      },
    ],
  },
  {
    id: 'bebidas',
    numero: '02',
    nombre: 'Para acompañar',
    productos: [
      {
        id: 'coca',
        nombre: 'Coca-Cola de vidrio',
        descripcion: 'Presentación en botella de vidrio.',
        ingredientes: [],
        precio: 35,
        foto: 'coca',
      },
    ],
  },
];

export const promo = {
  activa: true,
  etiqueta: 'Promoción especial',
  nombre: 'Hot dog combinado + Coca-Cola de vidrio',
  descripcion: 'Un hot dog combinado y una Coca-Cola de vidrio.',
  precio: 70,
  incluye: ['combinado', 'coca'] as readonly IdProducto[],
};

export const productos = categorias.flatMap((c) => c.productos);
export const producto = (id: IdProducto) => productos.find((p) => p.id === id)!;
export const visible = (p: Producto) => p.disponible !== false;

/** Lo que costaría el combo pidiendo cada cosa por separado. */
export const precioSeparado = promo.incluye.reduce((n, id) => n + producto(id).precio, 0);
export const ahorroPromo = precioSeparado - promo.precio;

/** Lo que el carrito puede pedir: productos visibles y, si está activa, la promoción. */
export interface ArticuloPedido {
  clave: string;
  nombre: string;
  detalle?: string;
  precio: number;
}
export const catalogoPedido: ArticuloPedido[] = [
  ...(promo.activa ? [{ clave: 'combo', nombre: 'Combo', detalle: promo.nombre, precio: promo.precio }] : []),
  ...productos.filter(visible).map((p) => ({ clave: p.id, nombre: p.nombre, precio: p.precio })),
];
