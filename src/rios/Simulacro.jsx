// Tarjeta del simulacro de tormenta · Responsable: Andy
import { prepararAudio } from '../alertas/sirena.js';

const PRESETS = [['normal', 'Día normal'], ['aguacero', 'Aguacero'], ['tormenta', 'Tormenta extrema']];

export default function Simulacro({ rios }) {
  const play = () => { if (rios.alternarPlay()) prepararAudio(); };
  return (
    <div className="card">
      <div className="row"><h2>Simulacro</h2>
        <label className="sw"><input type="checkbox" checked={rios.sim} onChange={e => rios.setSim(e.target.checked)} /> <span>Activar</span></label>
      </div>
      <p className="note">Úsenlo para la demo: simula una tormenta y muestra cómo se anticipa la alerta. Los datos reales se guardan y vuelven al apagarlo.</p>
      {rios.sim && (
        <div>
          <div className="presets">
            {PRESETS.map(([id, txt]) => <button key={id} aria-pressed={rios.preset === id} onClick={() => rios.setPreset(id)}>{txt}</button>)}
          </div>
          <label htmlFor="iInt">Intensidad máxima <output>{rios.I} mm/h</output></label>
          <input id="iInt" type="range" min="0" max="60" value={rios.I} onChange={e => rios.setI(+e.target.value)} />
          <label htmlFor="iAnt">Lluvia de las últimas 72 h <output>{rios.ant} mm</output></label>
          <input id="iAnt" type="range" min="0" max="150" step="5" value={rios.ant} onChange={e => rios.setAnt(+e.target.value)} />
          <div className="row gap">
            <button className="pri" onClick={play}>{rios.playing ? '❚❚ Pausar' : '▶ Reproducir'}</button>
            <label className="grow">Hora <output>{rios.hh(rios.cur)}</output>
              <input type="range" min="1" max="30" value={rios.cur} onChange={e => rios.setCur(+e.target.value)} />
            </label>
          </div>
          <label className="chk"><input type="checkbox" checked={rios.sonido} onChange={e => rios.setSonido(e.target.checked)} /> Sirena al pasar a roja</label>
          <label className="chk"><input type="checkbox" checked={rios.enviarTg} onChange={e => rios.setEnviarTg(e.target.checked)} /> Enviar el simulacro al canal de Telegram</label>
        </div>
      )}
    </div>
  );
}
