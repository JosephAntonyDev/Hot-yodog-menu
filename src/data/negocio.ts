/**
 * ═══════════════════════════════════════════════════════════════
 *  DATOS DEL NEGOCIO — teléfono, horario, dirección, envío y pago.
 *  Guarda, haz commit y push: Vercel publica solo en ~1 minuto.
 *  Si cambias algo que sale en las imágenes (teléfono, horario,
 *  dirección), corre también `npm run imagenes`.
 * ═══════════════════════════════════════════════════════════════
 */

export type DiaSemana = 0 | 1 | 2 | 3 | 4 | 5 | 6; // 0 = domingo … 6 = sábado

export interface Turno {
  dia: DiaSemana;
  abre: string; // "HH:MM" en 24 h, hora de Tuxtla
  cierra: string;
}

export interface Aviso {
  desde: string; // "AAAA-MM-DD"
  hasta: string;
  titulo: string;
  texto: string;
}

const direccion = ['Carretera Villaflores entre 14 y 15 Sur Oriente', 'Tuxtla Gutiérrez, México, 29080'] as const;

export const negocio = {
  nombre: 'Hot Yo’dog',
  lema: 'Hot dogs al vapor, estilo Tapachula.',
  frase: 'El sabor de Tapachula, entre dos panes.',
  ciudad: 'Tuxtla Gutiérrez, Chiapas',

  telefono: {
    visible: '+52 1 961 850 6268',
    tel: '+529618506268', // enlace "Llamar"
    whatsapp: '5219618506268', // formato wa.me: país + número, sin "+" ni espacios
  },

  direccion: {
    lineas: direccion,
    mapa: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(direccion.join(', '))}`,
  },

  zonaHoraria: 'America/Mexico_City', // Chiapas: hora del centro, sin horario de verano
  /** Martes a sábado, 7:20 p. m. a 11:30 p. m. */
  horario: [2, 3, 4, 5, 6].map((dia) => ({ dia, abre: '19:20', cierra: '23:30' })) as Turno[],

  /**
   * Días sin servicio (descansos, vacaciones, festivos), "AAAA-MM-DD".
   * Ese día la web dice "Cerrado" y el "abrimos el…" se los salta.
   */
  diasCerrados: [] as readonly string[],

  /** Avisos arriba del menú; solo se ven entre `desde` y `hasta` (incluidos). */
  avisos: [] as readonly Aviso[],

  domicilio: {
    disponible: true,
    nota: 'El envío tiene un costo extra según tu ubicación.',
  },

  /**
   * Formas de pago que se ofrecen al pedir. Deja la lista vacía para no
   * preguntar. Puedes agregar 'Tarjeta' si llevan terminal.
   */
  pago: {
    metodos: ['Efectivo', 'Transferencia'] as readonly string[],
  },

  /** Redes: deja '' las que no existan (no se muestran). */
  redes: {
    facebook: 'https://www.facebook.com/profile.php?id=61593156341221',
    instagram: '',
    tiktok: '',
  },
} as const;

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'] as const;

export const waLink = (mensaje?: string) =>
  `https://wa.me/${negocio.telefono.whatsapp}${mensaje ? `?text=${encodeURIComponent(mensaje)}` : ''}`;
