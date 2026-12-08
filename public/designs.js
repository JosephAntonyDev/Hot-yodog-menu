// Selector de la carta: temporada (Normal / Navidad), diseño y promoción.
// La temporada con la que abre viene en <html data-temporada> (src/data/temporada.ts).
const root=document.documentElement,body=document.body;
const picker=document.querySelector('.design-switch');
picker.hidden=false;

const ART={
  normal:{color:'/assets/logo-principal.svg',claro:'/assets/logo-rojo-blanco.svg',simbolo:'/assets/simbolo-yoyo.svg'},
  navidad:{color:'/assets/navidad/logo-navidad.svg',claro:'/assets/navidad/logo-navidad-letras-blancas.svg',simbolo:'/assets/navidad/simbolo-yoyo-navidad.svg'},
};
const THEME_COLOR={classic:'#FFF5DF',red:'#A9322A',white:'#FFFFFF',pino:'#1F5A3D'};
const state={season:root.dataset.temporada==='navidad'?'navidad':'normal',theme:'classic',promo:true};

const params=new URLSearchParams(window.location.search);
if(['normal','navidad'].includes(params.get('temporada')))state.season=params.get('temporada');
if(params.has('sin-promo')||params.get('promo')==='0'||params.get('promo')==='false')state.promo=false;

function apply(){
  // Pino es solo de Navidad.
  if(state.theme==='pino'&&state.season!=='navidad')state.theme='classic';
  root.dataset.temporada=state.season;
  for(const theme of ['red','white','pino'])body.classList.toggle(`theme-${theme}`,state.theme===theme);
  body.classList.toggle('no-promo',!state.promo);
  const art=ART[state.season],dark=state.theme==='red'||state.theme==='pino';
  document.querySelector('.masthead img').src=dark?art.claro:art.color;
  document.querySelector('.signature img').src=art.simbolo;
  document.querySelector('meta[name="theme-color"]').content=THEME_COLOR[state.theme];
  const press=(selector,match)=>picker.querySelectorAll(selector).forEach(b=>b.setAttribute('aria-pressed',String(match(b))));
  press('button[data-season]',b=>b.dataset.season===state.season);
  press('button[data-theme]',b=>b.dataset.theme===state.theme);
  press('button[data-promo]',b=>(b.dataset.promo==='true')===state.promo);
}

picker.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.season)state.season=button.dataset.season;
  if(button.dataset.theme)state.theme=button.dataset.theme;
  if(button.dataset.promo)state.promo=button.dataset.promo==='true';
  apply();
});
apply();
