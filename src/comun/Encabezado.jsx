// Encabezado y franja de alerta · Responsable: Brigitte
import { LV, ACT } from '../model/model.js';

export function Encabezado({ modo }) {
  return (
    <header className="top">
      <div className="brand"><img src="icons/icon-192.png" alt="" width="32" height="32" /><span>RíoAlerta SD</span></div>
      <span className="pill">{modo}</span>
    </header>
  );
}

export function Banner({ zona, r, sim }) {
  const on = r.lv >= 2;
  return (
    <div id="banner" role="alert" className={on ? 'on l' + r.lv : ''}>
      {on ? `${sim ? 'SIMULACRO · ' : ''}Alerta ${LV[r.lv]}: ${zona.name}. ${ACT[r.lv]}` : ''}
    </div>
  );
}
