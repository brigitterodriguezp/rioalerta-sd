// RíoAlerta SD · Cloudflare Worker (plan gratis)
// Guarda en secreto el token de Telegram y la llave de Gemini. Tareas:
//  - Cada hora (cron): lee la lluvia de Open-Meteo, corre el modelo y publica en el canal si sube o baja la alerta.
//  - POST /simulacro: publica en el canal una alerta de SIMULACRO (protegida con PIN) para la demo.
//  - POST /clasificar: Gemini analiza la foto de un reporte ciudadano y devuelve severidad y resumen.
import { ZONES, N, LV, ACT, simulate, risk, plantilla, seriesDesdeOpenMeteo, horaGuayaquil } from '../../src/model/model.js';

const json = (data, status, env) => new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', ...cors(env) } });
const cors = env => ({ 'access-control-allow-origin': env.ALLOWED_ORIGIN || '*', 'access-control-allow-methods': 'POST, GET, OPTIONS', 'access-control-allow-headers': 'content-type' });

async function gemini(env, parts, schemaHint) {
  if (!env.GEMINI_API_KEY) return null;
  const model = env.GEMINI_MODEL || 'gemini-flash-lite-latest';
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
    body: JSON.stringify({ contents: [{ role: 'user', parts }], generationConfig: { responseMimeType: 'application/json', temperature: 0.3 } })
  });
  if (!r.ok) return null; // cupo agotado (429) u otro error: se usa la plantilla
  const j = await r.json();
  try { return JSON.parse(j.candidates[0].content.parts[0].text); } catch { return null; }
}

async function redactar(env, z, r, hora, simulacro) {
  const base = plantilla(z, r, hora);
  const ia = await gemini(env, [{ text:
`Eres el agente Comunicador de RíoAlerta SD, sistema de alerta temprana de inundaciones de Santo Domingo de los Tsáchilas, Ecuador.
Datos: río ${z.name}, sector ${z.sector}, nivel ${r.nivel.toFixed(2)} m, pico previsto en 6 h ${r.hmax.toFixed(2)} m, umbrales amarilla/naranja/roja ${z.th.join('/')} m, probabilidad de desborde ${Math.round(r.p * 100)} %, alerta ${LV[r.lv]}${r.tr3 != null ? `, desborde previsto a las ${hora}` : ''}. Acción del COE: ${ACT[r.lv]} Punto seguro: ${z.safe}.
Escribe un mensaje de Telegram en español de Ecuador, claro, sin alarmismo, máximo 90 palabras, con 2 o 3 acciones concretas y el número 911. Escala SNGR: Normal, Amarilla, Naranja, Roja.
Responde solo JSON: {"telegram": "..."}` }]);
  const txt = ia?.telegram ? String(ia.telegram).slice(0, 1200) : base.telegram;
  return { texto: (simulacro ? '🧪 SIMULACRO (ejercicio, no es una emergencia real)\n\n' : '') + txt, ia: !!ia?.telegram };
}

async function telegram(env, text) {
  const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_TOKEN}/sendMessage`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, text, disable_web_page_preview: true })
  });
  return r.ok;
}

async function revisar(env) {
  const lat = ZONES.map(z => z.lat).join(','), lon = ZONES.map(z => z.lon).join(',');
  const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&hourly=precipitation&past_days=4&forecast_days=2&timezone=America%2FGuayaquil`);
  let j = await r.json(); if (!Array.isArray(j)) j = [j];
  const now = horaGuayaquil(), out = [];
  for (const [i, z] of ZONES.entries()) {
    const { rain, ant } = seriesDesdeOpenMeteo(j[i].hourly, now);
    const rr = risk(z, simulate(z, rain, ant), rain, 24, ant);
    const prev = Number(await env.ESTADO.get('lv:' + z.id) || 0);
    if (rr.lv !== prev) {
      // avisar cuando sube, o cuando vuelve a normal después de naranja/roja
      if (rr.lv > prev || (rr.lv === 0 && prev >= 2)) {
        const hora = rr.tr3 != null ? String((Number(now.slice(11, 13)) + rr.tr3) % 24).padStart(2, '0') + ':00' : null;
        const { texto } = await redactar(env, z, rr, hora, false);
        await telegram(env, texto);
      }
      await env.ESTADO.put('lv:' + z.id, String(rr.lv)); // solo escribe cuando cambia (cuida el cupo de KV)
    }
    out.push({ zona: z.id, alerta: LV[rr.lv], prob: +rr.p.toFixed(2) });
  }
  return out;
}

export default {
  async fetch(req, env) {
    if (req.method === 'OPTIONS') return new Response(null, { headers: cors(env) });
    const url = new URL(req.url);
    try {
      if (url.pathname === '/salud') return json({ ok: true, telegram: !!env.TELEGRAM_TOKEN, gemini: !!env.GEMINI_API_KEY }, 200, env);

      if (url.pathname === '/simulacro' && req.method === 'POST') {
        const b = await req.json();
        if (!env.DEMO_PIN || String(b.pin) !== String(env.DEMO_PIN)) return json({ error: 'PIN incorrecto' }, 403, env);
        const z = ZONES.find(q => q.id === b.zona); if (!z) return json({ error: 'zona' }, 400, env);
        const rain = (Array.isArray(b.lluvia) ? b.lluvia : []).slice(0, N).map(v => Math.max(0, Math.min(200, +v || 0)));
        while (rain.length < N) rain.push(0);
        const ant = Math.max(0, Math.min(300, +b.ant || 0)), cur = Math.max(1, Math.min(30, +b.cur || 24));
        const rr = risk(z, simulate(z, rain, ant), rain, cur, ant);
        // límite simple: máx. 1 mensaje de simulacro cada 20 s
        const last = Number(await env.ESTADO.get('sim:last') || 0);
        if (Date.now() - last < 20000) return json({ error: 'Espere unos segundos' }, 429, env);
        await env.ESTADO.put('sim:last', String(Date.now()), { expirationTtl: 60 });
        const { texto, ia } = await redactar(env, z, rr, String(b.hora || '').slice(0, 5), true);
        const ok = await telegram(env, texto);
        return json({ ok, ia }, ok ? 200 : 502, env);
      }

      if (url.pathname === '/clasificar' && req.method === 'POST') {
        const b = await req.json();
        const foto = String(b.foto || '');
        if (!foto || foto.length > 450000) return json({ error: 'foto' }, 400, env);
        const ia = await gemini(env, [
          { inline_data: { mime_type: 'image/jpeg', data: foto } },
          { text: `Eres un analista de riesgos de Santo Domingo de los Tsáchilas, Ecuador. Un ciudadano reporta: tipo "${String(b.tipo).slice(0, 20)}", descripción "${String(b.desc || '').slice(0, 280)}".
Mira la foto y decide si muestra de verdad un problema de inundación, quebrada o alcantarilla tapada, río crecido, socavón o deslizamiento.
Responde solo JSON: {"valido": true/false, "severidad": 1-5, "resumen": "una frase de máximo 20 palabras sobre lo que se ve, sin describir personas"}` }
        ]);
        if (!ia) return json({ error: 'IA no disponible' }, 503, env);
        return json(ia, 200, env);
      }

      if (url.pathname === '/revisar' && req.method === 'POST') {
        if (String(url.searchParams.get('pin')) !== String(env.DEMO_PIN)) return json({ error: 'PIN' }, 403, env);
        return json(await revisar(env), 200, env);
      }
      return json({ error: 'ruta' }, 404, env);
    } catch (e) { return json({ error: 'interno' }, 500, env); }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(revisar(env)); }
};
