// Verificación local: npm run build && npm run verificar
// Revisa lo que se publica (dist/): la página para pedir, la carta (/carta), las 14 páginas
// /menu/N, las imágenes descargables (lee el QR de cada PNG) y la configuración de Vercel.
// Los datos salen de src/data/*.ts, así que si cambias un precio u horario y no reconstruyes,
// aquí lo verás.
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import jsQR from 'jsqr';
import {TEMPORADA_ACTIVA, SITIO, MENUS} from './src/data/temporada.ts';
import {negocio} from './src/data/negocio.ts';
import {categorias, promo, productos, visible, catalogoPedido, ahorroPromo, precioSeparado} from './src/data/menu.ts';
import {horarioAgrupado} from './src/lib/horario.ts';

assert(fs.existsSync('dist/index.html'), 'No existe dist/: corre primero npm run build');
const read = (f) => fs.readFileSync(f, 'utf8');
const decode = (s) => s.replaceAll('&amp;', '&').replaceAll('&#39;', "'").replaceAll('&quot;', '"');
const estilos = (doc) => [...doc.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
const index = read('dist/index.html');
const carta = read('dist/carta.html');
const tel = `tel:${negocio.telefono.tel}`;
const wa = `https://wa.me/${negocio.telefono.whatsapp}`;
const {turnos, cerrado} = horarioAgrupado(negocio.horario);

// ---------- Datos ----------
assert(['normal', 'navidad'].includes(TEMPORADA_ACTIVA), 'TEMPORADA_ACTIVA debe ser normal o navidad');
assert.deepEqual(MENUS.map((m) => m.n), MENUS.map((_, i) => i + 1), 'Los números de menú deben ser 1..N sin huecos');
assert.equal(new Set(MENUS.map((m) => m.archivo)).size, MENUS.length, 'Archivos de menú repetidos');
assert.equal(new Set(catalogoPedido.map((a) => a.clave)).size, catalogoPedido.length, 'Claves del pedido repetidas');
for (const p of productos) assert(Number.isInteger(p.precio) && p.precio > 0, `${p.nombre}: precio inválido`);
if (promo.activa) assert(ahorroPromo > 0, `La promoción ($${promo.precio}) no ahorra nada frente a $${precioSeparado} por separado`);

// ---------- Enlaces, imágenes y estilos de cada página ----------
const redes = Object.values(negocio.redes).filter(Boolean);
const HOSTS = new Set(['wa.me', new URL(negocio.direccion.mapa).hostname, new URL(SITIO).hostname, ...redes.map((r) => new URL(r).hostname)]);
function destino(ref) {
  const limpio = ref.split('#')[0].split('?')[0];
  if (limpio === '/') return 'dist/index.html';
  const p = `dist/${limpio.slice(1)}`;
  if (fs.existsSync(p) && fs.statSync(p).isFile()) return p;
  return path.extname(limpio) ? p : `${p}.html`; // cleanUrls: /carta → carta.html, /menu/7 → menu/7.html
}
function revisarEnlaces(archivo, doc) {
  const refs = [];
  for (const [, attr, valor] of doc.matchAll(/\s(href|src|srcset|component-url|renderer-url)="([^"]*)"/g)) {
    if (attr === 'srcset') refs.push(...valor.split(',').map((s) => s.trim().split(/\s+/)[0]));
    else refs.push(decode(valor));
  }
  for (const [, ref] of estilos(doc).matchAll(/url\((?!data:)['"]?([^'")]+)['"]?\)/g)) refs.push(ref);
  for (const ref of refs) {
    if (ref.startsWith('#')) assert(doc.includes(`id="${ref.slice(1)}"`), `${archivo}: falta el ancla ${ref}`);
    else if (ref.startsWith('https://')) assert(HOSTS.has(new URL(ref).hostname), `${archivo}: dominio inesperado ${ref}`);
    else if (ref.startsWith('tel:')) assert.equal(ref, tel, `${archivo}: teléfono distinto`);
    else {
      assert(ref.startsWith('/'), `${archivo}: ruta relativa «${ref}»; usa rutas que empiecen con / para que sirvan en /menu/N`);
      const f = destino(ref);
      assert(fs.existsSync(f), `${archivo}: no existe ${ref}`);
      const ancla = ref.split('#')[1];
      if (ancla) assert(read(f).includes(`id="${ancla}"`), `${archivo}: ${ref} apunta a un ancla que no existe`);
    }
  }
  for (const [, href] of doc.matchAll(/href="(https:\/\/wa\.me\/[^"]*)"/g))
    assert(href.startsWith(`${wa}?text=`) || href === wa, `${archivo}: enlace de WhatsApp a otro número: ${href}`);
}

// ---------- Página para pedir (/) ----------
revisarEnlaces('index.html', index);
assert(index.includes(`<html lang="es-MX" data-temporada="${TEMPORADA_ACTIVA}">`), 'index: no está en la temporada activa');
assert(index.includes(`<link rel="canonical" href="${SITIO}/">`), 'index: canonical');
for (const a of catalogoPedido) {
  const boton = index.match(new RegExp(`<a class="control__agregar" href="([^"]+)"[^>]*data-agregar="${a.clave}"`));
  assert(boton, `index: falta el botón Agregar de «${a.nombre}»`);
  assert(boton[1].startsWith(`${wa}?text=`), `index: «${a.nombre}» no abre WhatsApp si falla JavaScript`);
}
for (const p of productos.filter(visible)) {
  assert(index.includes(`>${p.nombre}<`), `index: falta ${p.nombre}`);
  assert(index.includes(`<span class="sr-only">${p.precio} pesos</span>`), `index: falta el precio de ${p.nombre}`);
}
if (promo.activa) {
  assert(index.includes(`<span class="sr-only">${promo.precio} pesos</span>`), 'index: falta el precio de la promoción');
  assert(index.includes(`$${ahorroPromo}`) && index.includes(`$${precioSeparado}`), 'index: falta el ahorro de la promoción');
}
assert(/<astro-island[^>]*component-url="\/_astro\/Pedido\.[^"]+\.js"/.test(index), 'index: falta el carrito (Pedido)');
for (const t of [turnos[0].dias, turnos[0].horas, ...negocio.direccion.lineas, negocio.telefono.visible])
  assert(index.includes(t), `index: falta «${t}»`);
for (const d of ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"]) assert(index.includes(`>${d}`), `index: falta ${d} en el horario`);
assert(index.includes(`href="${tel}"`), 'index: falta el enlace para llamar');
for (const viejo of ['6:30', 'Lunes a domingo', 'SEMANA DE APERTURA', 'bing.com']) assert(!index.includes(viejo), `index: texto viejo «${viejo}»`);
assert(!/horchata/i.test(index), 'index: la horchata ya no está en el menú');

const ld = JSON.parse(index.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
assert.equal(ld['@type'], 'Restaurant', 'JSON-LD: tipo');
assert.equal(ld.telephone, negocio.telefono.tel, 'JSON-LD: teléfono');
assert.equal(ld.address?.postalCode, '29080', 'JSON-LD: código postal');
assert.equal(ld.url, `${SITIO}/`, 'JSON-LD: url');
assert.deepEqual(ld.sameAs, redes, 'JSON-LD: redes sociales');
assert.equal(ld.paymentAccepted, negocio.pago.metodos.join(', '), 'JSON-LD: formas de pago');
for (const r of redes) assert(index.includes(`href="${r.replaceAll('&', '&amp;')}"`) || index.includes(`href="${r}"`), `index: falta el enlace a ${r}`);

// ---------- Imágenes para compartir ----------
const meta = async (f) => sharp(f).metadata();
assert(index.includes(`<meta property="og:image" content="${SITIO}/og-image.jpg">`), 'index: og:image');
const og = await meta('dist/og-image.jpg');
assert(og.width === 1200 && og.height === 630, 'og-image.jpg debe medir 1200×630');
assert(fs.statSync('dist/og-image.jpg').size < 300 * 1024, 'og-image.jpg pesa 300 KB o más (WhatsApp podría no mostrarla)');
assert.equal((await meta('dist/apple-touch-icon.png')).width, 180, 'apple-touch-icon.png debe medir 180 px');
assert.equal((await meta('dist/favicon-32.png')).width, 32, 'favicon-32.png debe medir 32 px');
assert(fs.existsSync('dist/404.html'), 'Falta 404.html');

// ---------- Carta (/carta) ----------
revisarEnlaces('carta.html', carta);
assert(carta.includes(`<html lang="es-MX" data-temporada="${TEMPORADA_ACTIVA}">`), 'carta: no está en la temporada activa');
assert(carta.includes(`<link rel="canonical" href="${SITIO}/carta">`), 'carta: canonical');
assert(carta.includes('src="/designs.js"'), 'carta: falta el selector de diseños');
for (const s of ['normal', 'navidad']) assert(carta.includes(`data-season="${s}"`), `carta: falta el botón de temporada ${s}`);
for (const t of ['classic', 'red', 'white', 'pino']) assert(carta.includes(`data-theme="${t}"`), `carta: falta el diseño ${t}`);
assert(carta.includes('data-promo="true"') && carta.includes('data-promo="false"'), 'carta: faltan los botones de promoción');
for (const t of [turnos[0].dias, cerrado, ...negocio.direccion.lineas, negocio.telefono.visible]) assert(carta.includes(t), `carta: falta «${t}»`);
for (const c of categorias) for (const p of c.productos.filter(visible))
  assert(carta.includes(`<span class="sr-only">${p.precio} pesos</span>`) && carta.includes(`>${p.nombre}<`), `carta: falta ${p.nombre}`);

const css = estilos(carta);
assert(css.includes('.theme-pino') && css.includes('[data-temporada=navidad]'), 'carta: faltan los estilos navideños');
assert(css.includes('.no-promo .opening{display:none!important}'), 'carta: «Sin promo» debe ocultar la promoción');

// ---------- Navidad: la hoja web lleva los mismos adornos que las imágenes ----------
// Si agregas un adorno a las imágenes (generate-social.mjs), agrégalo a esta lista, a
// src/components/carta/HojaCarta.astro y a src/styles/carta.css. Como /carta y /menu/N usan
// el mismo componente, ninguna página se queda sin él.
const ADORNOS = [
  {nombre: 'focos con estrella al centro', css: ['/assets/navidad/focos.svg', '/assets/navidad/destello.svg']},
  {nombre: 'nieve dentro de la hoja', css: ['/assets/navidad/nieve-hoja.svg', '/assets/navidad/nieve-hoja-azul.svg']},
  {nombre: 'nieve en la promoción', css: ['/assets/navidad/nieve.svg', '/assets/navidad/nieve-roja.svg']},
  {nombre: 'saludo', hoja: 'class="saludo solo-navidad"', regla: /html\[data-temporada=navidad\] \.saludo\{[^}]*display:flex!important/},
  {nombre: 'destellos junto al título', hoja: 'class="destellos solo-navidad"', regla: /html\[data-temporada=navidad\] \.destellos\{[^}]*display:inline-block!important/},
  {nombre: 'acebo junto a Hot yo’dogs', hoja: 'class="acebo solo-navidad"', regla: /html\[data-temporada=navidad\] \.acebo\{[^}]*display:block!important/},
];
function revisarAdornos(archivo, doc) {
  const c = estilos(doc);
  for (const a of ADORNOS) {
    for (const u of a.css ?? []) assert(c.includes(u), `${archivo}: falta «${a.nombre}» en los estilos (${u})`);
    if (a.regla) assert(a.regla.test(c), `${archivo}: «${a.nombre}» no se muestra en Navidad`);
    if (a.hoja) assert(doc.includes(a.hoja), `${archivo}: falta «${a.nombre}» en la hoja`);
  }
}
revisarAdornos('carta.html', carta);
for (const m of MENUS.filter((m) => m.temporada === 'navidad')) {
  const svg = read(`dist/downloads/${m.archivo}.svg`);
  assert(svg.includes('#2E7D4F') && svg.includes('#F2BD62'), `${m.archivo}: la imagen perdió el acebo o los destellos`);
}

// ---------- Logos ----------
const logo = read('dist/assets/logo-principal.svg');
const inverso = read('dist/assets/logo-rojo-blanco.svg');
const corte = logo.indexOf('<g transform="translate(286 49)">');
assert(corte > 0, 'logo-principal.svg cambió de estructura');
assert.equal(inverso.slice(0, corte), logo.slice(0, corte), 'La mascota no debe cambiar de color con las letras');
assert.equal((inverso.slice(0, corte).match(/#A9322A/g) || []).length, 2, 'La mascota conserva nariz y salchicha rojas');
assert(!inverso.slice(corte).includes('#A9322A'), 'Las letras del logo inverso deben ser blancas');
for (const f of ['logo-navidad', 'logo-navidad-letras-blancas', 'simbolo-yoyo-navidad', 'focos', 'nieve', 'nieve-azul'])
  assert(fs.existsSync(`dist/assets/navidad/${f}.svg`), `Falta assets/navidad/${f}.svg`);

// ---------- 14 menús numerados (imagen + QR + página /menu/N) ----------
const QR = {x: 786, y: 1506, size: 214};
for (const m of MENUS) {
  const url = `${SITIO}/menu/${m.n}`;
  const base = `dist/downloads/${m.archivo}`;
  const png = fs.readFileSync(`${base}.png`);
  assert.equal(png.readUInt32BE(16), 1080, `${m.archivo}: ancho`);
  assert.equal(png.readUInt32BE(20), 1920, `${m.archivo}: alto`);
  assert(fs.existsSync(`${base}-preview.webp`), `${m.archivo}: falta la vista previa`);
  assert(read(`${base}.svg`).includes(`data-url="${url}"`), `${m.archivo}: el QR no apunta a ${url}`);
  const {data, info} = await sharp(png)
    .extract({left: QR.x - 10, top: QR.y - 10, width: QR.size + 20, height: QR.size + 20})
    .resize((QR.size + 20) * 2).ensureAlpha().raw().toBuffer({resolveWithObject: true});
  assert.equal(jsQR(new Uint8ClampedArray(data), info.width, info.height)?.data, url, `${m.archivo}: el QR del PNG no se lee como ${url}`);

  const archivo = `menu/${m.n}.html`;
  const page = read(`dist/${archivo}`);
  revisarEnlaces(archivo, page);
  assert(page.includes(`<html lang="es-MX" data-temporada="${m.temporada}">`), `${archivo}: temporada`);
  const clases = ['menu-page', m.tema !== 'classic' && `theme-${m.tema}`, !m.promo && 'no-promo'].filter(Boolean).join(' ');
  assert(page.includes(`<body class="${clases}">`), `${archivo}: clases del body (esperaba «${clases}»)`);
  assert(page.includes(`<link rel="canonical" href="${url}">`), `${archivo}: canonical`);
  assert(!page.includes('designs.js'), `${archivo}: no debe cargar el selector de diseños`);
  assert(page.includes('class="opening'), `${archivo}: falta el bloque de promoción (se oculta con .no-promo)`);
  assert(/class="pedir-en-linea"[^>]*href="\/#menu"|href="\/#menu"[^>]*class="pedir-en-linea"/.test(page), `${archivo}: falta el botón para armar el pedido`);
  revisarAdornos(archivo, page);
  assert(carta.includes(`href="/menu/${m.n}"`) && carta.includes(`href="/downloads/${m.archivo}.png"`), `carta: falta la tarjeta del menú ${m.n}`);
}
assert.equal(fs.readdirSync('dist/menu').filter((f) => f.endsWith('.html')).length, MENUS.length, 'Sobran o faltan páginas en dist/menu');

// ---------- Detalles de diseño de las imágenes ----------
const blanco = read('dist/downloads/menu-blanco-rojo.svg');
assert(blanco.includes('<rect width="1080" height="1920" fill="#FFFFFF"/>'), 'Blanco y rojo: fondo');
assert(blanco.includes('height="216" rx="12" fill="#A9322A"'), 'Blanco y rojo: caja de promoción');
const blancoSinPromo = read('dist/downloads/menu-blanco-rojo-sin-promo.svg');
assert(!blancoSinPromo.includes('height="216" rx="12" fill="#A9322A"'), 'Sin promo no lleva caja de promoción');
assert(blancoSinPromo.includes('id="mark"'), 'Sin promo lleva la mascota Yoyo');
assert(!read('dist/downloads/menu-navidad-pino-sin-promo.svg').includes('height="216" rx="12"'), 'Navidad sin promo no lleva caja de promoción');

// ---------- Vercel ----------
const vercel = JSON.parse(read('vercel.json'));
assert.equal(vercel.framework, 'astro', 'vercel.json: framework debe ser astro');
assert.equal(vercel.buildCommand, 'npm run build', 'vercel.json: buildCommand');
assert.equal(vercel.outputDirectory, 'dist', 'vercel.json: outputDirectory');
assert.equal(vercel.cleanUrls, true, 'vercel.json necesita cleanUrls para /carta y /menu/N');

console.log(`Verificado: página para pedir (${catalogoPedido.length} artículos con WhatsApp de respaldo, JSON-LD, imagen para compartir), carta con 4 diseños, temporada «${TEMPORADA_ACTIVA}», adornos navideños en /carta y en cada /menu/N, ${MENUS.length} menús (PNG 1080×1920, QR leído desde el PNG) y vercel.json.`);
