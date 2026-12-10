// RíoAlerta SD · modelo hidrológico y de riesgo (compartido por la PWA y el Worker)
// Lluvia horaria -> escorrentía (Número de Curva SCS ajustado por humedad antecedente)
// -> hidrograma unitario triangular -> caudal -> nivel (curva de descarga) -> probabilidad (regresión logística)
// IMPORTANTE: coordenadas, umbrales y población son APROXIMADOS. Calibrar con GAD / SNGR / INAMHI.

export const ZONES = [
  { id: 'pove', name: 'Río Pove', sector: 'Centro: Pío XII, Mercado 29 de Septiembre', pop: 18500, lag: 2, area: 1.0, base: 0.5, c: 0.42, th: [1.8, 2.4, 3.0], lat: -0.252, lon: -79.172, vul: 0.9, safe: 'Zona alta más cercana (por definir con el GAD)' },
  { id: 'code', name: 'Río Code', sector: 'Sectores urbanos del norte', pop: 9200, lag: 2, area: 0.9, base: 0.5, c: 0.40, th: [1.7, 2.3, 2.9], lat: -0.236, lon: -79.162, vul: 0.8, safe: 'Zona alta más cercana (por definir con el GAD)' },
  { id: 'baba', name: 'Río Baba', sector: 'Comuna San Gabriel del Baba', pop: 2400, lag: 5, area: 2.0, base: 0.8, c: 0.36, th: [2.4, 3.1, 3.8], lat: -0.300, lon: -79.250, vul: 0.75, safe: 'Casa comunal en zona alta (por definir)' },
  { id: 'damas', name: 'Río Damas', sector: 'Alluriquín', pop: 8000, lag: 2, area: 1.2, base: 0.6, c: 0.40, th: [2.0, 2.7, 3.3], lat: -0.316, lon: -78.992, vul: 0.7, safe: 'Zona alta de la parroquia (por definir)' },
  { id: 'toachi', name: 'Río Toachi', sector: 'Santa María del Toachi, Bimbe', pop: 3500, lag: 4, area: 2.6, base: 1.1, c: 0.33, th: [3.0, 3.8, 4.6], lat: -0.450, lon: -79.120, vul: 0.65, safe: 'Unidad educativa en zona alta (por definir)' }
];
export const N = 37;             // horas: 24 pasadas + ahora + 12 futuras
export const NOW = 24;           // índice de "ahora" con datos en vivo
export const LV = ['Normal', 'Amarilla', 'Naranja', 'Roja'];
export const ACT = [
  'Monitoreo normal.',
  'Vigilar cada 15 min y avisar a presidentes barriales.',
  'Preposicionar brigadas, abrir punto seguro y notificar a ECU 911.',
  'Evacuación preventiva, sirena comunitaria y coordinación con ECU 911 y Bomberos.'
];
export const PRESETS = { normal: { I: 4, w: 2, ant: 10 }, aguacero: { I: 22, w: 2, ant: 40 }, tormenta: { I: 42, w: 3, ant: 90 } };

export function storm(I, w, center = 20) {
  const r = [];
  for (let i = 0; i < N; i++) { const d = (i - center) / w; r.push(+(0.3 + I * Math.exp(-0.5 * d * d)).toFixed(2)); }
  return r;
}
export function curveNumber(ant) {
  return ant <= 13 ? 58 + 17 * ant / 13 : ant <= 55 ? 75 + 13 * (ant - 13) / 42 : Math.min(94, 88 + (ant - 55) * 0.06);
}
export function simulate(z, rain, ant) {
  const CN = curveNumber(ant), S = 25400 / CN - 254, Ia = 0.2 * S;
  let Pc = 0, Qp = 0; const q = [];
  for (const p of rain) { Pc += p; const Q = Pc > Ia ? (Pc - Ia) ** 2 / (Pc - Ia + S) : 0; q.push(Q - Qp); Qp = Q; }
  const L = z.lag, B = Math.round(2.67 * L), uh = []; let s = 0;
  for (let k = 0; k <= B; k++) { const v = k <= L ? k / L : Math.max(0, (B - k) / (B - L)); uh.push(v); s += v; }
  const flow = q.map((_, t) => { let f = 0; for (let k = 0; k < uh.length && k <= t; k++) f += q[t - k] * uh[k] / s; return 4 * z.area + ant * 0.03 * z.area + f * z.area; });
  const stage = flow.map(f => z.base + z.c * Math.pow(f, 0.6) - z.c * Math.pow(4 * z.area, 0.6) * 0.9);
  return { CN, flow, stage };
}
export const level = (h, th) => h >= th[2] ? 3 : h >= th[1] ? 2 : h >= th[0] ? 1 : 0;

export function risk(z, sim, rain, cur, ant) {
  const fut = sim.stage.slice(cur, cur + 7), hmax = Math.max(...fut);
  const p6 = rain.slice(Math.max(0, cur - 5), cur + 1).reduce((a, b) => a + b, 0);
  const tr = sim.stage[cur] - sim.stage[Math.max(0, cur - 3)];
  const f = {
    'Nivel pronosticado': 3.2 * (hmax / z.th[2] - 0.85),
    'Lluvia últimas 6 h': 0.045 * (p6 - 20),
    'Suelo saturado': 0.012 * (ant - 40),
    'Tendencia del río': 1.4 * tr,
    'Vulnerabilidad': 1.2 * (z.vul - 0.7)
  };
  const p = 1 / (1 + Math.exp(-(-0.6 + Object.values(f).reduce((a, b) => a + b, 0))));
  const now = level(sim.stage[cur], z.th);
  let fl = 0; fut.forEach(h => { fl = Math.max(fl, level(h, z.th)); });
  // alerta escalonada: la prevista solo sube según la probabilidad (evita falsas alarmas)
  const lv = Math.max(now, p >= 0.85 ? fl : p >= 0.7 ? Math.min(fl, 2) : p >= 0.5 ? Math.min(fl, 1) : 0);
  let tr3 = null; for (let i = cur; i < sim.stage.length; i++) if (sim.stage[i] >= z.th[2]) { tr3 = i - cur; break; }
  return { p, f, hmax, now, fl, lv, anticipada: lv > now, tr3, p6, nivel: sim.stage[cur], caudal: sim.flow[cur] * 6 };
}

const fmt = n => n.toLocaleString('es-EC', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

// Plantillas de mensajes (respaldo cuando no hay IA)
export function plantilla(z, r, horaDesborde) {
  if (r.lv === 0) return {
    titulo: 'Sin alertas', resumen: `${z.name} en nivel normal.`,
    sms: `RíoAlerta SD: ${z.name} en nivel normal. Seguimos vigilando. Emergencias: 911.`,
    telegram: `🟢 ${z.name} (${z.sector}) en nivel normal. Seguimos vigilando la lluvia y el caudal cada hora.`,
    voz: `Atención vecinos de ${z.sector}. El ${z.name} se encuentra en nivel normal.`
  };
  const act = ['', 'Esté atento a nuevos avisos y tenga lista su mochila de emergencia.', 'Prepárese para evacuar: documentos, agua y medicinas. Ubique su punto seguro.', 'Evacúe ahora hacia zonas altas por rutas seguras. No cruce el río ni puentes.'][r.lv];
  const cuando = r.lv === 3 && r.now < 3 && horaDesborde ? `podría desbordarse cerca de las ${horaDesborde}` : r.now === 3 ? 'está desbordándose' : `sube de nivel (${fmt(r.nivel)} m)`;
  const L = LV[r.lv].toUpperCase();
  return {
    titulo: `Alerta ${LV[r.lv]} · ${z.name}`,
    resumen: `${z.sector}: el río ${cuando}. ${act}`,
    sms: `ALERTA ${L} RíoAlerta SD: ${z.name} (${z.sector}) ${cuando}. ${act} Emergencias: 911.`,
    telegram: `${['🟢', '🟡', '🟠', '🔴'][r.lv]} ALERTA ${L} · ${z.name}\nSector: ${z.sector}\nSituación: el río ${cuando}. Probabilidad de desborde en 6 h: ${Math.round(r.p * 100)} %.\n\nQué hacer:\n• ${act}\n• Punto seguro: ${z.safe}\n• Ayude a niños, adultos mayores y personas con discapacidad.\n\nEmergencias: 911`,
    voz: `Atención. Alerta ${LV[r.lv]} en ${z.sector}. El ${z.name} ${cuando}. ${act} En emergencias llame al nueve uno uno.`
  };
}

// Convierte la respuesta horaria de Open-Meteo en {rain[N], ant}
export function seriesDesdeOpenMeteo(hourly, nowIso) {
  const p = hourly.precipitation.map(v => v || 0), t = hourly.time;
  let k = t.indexOf(nowIso); if (k < 0) k = t.length - 25;
  const rain = p.slice(k - 24, k + 13);
  while (rain.length < N) rain.push(0);
  const ant = p.slice(Math.max(0, k - 96), k - 24).reduce((a, b) => a + b, 0);
  return { rain, ant: Math.round(ant) };
}
export function horaGuayaquil(d = new Date()) {
  return d.toLocaleString('sv-SE', { timeZone: 'America/Guayaquil' }).slice(0, 13).replace(' ', 'T') + ':00';
}
