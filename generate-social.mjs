// Herramienta local: npm run imagenes (node generate-social.mjs). Vercel no la ejecuta.
// Genera, a partir de src/data (menú, negocio y temporada):
//  - las imágenes 1080 × 1920 de cada menú (SVG, PNG y vista previa) en public/downloads,
//    con un QR que abre la página de ese mismo menú (SITIO/menu/N);
//  - los logos y adornos navideños de public/assets/navidad;
//  - la imagen para compartir (public/og-image.jpg), los íconos y el patrón de Yoyo.
// Las páginas (/, /carta, /menu/N) las arma Astro con los mismos datos.
// Usa el arte de marca del proyecto hermano hot-yo'dog_landing (debe estar al lado).
import fs from 'node:fs';
import sharp from 'sharp';
import ot from 'opentype.js';
import QRCode from 'qrcode';
import {makeText} from "../hot-yo'dog_landing/src/brand/outline.mjs";
import {colors, svg, mark} from "../hot-yo'dog_landing/src/brand/identity.mjs";
import {navidad, horizontal, symbol, lights, snowfall, sparkle, holly, flake, snowTile, lightsTile} from "../hot-yo'dog_landing/src/brand/seasons/navidad.mjs";
import {TEMPORADA_ACTIVA, SITIO, MENUS} from './src/data/temporada.ts';
import {categorias, promo, visible} from './src/data/menu.ts';
import {negocio} from './src/data/negocio.ts';
import {horarioAgrupado} from './src/lib/horario.ts';

const assets='public/assets';
const font=name=>{const b=fs.readFileSync(`${assets}/${name}`);return ot.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const displayFont=font('LilitaOne-Regular.ttf'),bodyFont=font('DMSans.ttf');
const text=makeText(displayFont,bodyFont);
const strip=svg=>svg.replace(/<svg[^>]*>|<\/svg>/g,'');

// ---------- Contenido (src/data) ----------
const phone=negocio.telefono.visible;
const addressLines=negocio.direccion.lineas;
// La imagen tiene lugar para 3 hot dogs y 1 bebida.
const [dogs,bebidas]=categorias.map(c=>c.productos.filter(visible));
if(dogs.length!==3||bebidas.length!==1)throw Error('La imagen está diseñada para 3 hot dogs y 1 bebida: revisa el acomodo de renderMenu() si cambió el menú.');
const items=[...dogs,...bebidas].map(p=>({name:p.nombre,price:`$${p.precio}`,detail:p.descripcion}));
const {turnos,cerrado}=horarioAgrupado(negocio.horario);
if(turnos.length!==1)throw Error('La imagen muestra un solo horario: revisa renderMenu() si cambió.');
// La web usa espacios que no se cortan en «7:20 p. m.»; las fuentes de las imágenes usan espacios normales.
const espacios=(t)=>t.replace(/\s+/g,' ');
const days=turnos[0].dias,hours=espacios(turnos[0].horas).replace(' – ',' — '),closed=`${cerrado} cerrado`;

// ---------- Logos y adornos ----------
const logo=fs.readFileSync(`${assets}/logo-principal.svg`,'utf8');
// Solo cambian las letras; Yoyo conserva su nariz y salchicha rojas (y su gorro).
const whiteLetters=source=>{
  const start=source.indexOf('<g transform="translate(286 49)">');
  if(start<0)throw Error('Logo structure changed; review lettering boundary before export.');
  return source.slice(0,start)+source.slice(start).replaceAll(colors.tomato,'#FFFFFF');
};
const wordmark=`<g fill="${colors.tomato}">${text('Hot Yo’dog',0,130,160,colors.tomato,'left','display',740).replaceAll(` fill="${colors.tomato}"`,'')}</g>`;
const logoNavidad=horizontal(text,wordmark);
fs.mkdirSync(`${assets}/navidad`,{recursive:true});
// Nieve dentro de la hoja web: más espaciada que la del fondo para no estorbar al texto.
function sheetSnow(color,opacity){
  const s=520,m=18;let out='';
  for(let i=0;i<11;i++){
    const x=(m+((i*0.6180339887)%1)*(s-2*m)).toFixed(1),y=(m+((i*0.7548776662+0.13)%1)*(s-2*m)).toFixed(1),r=7+((i*0.381966)%1)*8;
    out+=i%3===0?flake(x,y,r.toFixed(1),color,2):`<circle cx="${x}" cy="${y}" r="${(r/3).toFixed(1)}" fill="${color}"/>`;
  }
  return svg(s,s,`<g opacity="${opacity}">${out}</g>`);
}
const files={
  'logo-rojo-blanco.svg':whiteLetters(logo),
  'navidad/logo-navidad.svg':logoNavidad,
  'navidad/logo-navidad-letras-blancas.svg':whiteLetters(logoNavidad),
  'navidad/simbolo-yoyo-navidad.svg':symbol(colors.tomato),
  'navidad/focos.svg':lightsTile(),
  'navidad/nieve.svg':snowTile(colors.cream,0.3),
  'navidad/nieve-azul.svg':snowTile(colors.blue,0.35),
  // Adornos de la hoja web: los mismos de las imágenes (nieve, destellos, acebo, estrella de los focos).
  'navidad/nieve-hoja.svg':sheetSnow(colors.cream,0.26),
  'navidad/nieve-hoja-azul.svg':sheetSnow(colors.blue,0.32),
  'navidad/nieve-roja.svg':snowTile(colors.tomato,0.16),
  'navidad/destello.svg':svg(48,48,sparkle(24,24,22)),
  'navidad/destellos.svg':svg(80,70,sparkle(30,44,24)+sparkle(66,15,13)),
  'navidad/acebo.svg':svg(72,40,holly(36,20,1)),
};
for(const [name,content] of Object.entries(files))fs.writeFileSync(`${assets}/${name}`,content);
const art={
  normal:{logo,claro:files['logo-rojo-blanco.svg'],simbolo:strip(fs.readFileSync(`${assets}/simbolo-yoyo.svg`,'utf8'))},
  navidad:{logo:logoNavidad,claro:files['navidad/logo-navidad-letras-blancas.svg'],simbolo:strip(files['navidad/simbolo-yoyo-navidad.svg'])},
};

// ---------- QR ----------
const menuUrl=m=>`${SITIO}/menu/${m.n}`;
async function qrCard(url,x,y,size){
  const pad=Math.round(size*.08);
  const qr=(await QRCode.toString(url,{type:'svg',margin:0,errorCorrectionLevel:'M',color:{dark:colors.ink,light:'#0000'}}))
    .replace(/<svg\b[^>]*?viewBox="([^"]+)"[^>]*>/,(_,vb)=>`<svg data-url="${url}" x="${x+pad}" y="${y+pad}" width="${size-2*pad}" height="${size-2*pad}" viewBox="${vb}" shape-rendering="crispEdges">`);
  return `<rect x="${x}" y="${y+5}" width="${size}" height="${size}" rx="16" fill="#000" opacity=".16"/><rect x="${x}" y="${y}" width="${size}" height="${size}" rx="16" fill="#FFFFFF"/>${qr}`;
}

// ---------- Imagen de un menú ----------
const palette={
  classic:{bg:colors.cream,ink:colors.ink,accent:colors.tomato,border:'#D9CBB5',promoBg:colors.tomato,promoInk:'#FFFFFF',light:false},
  white:{bg:'#FFFFFF',ink:colors.ink,accent:colors.tomato,border:'#DDDDDD',promoBg:colors.tomato,promoInk:'#FFFFFF',light:false},
  red:{bg:colors.tomato,ink:'#FFFFFF',accent:'#FFFFFF',border:null,promoBg:'#FFFFFF',promoInk:colors.tomato,light:true},
  pino:{bg:navidad.pine,ink:colors.cream,accent:navidad.gold,border:null,promoBg:colors.tomato,promoInk:colors.cream,light:true},
};
async function renderMenu(m){
  const p=palette[m.tema],xmas=m.temporada==='navidad',set=art[m.temporada];
  const {ink,accent}=p;
  const t=(s,x,y,size,color=ink,face='body',max=920,align='left')=>{
    if(align==='right'){
      const f=face==='display'?displayFont:bodyFont;
      const units=Array.from(s.normalize('NFC')).reduce((n,c)=>n+(f.charToGlyph(c).advanceWidth||0),0);
      const width=Math.min(units*size/f.unitsPerEm,max);
      return text(s,x-width,y,size,color,'left',face,max);
    }
    return text(s,x,y,size,color,align,face,max);
  };
  const line=(y,x1=1000)=>`<path d="M80 ${y}H${x1}" stroke="${ink}" stroke-opacity=".3" stroke-width="2"/>`;
  let body=`<rect width="1080" height="1920" fill="${p.bg}"/>`;
  if(xmas){
    // Nieve solo en los márgenes y arriba, lejos del texto.
    const flakes=p.light?colors.cream:colors.blue;
    body+=snowfall(1080,1920,150,flakes,p.light?0.28:0.4,15,[[60,150,1020,1900]]);
    const wire=m.tema==='pino'?'#0F2E20':navidad.pineDeep;
    body+=lights(-20,540,12,40,8,{wire,size:1.45})+lights(540,1100,12,40,8,{wire,size:1.45})+sparkle(540,16,18);
  }
  if(p.border)body+=`<rect x="42" y="160" width="996" height="1720" rx="8" fill="none" stroke="${p.border}" stroke-width="2"/>`;
  body+=`<g transform="translate(80 205) scale(.85)">${strip(p.light?set.claro:set.logo)}</g>`;
  body+=t(xmas?'CARTA NAVIDEÑA · ¡FELICES FIESTAS!':'NUESTRA CARTA',80,515,24,accent)+t('¿Qué se te antoja?',80,590,72,ink,'display');
  if(xmas)body+=sparkle(905,548,24,p.light?navidad.gold:navidad.gold)+sparkle(955,500,13)+holly(968,668,0.85);
  body+=line(627)+t('HOT YO’DOGS',80,685,31,accent,'body');
  const gap=m.promo?40:47;
  const row=(item,y)=>t(item.name,80,y,45,ink,'display',750)+t(item.price,1000,y,48,accent,'display',150,'right')+t(item.detail,80,y+gap,27,ink,'body',890);
  body+=row(items[0],730)+row(items[1],825)+row(items[2],920);
  body+=line(1000)+t('PARA ACOMPAÑAR',80,1060,31,accent)+row(items[3],1145);
  // Las dos líneas de la promo están escritas para esta imagen (caben a 28 px).
  if(m.promo&&promo.activa){
    body+=`<rect x="80" y="1266" width="920" height="216" rx="12" fill="${p.promoBg}"/>`;
    if(xmas)body+=`<g opacity=".25">${snowfall(920,216,26,p.promoInk,1,9,[[20,20,700,200]]).replace('<g opacity="1">','<g transform="translate(80 1266)">')}</g>`;
    const pi=p.promoInk;
    body+=t('PROMOCIÓN ESPECIAL',108,1308,24,pi)+t(promo.nombre,108,1365,36,pi,'display',660)+t('Un hot dog combinado al vapor.',108,1411,28,pi,'body',650)+t('Incluye una Coca-Cola de vidrio.',108,1447,25,pi,'body',650)+t(`$${promo.precio}`,970,1392,83,pi,'display',200,'right');
  } else {
    body+=line(1295);
    body+=`<g transform="translate(80 1335) scale(.42)">${set.simbolo}</g>`;
    body+=t('RECETA 100% AL VAPOR · ESTILO TAPACHULA',200,1394,26,accent,'body');
    body+=line(1470);
  }
  // Contacto a la izquierda; QR de este menú abajo a la derecha.
  const qrSize=214,qrX=1000-qrSize,qrY=1506,left=qrX-80-36;
  body+=t('PEDIDOS POR WHATSAPP',80,1530,25,accent)+t(phone,80,1585,49,accent,'display',left);
  body+=t(`${days} · ${hours}`,80,1636,27,ink,'body',left)+t(`${closed}.`,80,1672,27,ink,'body',left);
  body+=t('Envío a domicilio con costo extra según ubicación.',80,1708,25,ink,'body',left);
  body+=line(1736,qrX-36)+t('ENCUÉNTRANOS AQUÍ',80,1776,24,accent);
  addressLines.forEach((address,i)=>{body+=t(address,80,1814+i*36,27,ink,'body',left);});
  body+=await qrCard(menuUrl(m),qrX,qrY,qrSize);
  body+=t('ESCANEA Y VE',qrX+qrSize/2,qrY+qrSize+38,20,accent,'body',qrSize,'center')+t('ESTE MENÚ',qrX+qrSize/2,qrY+qrSize+66,20,accent,'body',qrSize,'center');
  body+=t('Precios en MXN.',1000,1850,20,ink,'body',300,'right');
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1920" viewBox="0 0 1080 1920"><title>Hot Yo’dog · Menú ${m.n}</title>${body}</svg>`;
  if(/NaN|undefined|<text\b/.test(svg))throw Error(`${m.archivo}: SVG inválido`);
  fs.writeFileSync(`public/downloads/${m.archivo}.svg`,svg);
  await sharp(Buffer.from(svg)).png().toFile(`public/downloads/${m.archivo}.png`);
  await sharp(Buffer.from(svg)).resize(324,576).webp({quality:85}).toFile(`public/downloads/${m.archivo}-preview.webp`);
}

fs.mkdirSync('public/downloads',{recursive:true});
for(const m of MENUS){await renderMenu(m);console.log(`Menú ${m.n}: ${m.archivo} → ${menuUrl(m)}`);}


// ---------- Patrón de Yoyo (fondo del encabezado y del combo, al 7 %) ----------
const vapor='<path d="M21 38C12 26 28 23 21 12M33 38C24 26 40 23 33 12M45 38C36 26 52 23 45 12M13 49H51"/>';
fs.writeFileSync(`${assets}/patron-yoyo.svg`,svg(240,240,
  `<g transform="translate(14 18) scale(.42)">${mark('#FFFFFF','patron')}</g>`+
  `<g transform="translate(140 132) scale(1.35)" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">${vapor}</g>`));

// ---------- Íconos (pestaña del navegador y pantalla de inicio del iPhone) ----------
const simbolo=fs.readFileSync(`${assets}/simbolo-yoyo.svg`);
const icono=async(tam,archivo)=>{
  const fondo=svg(tam,tam,`<rect width="${tam}" height="${tam}" fill="${colors.cream}"/>`);
  const yoyo=await sharp(simbolo).resize(Math.round(tam*.86)).png().toBuffer();
  await sharp(Buffer.from(fondo)).composite([{input:yoyo,gravity:'center'}]).png().toFile(`public/${archivo}`);
};
await icono(180,'apple-touch-icon.png');
await icono(32,'favicon-32.png');

// ---------- Imagen para compartir (WhatsApp, Facebook): 1200 × 630, < 300 KB ----------
{
  const xmas=TEMPORADA_ACTIVA==='navidad',W=1200,H=630;
  const logoClaro=xmas?art.navidad.claro:art.normal.claro;
  let fondo=`<defs><linearGradient id="g" x1="0" y1="0" x2=".4" y2="1"><stop offset="0" stop-color="#B8392F"/><stop offset=".55" stop-color="${colors.tomato}"/><stop offset="1" stop-color="#8E2A23"/></linearGradient>`+
    `<pattern id="p" width="150" height="150" patternUnits="userSpaceOnUse"><g transform="scale(.625)" opacity=".07">${strip(fs.readFileSync(`${assets}/patron-yoyo.svg`,'utf8'))}</g></pattern></defs>`+
    `<rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#p)"/>`;
  if(xmas)fondo+=snowfall(W,H,60,colors.cream,0.3,12,[[50,120,640,600]])+lights(-20,600,6,30,7,{wire:navidad.pineDeep,size:1.1})+lights(600,1220,6,30,7,{wire:navidad.pineDeep,size:1.1});
  fondo+=`<g transform="translate(60 ${xmas?92:70}) scale(.5)">${strip(logoClaro)}</g>`;
  fondo+=text('Hot dogs al vapor,',62,330,66,'#FFFFFF','left','display',540)+text('estilo Tapachula.',62,404,66,colors.cream,'left','display',540);
  fondo+=`<rect x="62" y="462" width="420" height="64" rx="32" fill="${colors.cream}"/>`+text('Pide por WhatsApp',96,505,30,colors.tomato,'left','display',360);
  fondo+=text(`${days} · ${espacios(turnos[0].horas)}`,62,580,24,colors.cream,'left','body',600);
  if(/NaN|undefined/.test(fondo))throw Error('og-image: SVG inválido');
  const foto=await sharp('src/assets/fotos/hotdog-coca.png').resize({width:560}).png().toBuffer();
  await sharp(Buffer.from(svg(W,H,fondo))).composite([{input:foto,left:628,top:190}]).jpeg({quality:80,mozjpeg:true}).toFile('public/og-image.jpg');
  const kb=Math.round(fs.statSync('public/og-image.jpg').size/1024);
  if(kb>=300)throw Error(`og-image.jpg pesa ${kb} KB: WhatsApp puede no mostrarla (máximo recomendado 300 KB).`);
  console.log(`og-image.jpg: ${kb} KB`);
}
console.log(`${MENUS.length} imágenes con QR. Temporada activa: «${TEMPORADA_ACTIVA}». Ahora: npm run build && npm run verificar`);
