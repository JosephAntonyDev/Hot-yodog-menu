import { DIAS, type Turno } from '../data/negocio.ts';

const aMinutos = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

const NBSP = '\u00a0'; // espacio que no se corta

/**
 * "19:20" → "7:20 p. m." · "23:00" → "11 p. m." (como se escribe en México).
 * Lleva espacios que no se cortan, para que "p. m." nunca quede partido en dos líneas.
 */
export function hora12(hhmm: string): string {
  const [h, m] = hhmm.split(':').map(Number);
  const sufijo = h >= 12 ? `p.${NBSP}m.` : `a.${NBSP}m.`;
  const h12 = h % 12 || 12;
  return m ? `${h12}:${String(m).padStart(2, '0')}${NBSP}${sufijo}` : `${h12}${NBSP}${sufijo}`;
}

/** Día, fecha ("AAAA-MM-DD") y minuto actuales en la zona del negocio (no en la del visitante). */
export function ahoraEn(zona: string, fecha = new Date()) {
  const partes = new Intl.DateTimeFormat('en-US', {
    timeZone: zona,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(fecha);
  const get = (t: string) => partes.find((p) => p.type === t)?.value ?? '0';
  const anio = Number(get('year')), mes = Number(get('month')), diaMes = Number(get('day'));
  return {
    dia: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday')),
    minuto: Number(get('hour')) * 60 + Number(get('minute')),
    anio,
    mes,
    diaMes,
    hoy: `${anio}-${String(mes).padStart(2, '0')}-${String(diaMes).padStart(2, '0')}`,
  };
}

function masDias(base: { anio: number; mes: number; diaMes: number }, n: number) {
  const d = new Date(Date.UTC(base.anio, base.mes - 1, base.diaMes + n));
  return { fecha: d.toISOString().slice(0, 10), dia: d.getUTCDay(), diaMes: d.getUTCDate() };
}

export interface Estado {
  abierto: boolean;
  /** Cierra en menos de 30 minutos. */
  porCerrar: boolean;
  etiqueta: string; // "Abierto", "Cierra pronto", "Cerrado"
  detalle: string; // "cierra a las 11:30 p. m.", "abrimos mañana a las 7:20 p. m."
}

export function estadoActual(horario: readonly Turno[], zona: string, cerrados: readonly string[] = [], fecha = new Date()): Estado {
  const ahora = ahoraEn(zona, fecha);
  const descansoHoy = cerrados.includes(ahora.hoy);
  const hoy = descansoHoy ? undefined : horario.find((t) => t.dia === ahora.dia);
  if (hoy) {
    const abre = aMinutos(hoy.abre), cierra = aMinutos(hoy.cierra);
    if (ahora.minuto >= abre && ahora.minuto < cierra) {
      const porCerrar = cierra - ahora.minuto <= 30;
      return {
        abierto: true,
        porCerrar,
        etiqueta: porCerrar ? 'Cierra pronto' : 'Abierto',
        detalle: `${porCerrar ? 'hasta' : 'cierra a'} las ${hora12(hoy.cierra)}`,
      };
    }
    if (ahora.minuto < abre) {
      return { abierto: false, porCerrar: false, etiqueta: 'Cerrado', detalle: `abrimos hoy a las ${hora12(hoy.abre)}` };
    }
  }
  for (let i = 1; i <= 60; i++) {
    const d = masDias(ahora, i);
    const t = horario.find((x) => x.dia === d.dia);
    if (t && !cerrados.includes(d.fecha)) {
      const cuando = i === 1 ? 'mañana' : `el ${DIAS[d.dia].toLowerCase()} ${d.diaMes}`;
      return {
        abierto: false,
        porCerrar: false,
        etiqueta: descansoHoy ? 'Hoy descansamos' : 'Cerrado',
        detalle: `abrimos ${cuando} a las ${hora12(t.abre)}`,
      };
    }
  }
  return { abierto: false, porCerrar: false, etiqueta: 'Cerrado', detalle: '' };
}

/** ¿Hoy (zona del negocio) está entre `desde` y `hasta`, incluidos? */
export function vigente(desde: string, hasta: string, zona: string, fecha = new Date()) {
  const { hoy } = ahoraEn(zona, fecha);
  return hoy >= desde && hoy <= hasta;
}

const lista = (nombres: string[]) =>
  nombres.length === 1
    ? nombres[0]
    : `${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)!.toLowerCase()}`.replace(/, (\p{Lu})/gu, (_, l) => `, ${l.toLowerCase()}`);

/**
 * Horario agrupado para mostrar: [{ dias: "Martes a sábado", horas: "7:20 p. m. – 11:30 p. m." }]
 * y los días sin servicio: "Domingo y lunes".
 */
export function horarioAgrupado(horario: readonly Turno[]) {
  const grupos: { dias: number[]; abre: string; cierra: string }[] = [];
  for (const t of [...horario].sort((a, b) => a.dia - b.dia)) {
    const ultimo = grupos.at(-1);
    if (ultimo && ultimo.abre === t.abre && ultimo.cierra === t.cierra && ultimo.dias.at(-1) === t.dia - 1) ultimo.dias.push(t.dia);
    else grupos.push({ dias: [t.dia], abre: t.abre, cierra: t.cierra });
  }
  const turnos = grupos.map((g) => {
    const nombres = g.dias.map((d) => DIAS[d]);
    const dias = nombres.length > 2 ? `${nombres[0]} a ${nombres.at(-1)!.toLowerCase()}` : lista(nombres);
    return { dias, horas: `${hora12(g.abre)} – ${hora12(g.cierra)}`, diasNum: g.dias };
  });
  const sinServicio = DIAS.map((_, i) => i).filter((d) => !horario.some((t) => t.dia === d));
  return { turnos, cerrado: sinServicio.length ? lista(sinServicio.map((d) => DIAS[d])) : '' };
}

/** Resumen de una línea: "Martes a sábado · 7:20 p. m. – 11:30 p. m." */
export const resumenHorario = (horario: readonly Turno[]) =>
  horarioAgrupado(horario).turnos.map((t) => `${t.dias} · ${t.horas}`).join(' / ');
