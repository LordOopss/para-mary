import {rpc,configurado,leerLlave} from './api.js';
const nombre='para-mary-latido-v1';
let token=leerLlave('latido',localStorage,nombre);
let solicitud=null, ocupado=false, enviado=false, aviso='';
const sitio=document.querySelector('#sitio')||document.querySelector('main')||document.body;
const css=document.createElement('link');
css.rel='stylesheet'; css.href=new URL('./latidos.css',import.meta.url).href;
document.head.append(css);
const controles=[];
function crear(tipo){
  const bloque=document.createElement('div');
  bloque.className='mary-latido ml-'+tipo;
  if(tipo==='portada') bloque.innerHTML='<span class="ml-intro">cada vez que vuelvas, déjame un latido.</span>';
  if(tipo==='final') bloque.innerHTML='<span class="ml-intro">antes de irte, si quieres, déjame saber que estuviste aquí.</span>';
  bloque.insertAdjacentHTML('beforeend','<button type="button" class="ml-boton" aria-label="Dejarte un latido"><span class="ml-corazon" aria-hidden="true">♡</span><span class="ml-texto">dejarte un latido</span></button><span class="ml-estado" role="status" aria-live="polite"></span>');
  if(tipo==='portada') bloque.insertAdjacentHTML('beforeend','<span class="ml-privacidad">Juanma recibirá la fecha y hora de tu latido y un aviso por WhatsApp si lo ha activado. Entrar a la página no envía nada.</span><button type="button" class="ml-desvincular">desvincular dispositivo</button>');
  const boton=bloque.querySelector('.ml-boton');
  const estado=bloque.querySelector('.ml-estado');
  const mensaje=bloque.querySelector('.ml-texto');
  const corazon=bloque.querySelector('.ml-corazon');
  const salir=bloque.querySelector('.ml-desvincular');
  controles.push({bloque,boton,estado,mensaje,corazon,salir,tipo});
  boton.addEventListener('click',enviar);
  salir?.addEventListener('click',()=>{if(ocupado)return;try{localStorage.removeItem(nombre);}catch{} token='';solicitud=null;enviado=false;aviso='';pintar();});
  return bloque;
}
const portada=sitio.querySelector('#portada .w')||sitio.querySelector('#portada')||sitio;
portada.append(crear('portada'));
const footer=sitio.querySelector('footer .w')||sitio.querySelector('footer');
if(footer) footer.prepend(crear('final'));
sitio.append(crear('flotante'));
function pintar(){
  for(const {bloque,boton,estado,mensaje,corazon,salir,tipo} of controles){
    bloque.hidden=!configurado || (tipo==='flotante'&&!token);
    boton.disabled=!token||!configurado||ocupado||enviado;
    if(salir){salir.hidden=!token;salir.disabled=ocupado;}
    mensaje.textContent=enviado?'latido enviado':ocupado?'enviando…':'dejarte un latido';
    boton.setAttribute('aria-label',mensaje.textContent);
    corazon.textContent=enviado?'♥':'♡';
    bloque.classList.toggle('ml-enviado',enviado);
    estado.textContent=!token?'Abre el enlace privado de Juanma para activar el ritual.':aviso;
  }
}
async function enviar(){
  if(ocupado||enviado||!token||!configurado)return;
  solicitud ||= crypto.randomUUID();
  ocupado=true;aviso='Tu corazón va en camino…';pintar();
  try{
    const r=await rpc('mary_dejar_latido',{p_token:token,p_request_id:solicitud});
    if(r.estado==='enviado'){enviado=true;aviso='Tu latido llegó. Gracias por volver, Mary.';}
    else if(r.estado==='espera')aviso='Espera unos segundos y vuelve a intentarlo.';
    else throw new Error('Respuesta inesperada');
  }catch(e){aviso=e.status===403||e.status===401?'Pídele a Juanma un enlace nuevo.':'No pudimos confirmar el envío. Inténtalo otra vez.';}
  finally{ocupado=false;pintar();}
}
pintar();
