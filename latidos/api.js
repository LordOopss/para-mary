import {SUPABASE_URL, SUPABASE_KEY} from './config.js';
export const tokenValido = t => typeof t === 'string' && /^[0-9a-f]{64}$/.test(t);
export const configurado = /^https:\/\/[a-z0-9-]+\.supabase\.co\/?$/.test(SUPABASE_URL)
  && !SUPABASE_URL.includes('TU-PROYECTO') && /^sb_publishable_[\w-]+$/.test(SUPABASE_KEY)
  && !SUPABASE_KEY.includes('REEMPLAZAR');
export async function rpc(nombre, datos) {
  if (!configurado) throw new Error('Falta configurar Supabase.');
  const controlador = new AbortController();
  const timeout = setTimeout(() => controlador.abort(), 15000);
  try {
    const res = await fetch(SUPABASE_URL.replace(/\/$/,'') + '/rest/v1/rpc/' + nombre, {
      method: 'POST', headers: {'apikey':SUPABASE_KEY,'Content-Type':'application/json'},
      body:JSON.stringify(datos), signal:controlador.signal, cache:'no-store'
    });
    if (!res.ok) {
      const e = new Error('No se pudo conectar.');
      e.status = res.status; throw e;
    }
    return await res.json();
  } finally {clearTimeout(timeout);}
}
export function leerLlave(param, almacenamiento, nombre) {
  const fragmento = new URLSearchParams(location.hash.slice(1));
  const entrada = fragmento.get(param);
  if (entrada !== null) {
    history.replaceState(history.state,'',location.pathname+location.search);
    if (tokenValido(entrada)) {
      try {almacenamiento.setItem(nombre,entrada);} catch {}
      return entrada;
    }
    return '';
  }
  try {const t=almacenamiento.getItem(nombre); return tokenValido(t)?t:'';} catch {return '';}
}
export const fechaColombia = v => new Intl.DateTimeFormat('es-CO',{
  dateStyle:'long',timeStyle:'short',timeZone:'America/Bogota'
}).format(new Date(v));
