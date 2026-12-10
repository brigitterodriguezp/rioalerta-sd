// Los 4 agentes reaccionan cuando cambia el nivel de alerta de un río · Responsable: Axel
import { useEffect, useRef } from 'react';
import { ZONES, LV, ACT } from '../model/model.js';
import { fmt } from '../comun/util.js';
import { sirena } from './sirena.js';
import { enviarSimulacro, hayWorker } from './worker.js';

export function useAgentes(rios, { log, busy, hora }) {
  const previo = useRef({}), enviados = useRef(new Set()), ultimoEvento = useRef(-1);
  hora.current = () => rios.hh(rios.cur);

  useEffect(() => {
    const { res, sims, evento, playing, sim, cur, hh } = rios;
    let first = false;
    if (evento.n !== ultimoEvento.current) {
      ultimoEvento.current = evento.n; first = evento.first;
      if (evento.reset) { previo.current = {}; enviados.current.clear(); }
      if (evento.n === 0) log('Vigía', `Sistema iniciado: vigilando ${ZONES.length} ríos de Santo Domingo.`);
    }
    busy(0);
    for (const z of ZONES) {
      const r = res[z.id], o = previo.current[z.id] ?? 0;
      if (r.lv !== o || (first && r.lv > 0)) {
        busy(1); setTimeout(() => busy(2), 300); setTimeout(() => busy(3), 600);
        log('Hidrólogo', `${z.name}: ${fmt(r.nivel)} m ahora, pico de ${fmt(r.hmax)} m en 6 h. Prob. ${Math.round(r.p * 100)} %${r.anticipada ? ' (anticipada)' : ''}.`, r.lv);
        log('Comunicador', r.lv > o ? `Alerta ${LV[r.lv]} para ${z.sector}.` : `Baja a ${LV[r.lv]} en ${z.sector}.`, r.lv);
        log('Coordinador', `${z.name}: ${ACT[r.lv]}`, r.lv);
        if (r.lv === 3 && o < 3 && playing && rios.sonido) sirena();
        if (sim && playing && r.lv > o && r.lv >= 2 && rios.enviarTg) mandar(z, r);
      }
      previo.current[z.id] = r.lv;
    }

    async function mandar(z, r) {
      const k = z.id + r.lv; if (enviados.current.has(k)) return; enviados.current.add(k);
      if (!hayWorker()) { log('Comunicador', 'Falta configurar el Worker: el simulacro no se envió a Telegram.'); return; }
      try {
        const j = await enviarSimulacro({ zona: z.id, lluvia: sims[z.id].rain, ant: sims[z.id].ant, cur, hora: hh(cur + (r.tr3 ?? 0)) });
        log('Comunicador', j.ok ? `Enviado a Telegram${j.ia ? ' (redactado por Gemini)' : ' (plantilla)'}.` : `Telegram rechazó el envío: ${j.error}`, r.lv);
      } catch { log('Comunicador', 'No se pudo contactar al Worker.'); }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rios.res, rios.evento]);
}
