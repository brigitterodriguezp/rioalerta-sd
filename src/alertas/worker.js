// Llamadas al Cloudflare Worker (Telegram y Gemini) · Responsable: Axel
import { CONFIG } from '../config.js';
import { store } from '../comun/util.js';

export const hayWorker = () => !!CONFIG.workerUrl;

// Publica una alerta de SIMULACRO en el canal de Telegram (protegida con el PIN del equipo)
export async function enviarSimulacro({ zona, lluvia, ant, cur, hora }) {
  const resp = await fetch(CONFIG.workerUrl + '/simulacro', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ pin: store.get('ra.pin', ''), zona, lluvia, ant, cur, hora })
  });
  const j = await resp.json();
  return { ok: resp.ok, ia: !!j.ia, error: j.error || resp.status };
}

// Gemini clasifica la foto de un reporte ciudadano; devuelve null si no se pudo
export async function clasificarFoto({ foto, tipo, desc }) {
  const r = await fetch(CONFIG.workerUrl + '/clasificar', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ foto, tipo, desc })
  });
  if (!r.ok) return null;
  const j = await r.json();
  return { valido: !!j.valido, severidad: Math.max(1, Math.min(5, +j.severidad || 1)), resumen: String(j.resumen || '').slice(0, 200) };
}
