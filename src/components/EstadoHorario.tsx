import { useEffect, useState } from 'react';
import type { Turno } from '../data/negocio.ts';
import { estadoActual, type Estado } from '../lib/horario.ts';

interface Props {
  horario: readonly Turno[];
  zona: string;
  cerrados?: readonly string[];
  /** Texto que se ve antes de calcular el estado (y sin JavaScript). */
  resumen: string;
  className?: string;
}

const SIN_CERRADOS: readonly string[] = [];

/** "Abierto / Cierra pronto / Cerrado", calculado con la hora de Tuxtla, no la del teléfono. */
export default function EstadoHorario({ horario, zona, cerrados = SIN_CERRADOS, resumen, className = '' }: Props) {
  const [estado, setEstado] = useState<Estado | null>(null);

  useEffect(() => {
    const calcular = () => setEstado(estadoActual(horario, zona, cerrados));
    calcular();
    const id = window.setInterval(calcular, 30_000);
    return () => window.clearInterval(id);
  }, [horario, zona, cerrados]);

  const tono = !estado ? '' : estado.abierto ? (estado.porCerrar ? 'estado--pronto' : 'estado--abierto') : 'estado--cerrado';
  return (
    <p className={`estado ${tono} ${className}`.trim()} aria-live="polite">
      <span className="estado__punto" aria-hidden="true" />
      {estado ? (
        <span>
          <strong>{estado.etiqueta}</strong>
          {estado.detalle && <> · {estado.detalle}</>}
        </span>
      ) : (
        <span>{resumen}</span>
      )}
    </p>
  );
}
