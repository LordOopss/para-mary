import {rpc,configurado,leerLlave,fechaColombia} from './api.js';
const nombre='para-mary-panel-v1';
let token=leerLlave('llave',sessionStorage,nombre), ocupado=false;
const $=s=>document.querySelector(s);
const estado=$('#estado'), actualizar=$('#actualizar'), cerrar=$('#cerrar');
function limpiar(){
  $('#total').textContent='—'; $('#ultimo').textContent='—'; $('#eventos').replaceChildren();
}
function acceso(){
  actualizar.disabled=!token||!configurado||ocupado;
  cerrar.disabled=!token;
  if(!configurado) estado.textContent='Configura Supabase antes de utilizar el panel.';
  else if(!token) estado.textContent='Abre tu enlace privado para consultar los latidos.';
}
async function cargar(){
  if(ocupado||!token||!configurado)return;
  const usada=token; ocupado=true; acceso();
  try{
    const r=await rpc('mary_ver_latidos',{p_token:usada});
    if(token!==usada)return;
    if(!Array.isArray(r.eventos)||typeof r.total!=='number')throw new Error('Respuesta inesperada');
    $('#total').textContent=String(r.total);
    $('#ultimo').textContent=r.eventos.length?fechaColombia(r.eventos[0].fecha):'Aún no hay latidos';
    const lista=document.createDocumentFragment();
    for(const e of r.eventos){
      const li=document.createElement('li'), cor=document.createElement('span'), time=document.createElement('time');
      cor.textContent='♥'; cor.setAttribute('aria-hidden','true');
      time.dateTime=e.fecha; time.textContent=fechaColombia(e.fecha);
      li.append(cor,time); lista.append(li);
    }
    $('#eventos').replaceChildren(lista);
    estado.textContent='Actualizado: '+fechaColombia(new Date());
  }catch(e){
    if(token!==usada)return;
    if(e.status===403||e.status===401){limpiar();estado.textContent='La llave no es válida o fue revocada.';}
    else estado.textContent='No se pudo actualizar. Los datos anteriores, si aparecen, pueden estar desactualizados.';
  }finally{ocupado=false;acceso();}
}
actualizar.addEventListener('click',cargar);
cerrar.addEventListener('click',()=>{
  token='';try{sessionStorage.removeItem(nombre);}catch{}
  limpiar();acceso();
});
acceso();if(token&&configurado)cargar();
setInterval(()=>{if(!document.hidden)cargar();},20000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)cargar();});
