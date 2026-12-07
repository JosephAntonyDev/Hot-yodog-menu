// Herramienta local: node generate-social.mjs. La web publicada no necesita Node.
// Genera, a partir de dist/index.html y temporada.mjs:
//  - las imágenes 1080 × 1920 de cada menú (SVG, PNG y vista previa), con un QR
//    que abre la página de ese mismo menú;
//  - las páginas dist/menu/N.html (en línea: SITIO/menu/N);
//  - los logos y adornos navideños de dist/assets/navidad;
//  - la sección de descargas y la temporada inicial de dist/index.html.
// Reutiliza sharp, opentype.js y el arte de marca del proyecto hermano
// hot-yo'dog_landing; el QR sale de tools/ (cd tools && npm install).
import fs from 'node:fs';
import {createRequire} from 'node:module';
import {makeText} from "../hot-yo'dog_landing/src/brand/outline.mjs";
import {colors, svg} from "../hot-yo'dog_landing/src/brand/identity.mjs";
import {navidad, horizontal, symbol, lights, snowfall, sparkle, holly, flake, snowTile, lightsTile} from "../hot-yo'dog_landing/src/brand/seasons/navidad.mjs";
import {TEMPORADA_ACTIVA, SITIO, MENUS} from './temporada.mjs';
const landing=createRequire(new URL("../hot-yo'dog_landing/package.json",import.meta.url));
const sharp=landing('sharp'),ot=landing('opentype.js');
const QRCode=createRequire(new URL('./tools/package.json',import.meta.url))('qrcode');

const font=name=>{const b=fs.readFileSync(`dist/assets/${name}`);return ot.parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength));};
const displayFont=font('LilitaOne-Regular.ttf'),bodyFont=font('DMSans.ttf');
const text=makeText(displayFont,bodyFont);
const strip=svg=>svg.replace(/<svg[^>]*>|<\/svg>/g,'');

// ---------- Contenido (sale del HTML de la carta) ----------
let html=fs.readFileSync('dist/index.html','utf8');
const phone=html.match(/data-phone>([^<]+)</)?.[1];
if(!phone)throw Error('Missing phone');
const addressLines=[...html.matchAll(/<span data-address-line>(.*?)<\/span>/g)].map(([,line])=>line);
if(addressLines.length!==2)throw Error('Expected two address lines in the menu.');
const items=[...html.matchAll(/<article class="menu-item"><div class="item-line"><h3>(.*?)<\/h3><span class="price"[^>]*>(.*?)<\/span><\/div><p>(.*?)<\/p><\/article>/g)].map(([,name,price,detail])=>({name,price,detail}));
if(items.length!==4)throw Error('Expected four menu items; review export layout when menu changes.');
const service=html.match(/<h2>([^<]+)<\/h2><p class="hours">(.*?)<\/p><p[^>]*>([^<]+)<\/p>/);
if(!service)throw Error('Horario no encontrado en .service');
const days=service[1],hours=service[2].replace(/<span>(.*?)<\/span>/,'$1').replace(/\s+/g,' ').trim(),closed=service[3].trim();

// ---------- Logos y adornos ----------
const assets='dist/assets';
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
// Rutas de la web para cada temporada (las usa también designs.js).
const webLogo={normal:{color:'assets/logo-principal.svg',claro:'assets/logo-rojo-blanco.svg',simbolo:'assets/simbolo-yoyo.svg'},navidad:{color:'assets/navidad/logo-navidad.svg',claro:'assets/navidad/logo-navidad-letras-blancas.svg',simbolo:'assets/navidad/simbolo-yoyo-navidad.svg'}};
const themeColor={classic:'#FFF5DF',red:'#A9322A',white:'#FFFFFF',pino:'#1F5A3D'};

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
  if(m.promo){
    body+=`<rect x="80" y="1266" width="920" height="216" rx="12" fill="${p.promoBg}"/>`;
    if(xmas)body+=`<g opacity=".25">${snowfall(920,216,26,p.promoInk,1,9,[[20,20,700,200]]).replace('<g opacity="1">','<g transform="translate(80 1266)">')}</g>`;
    const pi=p.promoInk;
    body+=t('PROMOCIÓN ESPECIAL',108,1308,24,pi)+t('Hot dog combinado + Coca-Cola de vidrio',108,1365,36,pi,'display',660)+t('Un hot dog combinado al vapor.',108,1411,28,pi,'body',650)+t('Incluye una Coca-Cola de vidrio.',108,1447,25,pi,'body',650)+t('$70',970,1392,83,pi,'display',200,'right');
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
  fs.writeFileSync(`dist/downloads/${m.archivo}.svg`,svg);
  await sharp(Buffer.from(svg)).png().toFile(`dist/downloads/${m.archivo}.png`);
  await sharp(Buffer.from(svg)).resize(324,576).webp({quality:85}).toFile(`dist/downloads/${m.archivo}-preview.webp`);
}

fs.mkdirSync('dist/downloads',{recursive:true});
for(const m of MENUS){await renderMenu(m);console.log(`Menú ${m.n}: ${m.archivo} → ${menuUrl(m)}`);}

// ---------- Estado inicial de una hoja (web y páginas /menu/N) ----------
function dress(source,m,base=''){
  const set=webLogo[m.temporada],dark=m.tema==='red'||m.tema==='pino';
  return source
    .replace(/(<header class="masthead">\s*<img src=")[^"]+/,`$1${base}${dark?set.claro:set.color}`)
    .replace(/(<div class="signature"><img src=")[^"]+/,`$1${base}${set.simbolo}`);
}
const sheet=html.match(/<!-- HOJA -->([\s\S]*?)<!-- \/HOJA -->/)?.[1];
if(!sheet)throw Error('Faltan las marcas <!-- HOJA --> en dist/index.html');
const head=html.match(/<head>([\s\S]*?)<\/head>/)[1];

// ---------- Páginas /menu/N ----------
fs.rmSync('dist/menu',{recursive:true,force:true});
fs.mkdirSync('dist/menu');
for(const m of MENUS){
  const classes=['menu-page',m.tema!=='classic'&&`theme-${m.tema}`,!m.promo&&'no-promo'].filter(Boolean).join(' ');
  const pageHead=head
    .replace(/<meta name="theme-color" content="[^"]*">/,`<meta name="theme-color" content="${themeColor[m.tema]}">`)
    .replace(/<title>[^<]*<\/title>/,`<title>Menú${m.temporada==='navidad'?' navideño':''} · Hot Yo’dog</title>\n  <link rel="canonical" href="${menuUrl(m)}">`)
    .replace(/ (href|src)="(?!https?:|\/|#)([^"]+)"/g,' $1="/$2"')
    .replace(/\s*<script src="\/designs.js" defer><\/script>/,'');
  const page=dress(sheet,m,'/').replace(/ (href|src)="(?!https?:|\/|#|tel:)([^"]+)"/g,' $1="/$2"');
  fs.writeFileSync(`dist/menu/${m.n}.html`,`<!doctype html>\n<html lang="es-MX" data-temporada="${m.temporada}">\n<head>${pageHead}</head>\n<body class="${classes}">\n  <a class="skip" href="#menu">Saltar al menú</a>${page}</body>\n</html>\n`);
}

// ---------- Descargas e inicio de dist/index.html ----------
const card=m=>`      <article><img src="downloads/${m.archivo}-preview.webp" width="324" height="576" loading="lazy" alt="Menú ${m.nombre.toLowerCase()}${m.promo?' con promoción':' sin promoción'}, precios, horario y QR"><h4>${m.nombre}${m.promo?'':' (sin promo)'}</h4><p class="menu-link">Menú ${m.n} · <a href="/menu/${m.n}">Abrir en línea ↗</a></p><a class="download" href="downloads/${m.archivo}.png" download="hot-yodog-${m.archivo}.png">Descargar ${m.promo?'con':'sin'} promo ↓</a></article>`;
const group=(temporada,promo,title,detail)=>`    <div class="download-section-heading"><h3>${title}</h3><span>${detail}</span></div>\n    <div class="download-grid">\n${MENUS.filter(m=>m.temporada===temporada&&m.promo===promo).map(card).join('\n')}\n    </div>`;
const downloads=`<!-- DESCARGAS: lo escribe generate-social.mjs -->
  <section class="social-downloads" id="descargas" aria-labelledby="downloads-title">
    <h2 id="downloads-title">El menú, listo para compartir.</h2>
    <p>PNG de 1080 × 1920 px para historias y estados. Cada imagen trae un QR que abre ese mismo menú en línea.</p>
    <div class="season-downloads" data-season="navidad">
${group('navidad',true,'Navidad · Con promoción especial','Yoyo con gorro, focos y nieve · Hot dog combinado + Coca-Cola de vidrio por $70')}
${group('navidad',false,'Navidad · Carta regular (sin promoción)','Para toda la temporada, del 1 de diciembre al 6 de enero')}
    </div>
    <div class="season-downloads" data-season="normal">
${group('normal',true,'Con Promoción Especial','Hot dog combinado + Coca-Cola de vidrio por $70')}
${group('normal',false,'Carta Regular (Sin Promoción)','Menú tradicional permanente con sello de autenticidad de Yoyo')}
    </div>
    <p class="season-hint">¿Buscas los otros diseños? Cambia la temporada arriba.</p>
  </section>
  <!-- /DESCARGAS -->`;
html=html.replace(/<!-- DESCARGAS[\s\S]*?<!-- \/DESCARGAS -->/,downloads);
if(!html.includes('season-downloads'))throw Error('Faltan las marcas <!-- DESCARGAS --> en dist/index.html');
// La web abre en la temporada activa, con el diseño clásico y promoción.
const inicio=MENUS.find(m=>m.temporada===TEMPORADA_ACTIVA&&m.tema==='classic'&&m.promo);
html=html.replace(/<html lang="es-MX"[^>]*>/,`<html lang="es-MX" data-temporada="${TEMPORADA_ACTIVA}">`)
  .replace(/<!-- HOJA -->[\s\S]*?<!-- \/HOJA -->/,`<!-- HOJA -->${dress(sheet,inicio)}<!-- /HOJA -->`);
fs.writeFileSync('dist/index.html',html);
console.log(`${MENUS.length} menús (imagen con QR + página /menu/N). La web abre en temporada «${TEMPORADA_ACTIVA}».`);
