// Verificación local: node verify.mjs
// Revisa la web (contenido, enlaces, temporadas), los 14 menús numerados (PNG, página /menu/N)
// y lee el QR de cada PNG para confirmar que abre su propio menú.
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {TEMPORADA_ACTIVA,SITIO,MENUS} from './temporada.mjs';

const read=f=>fs.readFileSync(f,'utf8');
const html=read('dist/index.html');

// ---------- Enlaces y archivos ----------
function checkRefs(file,doc){
  for(const [,ref] of doc.matchAll(/(?:src|href)="([^"]+)"/g)){
    if(ref.startsWith('#'))assert(doc.includes(`id="${ref.slice(1)}"`),`${file}: falta el ancla ${ref}`);
    else if(ref.startsWith('https://'))assert(['www.bing.com','wa.me',new URL(SITIO).hostname].includes(new URL(ref).hostname),`${file}: dominio inesperado ${ref}`);
    else if(ref.startsWith('tel:'))assert.equal(ref,'tel:+529618506268');
    else{
      const path=ref.replace(/^\//,'');
      const target=/^menu\/\d+$/.test(path)?`dist/${path}.html`:`dist/${path}`; // cleanUrls de Vercel
      assert(fs.existsSync(target),`${file}: no existe ${ref}`);
    }
  }
}
checkRefs('index.html',html);

// ---------- Contenido ----------
for(const text of ['Tradicional','Combinado','Hot dog especial','Jamón, salchicha, pollo, quesillo, tomate y cebolla.','Coca-Cola','7:20 p. m.','11:30 p. m.','Servicio a domicilio','Martes a sábado','Domingo y lunes cerrado'])assert(html.includes(text),text);
assert(!html.includes('6:30'));
assert(!html.includes('Lunes a domingo'));
assert(!html.includes('Lunes a sábado'));
assert(!/horchata/i.test(html));
assert.equal((html.match(/class="price"/g)||[]).length,4);
assert(html.includes('aria-label="55 pesos">$55</span>'));
assert(html.includes('Carretera Villaflores entre 14 y 15 Sur Oriente'));
assert(!/Oriente(?:%20| )Sur/i.test(html));
assert(html.includes('Tuxtla Gutiérrez, México, 29080'));
assert.equal((html.match(/data-address-line/g)||[]).length,2);
assert(html.includes('data-phone>+52 1 961 850 6268</a>'));
assert(html.includes('https://wa.me/5219618506268'));
assert(html.includes('35 pesos')&&html.includes('45 pesos')&&html.includes('55 pesos'));
assert(html.includes('70'),'Promo price must be 70 pesos');
assert(html.includes('PROMOCIÓN ESPECIAL'),'Must include PROMOCIÓN ESPECIAL');
assert(!html.includes('SEMANA DE APERTURA'),'Must not include SEMANA DE APERTURA');

// ---------- Estilos ----------
const css=read('dist/menu.css');
for(const [,ref] of css.matchAll(/url\('([^']+)'\)/g))assert(fs.existsSync(`dist/${ref}`),`CSS: no existe ${ref}`);
assert(css.includes('max-width:600px')&&css.includes('grid-template-columns:1fr'));
assert(css.includes('.theme-pino')&&css.includes('[data-temporada=navidad]'),'Faltan los estilos navideños');
assert(css.includes('.no-promo .opening{display:none!important}'),'Sin promo debe ocultar la promoción');

// ---------- Logos ----------
const logo=read('dist/assets/logo-principal.svg');
const inverse=read('dist/assets/logo-rojo-blanco.svg');
const boundary=logo.indexOf('<g transform="translate(286 49)">');
assert(boundary>0);
assert.equal(inverse.slice(0,boundary),logo.slice(0,boundary),'Mascot colors must not change with lettering');
assert.equal((inverse.slice(0,boundary).match(/#A9322A/g)||[]).length,2,'Keep red nose and sausage');
assert(!inverse.slice(boundary).includes('#A9322A'),'Inverse lettering must be white');
for(const f of ['logo-navidad','logo-navidad-letras-blancas','simbolo-yoyo-navidad','focos','nieve','nieve-azul'])assert(fs.existsSync(`dist/assets/navidad/${f}.svg`),f);

// ---------- Temporadas y diseños ----------
assert(['normal','navidad'].includes(TEMPORADA_ACTIVA));
assert(html.includes(`<html lang="es-MX" data-temporada="${TEMPORADA_ACTIVA}">`),'index.html no está en la temporada activa: corre node generate-social.mjs');
for(const season of ['normal','navidad'])assert(html.includes(`data-season="${season}"`));
for(const theme of ['classic','red','white','pino'])assert(html.includes(`data-theme="${theme}"`));
assert(html.includes('data-promo="true"')&&html.includes('data-promo="false"'));

// ---------- Navidad: la hoja web lleva los mismos adornos que las imágenes ----------
// Si agregas un adorno a las imágenes (generate-social.mjs), agrégalo a esta lista,
// a la hoja de index.html y a menu.css; así ninguna página /menu/N se queda sin él.
const hoja=html.match(/<!-- HOJA -->([\s\S]*?)<!-- \/HOJA -->/)[1];
const ADORNOS=[
  {nombre:'focos con estrella al centro',css:["focos.svg","destello.svg"]},
  {nombre:'nieve dentro de la hoja',css:["nieve-hoja.svg","nieve-hoja-azul.svg"]},
  {nombre:'nieve en la promoción',css:["nieve.svg","nieve-roja.svg"]},
  {nombre:'saludo',hoja:'class="saludo solo-navidad"'},
  {nombre:'destellos junto al título',hoja:'class="destellos solo-navidad"',css:['.destellos{display:inline-block!important']},
  {nombre:'acebo junto a Hot yo’dogs',hoja:'class="acebo solo-navidad"',css:['.acebo{display:block!important']},
];
for(const a of ADORNOS){
  for(const c of a.css||[])assert(css.includes(c),`Navidad web: falta «${a.nombre}» en menu.css (${c})`);
  if(a.hoja)assert(hoja.includes(a.hoja),`Navidad web: falta «${a.nombre}» en la hoja de index.html`);
}
const soloNavidad=s=>(s.match(/solo-navidad/g)||[]).length;
for(const m of MENUS.filter(m=>m.temporada==='navidad')){
  const svg=read(`dist/downloads/${m.archivo}.svg`);
  assert(svg.includes('#2E7D4F')&&svg.includes('#F2BD62'),`${m.archivo}: la imagen perdió el acebo o los destellos`);
}

// ---------- 14 menús numerados ----------
assert.deepEqual(MENUS.map(m=>m.n),MENUS.map((_,i)=>i+1),'Los números de menú deben ser 1..N sin huecos');
assert.equal(new Set(MENUS.map(m=>m.archivo)).size,MENUS.length,'Archivos repetidos');
const require=createRequire(new URL('../hot-yo\'dog_landing/package.json',import.meta.url));
const sharp=require('sharp');
const jsQR=createRequire(new URL('./tools/package.json',import.meta.url))('jsqr');
const QR={x:786,y:1506,size:214};
for(const m of MENUS){
  const url=`${SITIO}/menu/${m.n}`;
  const base=`dist/downloads/${m.archivo}`;
  const png=fs.readFileSync(`${base}.png`);
  assert.equal(png.readUInt32BE(16),1080,`${m.archivo}: ancho`);
  assert.equal(png.readUInt32BE(20),1920,`${m.archivo}: alto`);
  assert(fs.existsSync(`${base}-preview.webp`),`${m.archivo}: falta preview`);
  assert(read(`${base}.svg`).includes(`data-url="${url}"`),`${m.archivo}: el QR no apunta a ${url}`);
  // Leer el QR del PNG real
  const {data,info}=await sharp(png).extract({left:QR.x-10,top:QR.y-10,width:QR.size+20,height:QR.size+20}).resize((QR.size+20)*2).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const decoded=jsQR(new Uint8ClampedArray(data),info.width,info.height);
  assert.equal(decoded?.data,url,`${m.archivo}: el QR del PNG no se lee como ${url}`);
  // Página /menu/N
  const page=read(`dist/menu/${m.n}.html`);
  checkRefs(`menu/${m.n}.html`,page);
  assert(page.includes(`<html lang="es-MX" data-temporada="${m.temporada}">`),`menu/${m.n}: temporada`);
  const classes=['menu-page',m.tema!=='classic'&&`theme-${m.tema}`,!m.promo&&'no-promo'].filter(Boolean).join(' ');
  assert(page.includes(`<body class="${classes}">`),`menu/${m.n}: clases del body`);
  assert(page.includes(`<link rel="canonical" href="${url}">`),`menu/${m.n}: canonical`);
  assert(!page.includes('designs.js'),`menu/${m.n}: no debe cargar el selector de diseños`);
  assert.equal(soloNavidad(page),soloNavidad(hoja),`menu/${m.n}: no tiene los mismos adornos navideños que la hoja`);
  assert(page.includes('class="opening'),`menu/${m.n}: falta el bloque de promoción (se oculta con .no-promo)`);
  assert(html.includes(`href="/menu/${m.n}"`)&&html.includes(`href="downloads/${m.archivo}.png"`),`index: falta la tarjeta del menú ${m.n}`);
}
assert.equal(fs.readdirSync('dist/menu').filter(f=>f.endsWith('.html')).length,MENUS.length,'Sobran o faltan páginas en dist/menu');
assert.equal(JSON.parse(read('vercel.json')).cleanUrls,true,'vercel.json necesita cleanUrls para /menu/N');

// ---------- Detalles de diseño ----------
const white=read('dist/downloads/menu-blanco-rojo.svg');
assert(white.includes('<rect width="1080" height="1920" fill="#FFFFFF"/>'));
assert(white.includes('height="216" rx="12" fill="#A9322A"'));
const whiteSinPromo=read('dist/downloads/menu-blanco-rojo-sin-promo.svg');
assert(!whiteSinPromo.includes('height="216" rx="12" fill="#A9322A"'),'Sin promo must not have promo box');
assert(whiteSinPromo.includes('id="mark"'),'Sin promo must include Yoyo mascot mark');
assert(!read('dist/downloads/menu-navidad-pino-sin-promo.svg').includes('height="216" rx="12"'),'Navidad sin promo no lleva caja de promoción');

console.log(`Verificado: contenido, enlaces, estilos, logos, temporada «${TEMPORADA_ACTIVA}», 4 diseños, adornos navideños iguales en web e imagen, ${MENUS.length} menús (PNG 1080×1920, página /menu/N y QR leído desde el PNG).`);
