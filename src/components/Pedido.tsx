import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { ArticuloPedido } from '../data/menu.ts';
import type { Turno } from '../data/negocio.ts';
import { estadoActual, type Estado } from '../lib/horario.ts';
import { ICONOS, RELLENO, type NombreIcono } from '../lib/iconos.ts';

interface Props {
  catalogo: ArticuloPedido[];
  whatsapp: string;
  horario: readonly Turno[];
  zona: string;
  cerrados: readonly string[];
  metodosPago: readonly string[];
  domicilio: boolean;
  notaEnvio: string;
}

type Carrito = Record<string, number>;
type Entrega = 'domicilio' | 'recoger';
type Campo = 'nombre' | 'direccion' | 'pago';

const LLAVE = 'hotyodog-pedido-v1';
const DOGS = ['tradicional', 'combinado', 'especial'];
const fmt = (n: number) => `$${n.toLocaleString('es-MX')}`;

function Ico({ n, tam = 20 }: { n: NombreIcono; tam?: number }) {
  const solido = RELLENO.includes(n);
  return (
    <svg width={tam} height={tam} viewBox="0 0 24 24" aria-hidden="true" fill={solido ? 'currentColor' : 'none'}
      stroke={solido ? 'none' : 'currentColor'} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d={ICONOS[n]} />
    </svg>
  );
}

const leer = (): Carrito => {
  try {
    const v = JSON.parse(localStorage.getItem(LLAVE) ?? '{}');
    return v && typeof v === 'object' ? v : {};
  } catch {
    return {};
  }
};

/**
 * Carrito. Los botones "Agregar" del menú son HTML estático (data-agregar /
 * data-quitar); aquí se escuchan, se arma el pedido y el mensaje de WhatsApp.
 * Solo se guarda el carrito en este teléfono; nombre y dirección nunca se guardan.
 */
export default function Pedido({ catalogo, whatsapp, horario, zona, cerrados, metodosPago, domicilio, notaEnvio }: Props) {
  const porClave = useMemo(() => new Map(catalogo.map((p) => [p.clave, p])), [catalogo]);
  const [carrito, setCarrito] = useState<Carrito>({});
  const [aviso, setAviso] = useState('');
  const [toque, setToque] = useState(0);
  const [entrega, setEntrega] = useState<Entrega>(domicilio ? 'domicilio' : 'recoger');
  const [nombre, setNombre] = useState('');
  const [direccion, setDireccion] = useState('');
  const [pago, setPago] = useState('');
  const [pagaCon, setPagaCon] = useState('');
  const [notas, setNotas] = useState('');
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const [estado, setEstado] = useState<Estado | null>(null);
  const dialogo = useRef<HTMLDialogElement>(null);
  const cargado = useRef(false);

  useEffect(() => {
    const guardado = leer();
    setCarrito(Object.fromEntries(Object.entries(guardado).filter(([k, v]) => porClave.has(k) && Number(v) > 0)));
    cargado.current = true;
    document.documentElement.setAttribute('data-pedido-listo', '');
  }, [porClave]);

  useEffect(() => {
    const calcular = () => setEstado(estadoActual(horario, zona, cerrados));
    calcular();
    const id = window.setInterval(calcular, 30_000);
    return () => window.clearInterval(id);
  }, [horario, zona, cerrados]);

  // Guardar y reflejar cantidades en las tarjetas del menú.
  useEffect(() => {
    if (!cargado.current) return;
    try {
      localStorage.setItem(LLAVE, JSON.stringify(carrito));
    } catch {
      /* modo privado: el carrito funciona igual, solo no se recuerda */
    }
    document.documentElement.toggleAttribute('data-con-pedido', Object.keys(carrito).length > 0);
    document.querySelectorAll<HTMLElement>('[data-control]').forEach((c) => {
      const n = carrito[c.dataset.control!];
      const tarjeta = c.closest<HTMLElement>('.producto, .combo');
      for (const el of [c, tarjeta]) {
        if (!el) continue;
        if (n) el.dataset.cantidad = String(n);
        else delete el.dataset.cantidad;
      }
      const out = c.querySelector('output');
      if (out) out.textContent = String(n ?? 0);
    });
  }, [carrito]);

  const cambiar = useCallback((clave: string, delta: number) => {
    setCarrito((c) => {
      const n = Math.max(0, Math.min(50, (c[clave] ?? 0) + delta));
      const sig = { ...c };
      if (n) sig[clave] = n;
      else delete sig[clave];
      return sig;
    });
  }, []);

  // Un solo listener para todos los "Agregar", "+" y "−" del menú.
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const btn = (e.target as Element).closest<HTMLElement>('[data-agregar], [data-quitar]');
      if (!btn) return;
      const clave = btn.dataset.agregar ?? btn.dataset.quitar!;
      const p = porClave.get(clave);
      if (!p) return;
      e.preventDefault(); // "Agregar" es un enlace a WhatsApp solo para cuando no hay JavaScript
      const suma = btn.dataset.agregar ? 1 : -1;
      cambiar(clave, suma);
      setAviso(suma > 0 ? `Agregado: ${p.nombre}` : `Quitado: ${p.nombre}`);
      setToque((t) => t + 1);
      const control = btn.closest<HTMLElement>('[data-control]');
      if (control) {
        control.classList.remove('pulso');
        void control.offsetWidth;
        control.classList.add('pulso');
      }
      // Tras pasar de "Agregar" a − n +, deja el foco en el "+" para seguir con el teclado.
      if (btn.classList.contains('control__agregar')) {
        requestAnimationFrame(() => control?.querySelector<HTMLElement>('.control__pasos [data-agregar]')?.focus());
      }
    };
    document.addEventListener('click', onClick);
    return () => document.removeEventListener('click', onClick);
  }, [porClave, cambiar]);

  const lineas = Object.entries(carrito)
    .map(([clave, cantidad]) => ({ p: porClave.get(clave)!, cantidad }))
    .filter((l) => l.p)
    .sort((a, b) => catalogo.indexOf(a.p) - catalogo.indexOf(b.p));
  const piezas = lineas.reduce((n, l) => n + l.cantidad, 0);
  const total = lineas.reduce((n, l) => n + l.cantidad * l.p.precio, 0);

  useEffect(() => {
    if (piezas === 0) dialogo.current?.close();
  }, [piezas]);

  // Una sola sugerencia, fácil de ignorar.
  const combo = porClave.get('combo');
  const coca = porClave.get('coca');
  const tieneDog = DOGS.some((d) => carrito[d]);
  const sugerencia =
    combo && coca && carrito.combinado && !carrito.coca
      ? {
          texto: `Hazlo combo: con una Coca-Cola de vidrio te queda en ${fmt(combo.precio)} en lugar de ${fmt(porClave.get('combinado')!.precio + coca.precio)}.`,
          accion: 'Hacerlo combo',
          hacer: () => { cambiar('combinado', -1); cambiar('combo', 1); },
        }
      : coca && tieneDog && !carrito.coca && !carrito.combo
        ? { texto: `¿Le agregas una Coca-Cola de vidrio? ${fmt(coca.precio)}`, accion: 'Agregar Coca', hacer: () => cambiar('coca', 1) }
        : null;

  const abierto = estado?.abierto ?? true;
  const efectivo = pago === 'Efectivo';

  const mensaje = () => {
    const t = ['*Pedido Hot Yo’dog* 🌭'];
    if (!abierto && estado?.detalle) t.push(`_Pedido anticipado: ${estado.detalle.replace(/\.$/, '')}._`);
    t.push('');
    for (const l of lineas) t.push(`- ${l.cantidad}× ${l.p.nombre}${l.p.detalle ? ` (${l.p.detalle})` : ''} — ${fmt(l.cantidad * l.p.precio)}`);
    t.push('', `*Total: ${fmt(total)}*${entrega === 'domicilio' ? ' + envío' : ''}`);
    t.push(`*Entrega:* ${entrega === 'domicilio' ? 'A domicilio' : 'Paso a recoger'}`);
    if (nombre.trim()) t.push(`*Nombre:* ${nombre.trim()}`);
    if (entrega === 'domicilio' && direccion.trim()) t.push(`*Dirección:* ${direccion.trim()}`);
    if (pago) t.push(`*Pago:* ${pago}${efectivo && pagaCon.trim() ? ` (pago con $${pagaCon.trim().replace(/^\$/, '')})` : ''}`);
    if (notas.trim()) t.push(`*Notas:* ${notas.trim()}`);
    return t.join('\n');
  };

  const validar = () => {
    const e: Partial<Record<Campo, string>> = {};
    if (!nombre.trim()) e.nombre = 'Escribe tu nombre para saber de quién es el pedido.';
    if (entrega === 'domicilio' && direccion.trim().length < 6) e.direccion = 'Escribe la dirección y alguna referencia.';
    if (metodosPago.length > 0 && !pago) e.pago = 'Elige cómo vas a pagar.';
    setErrores(e);
    const primero = (['nombre', 'direccion', 'pago'] as Campo[]).find((c) => e[c]);
    if (primero) document.getElementById(`pedido-${primero}`)?.focus();
    return !primero;
  };

  const abrir = () => dialogo.current?.showModal();
  const cerrar = () => dialogo.current?.close();

  return (
    <>
      <p className="sr-only" aria-live="polite">{aviso}</p>
      {piezas > 0 && (
        <div className="barra-pedido no-imprimir" role="region" aria-label="Tu pedido">
          <button type="button" className="barra-pedido__btn" onClick={abrir} key={toque}>
            <span className="barra-pedido__icono"><Ico n="bolsa" /><b>{piezas}</b></span>
            <span className="barra-pedido__txt">Ver mi pedido</span>
            <span className="barra-pedido__total">{fmt(total)}</span>
          </button>
        </div>
      )}

      <dialog ref={dialogo} className="hoja" aria-labelledby="hoja-titulo"
        onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
        <form className="hoja__in" onSubmit={(e) => e.preventDefault()} noValidate>
          <header className="hoja__cabeza">
            <div>
              <p className="hoja__ceja">Hot Yo’dog · comanda</p>
              <h2 id="hoja-titulo">Tu pedido</h2>
            </div>
            <button type="button" className="hoja__cerrar" onClick={cerrar} aria-label="Cerrar"><Ico n="cerrar" /></button>
          </header>

          {!abierto && estado && (
            <p className="hoja__cerrado">
              <Ico n="reloj" tam={18} />
              <span><strong>{estado.etiqueta}.</strong> Puedes dejar tu pedido: {estado.detalle} y te confirmamos por WhatsApp.</span>
            </p>
          )}

          <ul className="hoja__lista">
            {lineas.map(({ p, cantidad }) => (
              <li key={p.clave} className="linea">
                <div className="linea__info">
                  <span className="linea__nombre">{p.nombre}</span>
                  {p.detalle && <span className="linea__det">{p.detalle}</span>}
                  <span className="linea__det">{fmt(p.precio)} c/u</span>
                </div>
                <div className="contador" role="group" aria-label={`Cantidad: ${p.nombre}`}>
                  <button type="button" onClick={() => cambiar(p.clave, -1)} aria-label={`Quitar uno: ${p.nombre}`}><Ico n="menos" tam={18} /></button>
                  <output aria-live="polite">{cantidad}</output>
                  <button type="button" onClick={() => cambiar(p.clave, 1)} aria-label={`Agregar otro: ${p.nombre}`}><Ico n="mas" tam={18} /></button>
                </div>
                <span className="linea__sub">{fmt(p.precio * cantidad)}</span>
              </li>
            ))}
          </ul>

          {sugerencia && (
            <div className="sugerencia">
              <p>{sugerencia.texto}</p>
              <button type="button" onClick={sugerencia.hacer}><Ico n="mas" tam={16} /> {sugerencia.accion}</button>
            </div>
          )}

          {domicilio && (
            <fieldset className="opciones opciones--2">
              <legend>¿Cómo lo quieres?</legend>
              {(['domicilio', 'recoger'] as Entrega[]).map((op) => (
                <label key={op} className={entrega === op ? 'activa' : ''}>
                  <input type="radio" name="entrega" checked={entrega === op} onChange={() => setEntrega(op)} />
                  <Ico n={op === 'domicilio' ? 'moto' : 'bolsa'} /> {op === 'domicilio' ? 'A domicilio' : 'Paso a recoger'}
                </label>
              ))}
            </fieldset>
          )}

          <div className="campos">
            <div className={`campo${errores.nombre ? ' con-error' : ''}`}>
              <label htmlFor="pedido-nombre"><span>Tu nombre</span></label>
              <input id="pedido-nombre" value={nombre} onChange={(e) => { setNombre(e.target.value); setErrores((x) => ({ ...x, nombre: undefined })); }}
                autoComplete="given-name" maxLength={60} required aria-invalid={!!errores.nombre}
                aria-describedby={errores.nombre ? 'err-nombre' : undefined} />
              {errores.nombre && <em id="err-nombre">{errores.nombre}</em>}
            </div>
            {entrega === 'domicilio' && (
              <div className={`campo${errores.direccion ? ' con-error' : ''}`}>
                <label htmlFor="pedido-direccion"><span>Dirección y referencias</span></label>
                <textarea id="pedido-direccion" value={direccion} onChange={(e) => { setDireccion(e.target.value); setErrores((x) => ({ ...x, direccion: undefined })); }}
                  autoComplete="street-address" rows={2} maxLength={240} required aria-invalid={!!errores.direccion}
                  aria-describedby={errores.direccion ? 'err-direccion' : undefined}
                  placeholder="Calle, número, colonia y una referencia (portón negro, frente a…)" />
                {errores.direccion && <em id="err-direccion">{errores.direccion}</em>}
              </div>
            )}
          </div>

          {metodosPago.length > 0 && (
            <fieldset className={`opciones opciones--${Math.min(metodosPago.length, 3)}${errores.pago ? ' con-error' : ''}`}
              aria-describedby={errores.pago ? 'err-pago' : undefined}>
              <legend>¿Cómo pagas?</legend>
              {metodosPago.map((m, i) => (
                <label key={m} className={pago === m ? 'activa' : ''}>
                  <input id={i === 0 ? 'pedido-pago' : undefined} type="radio" name="pago" checked={pago === m}
                    onChange={() => { setPago(m); setErrores((x) => ({ ...x, pago: undefined })); }} />
                  <Ico n="pago" /> {m}
                </label>
              ))}
              {errores.pago && <em id="err-pago">{errores.pago}</em>}
            </fieldset>
          )}

          <div className="campos">
            {efectivo && (
              <label>
                <span>¿Con cuánto pagas? <small>(opcional, para llevar cambio)</small></span>
                <input value={pagaCon} onChange={(e) => setPagaCon(e.target.value.replace(/[^\d$.,]/g, ''))} inputMode="numeric" maxLength={8} placeholder="Ej. 200" />
              </label>
            )}
            <label>
              <span>Notas <small>(opcional)</small></span>
              <input value={notas} onChange={(e) => setNotas(e.target.value)} maxLength={160} placeholder="Ej. uno sin cebolla" />
            </label>
          </div>

          <div className="hoja__total">
            <span>Total</span>
            <strong>{fmt(total)}</strong>
          </div>
          <p className="hoja__nota">
            {entrega === 'domicilio' ? `${notaEnvio} Te lo confirmamos por WhatsApp.` : 'Te avisamos por WhatsApp cuando esté listo.'}
          </p>

          <div className="hoja__acciones">
            <a className="boton boton--primario boton--enviar" href={`https://wa.me/${whatsapp}?text=${encodeURIComponent(mensaje())}`}
              target="_blank" rel="noopener" onClick={(e) => { if (!validar()) e.preventDefault(); }}>
              <Ico n="whatsapp" /> {abierto ? 'Enviar pedido por WhatsApp' : 'Enviar pedido anticipado'}
            </a>
            <button type="button" className="hoja__vaciar" onClick={() => { setCarrito({}); setAviso('Pedido vaciado'); cerrar(); }}>Vaciar pedido</button>
          </div>
        </form>
      </dialog>
    </>
  );
}
