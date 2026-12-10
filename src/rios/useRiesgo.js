// Estado de los ríos: datos en vivo, simulacro y cálculo del riesgo · Responsable: Andy
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ZONES, N, NOW, PRESETS, storm, simulate, risk, plantilla, seriesDesdeOpenMeteo, horaGuayaquil } from '../model/model.js';
import { store } from '../comun/util.js';

const HORA = Number(horaGuayaquil().slice(11, 13));
const coords = { lat: ZONES.map(z => z.lat).join(','), lon: ZONES.map(z => z.lon).join(',') };

export function useRiesgo(log) {
  const [zone, setZoneS] = useState(() => store.get('ra.zone', 'pove'));
  const [sim, setSimS] = useState(false);
  const [preset, setPresetS] = useState('tormenta');
  const [I, setI] = useState(42);
  const [ant, setAnt] = useState(90);
  const [cur, setCur] = useState(NOW);
  const [live, setLive] = useState(() => store.get('ra.live', null));
  const [modo, setModo] = useState('Cargando datos…');
  const [playing, setPlaying] = useState(false);
  const [sonido, setSonido] = useState(true);
  const [enviarTg, setEnviarTg] = useState(false);
  // "evento" avisa a los agentes que deben revisar todo de nuevo (first) o reiniciar su memoria (reset)
  const [evento, setEvento] = useState({ n: 0, first: true, reset: false });
  const avisar = (first, reset) => setEvento(e => ({ n: e.n + 1, first, reset }));

  /* ---------- cálculo del modelo para las 5 zonas ---------- */
  const { sims, res } = useMemo(() => {
    const sims = {}, res = {};
    for (const z of ZONES) {
      const d = sim ? { rain: storm(I, 3), ant } : live?.zonas?.[z.id] || { rain: Array(N).fill(0), ant: 0 };
      sims[z.id] = { ...simulate(z, d.rain, d.ant), rain: d.rain, ant: d.ant };
      res[z.id] = risk(z, sims[z.id], d.rain, cur, d.ant);
    }
    return { sims, res };
  }, [live, sim, I, ant, cur]);

  const zona = ZONES.find(z => z.id === zone) || ZONES[0];
  const peor = ZONES.reduce((a, z) => (res[z.id].lv > res[a.id].lv || (res[z.id].lv === res[a.id].lv && res[z.id].p > res[a.id].p)) ? z : a, ZONES[0]);
  // etiqueta de hora para el índice i de la serie (en simulacro el "ahora" es la hora 14)
  const hh = useCallback(i => String(((HORA - (sim ? 14 : NOW) + i) % 24 + 24) % 24).padStart(2, '0') + ':00', [sim]);
  const mensaje = z => plantilla(z, res[z.id], res[z.id].tr3 != null ? hh(cur + res[z.id].tr3) : null);

  /* ---------- datos en vivo (Open-Meteo y GloFAS) ---------- */
  const simRef = useRef(sim); simRef.current = sim;
  const logRef = useRef(log); logRef.current = log;
  useEffect(() => {
    async function cargarDatos() {
      let nuevo = store.get('ra.live', null);
      try {
        const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${coords.lat}&longitude=${coords.lon}&hourly=precipitation&past_days=4&forecast_days=2&timezone=America%2FGuayaquil`);
        if (!r.ok) throw new Error(r.status);
        let j = await r.json(); if (!Array.isArray(j)) j = [j];
        const now = horaGuayaquil(), zonas = {};
        ZONES.forEach((z, i) => { zonas[z.id] = seriesDesdeOpenMeteo(j[i].hourly, now); });
        nuevo = { zonas, glofas: nuevo?.glofas || {}, t: Date.now() };
        setModo('En vivo · ' + now.slice(11));
        logRef.current('Vigía', `Lluvia actualizada de Open-Meteo para ${ZONES.length} zonas.`);
      } catch {
        setModo(nuevo ? 'Sin conexión · datos guardados' : 'Sin datos · use el simulacro');
      }
      try {
        const r = await fetch(`https://flood-api.open-meteo.com/v1/flood?latitude=${coords.lat}&longitude=${coords.lon}&daily=river_discharge,river_discharge_max&past_days=7&forecast_days=7`);
        let j = await r.json(); if (!Array.isArray(j)) j = [j];
        nuevo = nuevo || { zonas: {} }; nuevo.glofas = {};
        ZONES.forEach((z, i) => { nuevo.glofas[z.id] = { t: j[i].daily.time, q: j[i].daily.river_discharge, mx: j[i].daily.river_discharge_max }; });
      } catch { }
      if (nuevo) { store.set('ra.live', nuevo); setLive(nuevo); }
      avisar(true, false);
    }
    cargarDatos();
    const t = setInterval(() => { if (!simRef.current) cargarDatos(); }, 15 * 60 * 1000);
    return () => clearInterval(t);
  }, []);

  /* ---------- reproducción del simulacro ---------- */
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => setCur(c => Math.min(30, c + 1)), 1100);
    return () => clearInterval(t);
  }, [playing]);
  useEffect(() => { if (playing && cur >= 30) setPlaying(false); }, [playing, cur]);

  /* ---------- acciones que usan los componentes ---------- */
  const acciones = {
    setZone: id => { setZoneS(id); store.set('ra.zone', id); },
    setSim: on => { setPlaying(false); setSimS(on); setCur(on ? 11 : NOW); avisar(true, true); },
    setPreset: p => { setPlaying(false); setPresetS(p); setI(PRESETS[p].I); setAnt(PRESETS[p].ant); setCur(11); },
    setI, setAnt, setCur, setSonido, setEnviarTg,
    // empezar/pausar; devuelve true si empezó (para preparar el audio de la sirena)
    alternarPlay: () => {
      if (playing) { setPlaying(false); return false; }
      if (cur >= 30) { setCur(9); avisar(false, true); }
      setPlaying(true); return true;
    }
  };

  return { zone, zona, sim, preset, I, ant, cur, live, modo, playing, sonido, enviarTg, evento, sims, res, peor, hh, mensaje, ...acciones };
}
