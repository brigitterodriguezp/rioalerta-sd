// "Por qué este nivel de riesgo": IA explicable · Responsable: Andy
import { fmt } from '../comun/util.js';

export default function PorQue({ z, r }) {
  return (
    <div className="card">
      <h2>Por qué este nivel de riesgo</h2>
      <p className="note">{z.name}: {Math.round(r.p * 100)} % de probabilidad de desborde en 6 h. Rojo sube el riesgo, verde lo baja.</p>
      <div className="why">
        {Object.entries(r.f).map(([k, v]) => {
          const c = Math.max(-3, Math.min(3, v)), wd = Math.abs(c) / 3 * 50;
          return (
            <div key={k}>
              <span>{k}</span>
              <span className="t"><i style={{ left: `${c < 0 ? 50 - wd : 50}%`, width: `${wd}%`, background: c < 0 ? 'var(--g)' : 'var(--r)' }} /></span>
              <em>{v > 0 ? '+' : ''}{fmt(v)}</em>
            </div>
          );
        })}
      </div>
    </div>
  );
}
