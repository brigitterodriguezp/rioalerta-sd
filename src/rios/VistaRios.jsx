// Pestaña "Ríos" · Responsable: Andy
import { ZONES, LV, ACT } from '../model/model.js';
import { horaGuayaquil } from '../model/model.js';
import { fmt, LC } from '../comun/util.js';
import RioSvg from './RioSvg.jsx';
import Grafico from './Grafico.jsx';
import Simulacro from './Simulacro.jsx';
import PorQue from './PorQue.jsx';

function textoGlofas(rios) {
  if (rios.sim) return 'Simulacro activo: lluvia y suelo vienen de los controles de abajo.';
  const gl = rios.live?.glofas?.[rios.zone];
  if (!gl) return '';
  const i = gl.t.indexOf(horaGuayaquil().slice(0, 10));
  const q = gl.q[i >= 0 ? i : 7], mx = Math.max(...gl.mx.filter(v => v != null));
  return `Caudal GloFAS (diario, celda de 5 km, referencial): ${fmt(q ?? 0, 1)} m³/s hoy; máximo previsto en 7 días ${fmt(mx, 1)} m³/s.`;
}

export default function VistaRios({ rios }) {
  const { zona: z, res, sims, cur, peor: w, sim } = rios;
  const r = res[z.id], rw = res[w.id];
  return (
    <>
      <div className={'status l' + rw.lv}>
        <b>{rw.lv ? `Alerta ${LV[rw.lv]} · ${w.name}` : 'Todos los ríos en normal'}</b>
        <span>{rw.lv
          ? `${w.sector}. ${rw.anticipada && rw.tr3 != null ? `Desborde previsto en ${rw.tr3} h.` : ACT[rw.lv]}`
          : `Pronóstico a 6 h sin riesgo de desborde${sim ? ' (simulacro)' : ''}.`}</span>
      </div>

      <div className="chips" role="group" aria-label="Zona">
        {ZONES.map(q => (
          <button key={q.id} aria-pressed={q.id === z.id} onClick={() => rios.setZone(q.id)}>
            <i style={{ background: LC[res[q.id].lv] }} />{q.name.replace('Río ', '')}
          </button>
        ))}
      </div>

      <div className="card">
        <h2>{z.name} · {z.sector}</h2>
        <div className="fig river"><RioSvg z={z} s={sims[z.id]} cur={cur} /></div>
        <div className="read">
          <div><b>{fmt(r.nivel)} m</b><span>Nivel ahora</span></div>
          <div><b>{Math.round(r.p * 100)} %</b><span>Prob. desborde 6 h</span></div>
          <div><b>{r.now === 3 ? 'Desbordado' : r.lv > 0 && r.tr3 != null ? `${r.tr3} h` : 'Sin alerta'}</b><span>Anticipación</span></div>
          <div><b>{fmt(sims[z.id].rain[cur], 1)} mm/h</b><span>Lluvia ahora</span></div>
        </div>
        <div className="fig chart"><Grafico z={z} s={sims[z.id]} cur={cur} hh={rios.hh} /></div>
        <p className="note">{textoGlofas(rios)}</p>
      </div>

      <Simulacro rios={rios} />
      <PorQue z={z} r={r} />
    </>
  );
}
