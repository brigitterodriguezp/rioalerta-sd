// Pestaña "Reportar" · Responsable: Lady
import { useState } from 'react';
import { prepararFoto } from './foto.js';
import { TIPOS, fotoValida } from './tipos.js';
import { clasificarFoto, hayWorker } from '../alertas/worker.js';

export default function VistaReportar({ reportes, bitacora }) {
  const [foto, setFoto] = useState(null);       // { grande, mini }
  const [pos, setPos] = useState(null);
  const [gpsTxt, setGpsTxt] = useState('Sin ubicación');
  const [msg, setMsg] = useState('');
  const [enviando, setEnviando] = useState(false);

  const elegirFoto = async e => {
    const f = e.target.files[0]; if (!f) return;
    setMsg('Comprimiendo foto…');
    try { const p = await prepararFoto(f); setFoto(p); setMsg(`Foto lista (${Math.round(p.grande.length * 0.75 / 1024)} KB).`); }
    catch { setMsg('No se pudo leer la foto.'); }
  };

  const ubicar = () => {
    if (!navigator.geolocation) { setGpsTxt('Este navegador no da ubicación.'); return; }
    setGpsTxt('Buscando…');
    navigator.geolocation.getCurrentPosition(
      p => { const q = { lat: +p.coords.latitude.toFixed(5), lon: +p.coords.longitude.toFixed(5) }; setPos(q); setGpsTxt(`${q.lat}, ${q.lon} (±${Math.round(p.coords.accuracy)} m)`); },
      () => setGpsTxt('Sin permiso de ubicación.'), { enableHighAccuracy: true, timeout: 15000 });
  };

  const enviar = async e => {
    e.preventDefault();
    const form = e.target, tipo = new FormData(form).get('tipo');
    if (!tipo) { setMsg('Elija qué está pasando.'); return; }
    if (!pos) { setMsg('Toque "Usar mi ubicación" para ubicar el reporte en el mapa.'); return; }
    setEnviando(true);
    const rep = { tipo, desc: String(new FormData(form).get('desc') || '').trim().slice(0, 280), lat: pos.lat, lon: pos.lon, mini: foto?.mini || '' };
    // 1) IA: clasificar la foto con Gemini a través del Worker
    if (foto && hayWorker()) {
      try {
        const ia = await clasificarFoto({ foto: foto.grande.split(',')[1], tipo, desc: rep.desc });
        if (ia) { rep.ia = ia; bitacora.busy(2); bitacora.log('Comunicador', `Gemini clasificó un reporte: severidad ${ia.severidad}/5.`); }
      } catch { }
    }
    // 2) Guardar
    try {
      await reportes.guardar(rep, foto?.grande);
      setMsg(rep.ia ? `Reporte enviado. IA: ${rep.ia.resumen}` : 'Reporte enviado. Gracias.');
      form.reset(); setFoto(null);
    } catch { setMsg('No se pudo guardar el reporte. Intente de nuevo.'); }
    setEnviando(false);
  };

  return (
    <>
      <form className="card" onSubmit={enviar}>
        <h2>Reportar un problema</h2>
        <fieldset className="tipos"><legend>¿Qué está pasando?</legend>
          <label><input type="radio" name="tipo" value="quebrada" required /> Quebrada o alcantarilla tapada</label>
          <label><input type="radio" name="tipo" value="calle" /> Calle inundada</label>
          <label><input type="radio" name="tipo" value="rio" /> Río crecido</label>
          <label><input type="radio" name="tipo" value="socavon" /> Socavón o deslizamiento</label>
        </fieldset>
        <label htmlFor="foto">Foto</label>
        <input id="foto" type="file" accept="image/*" capture="environment" onChange={elegirFoto} />
        {foto && <img id="prev" src={foto.grande} alt="Vista previa de la foto" />}
        <label htmlFor="desc">Descripción (opcional)</label>
        <textarea id="desc" name="desc" maxLength="280" rows="3" placeholder="Ej.: el agua llega a la vereda frente a la escuela" />
        <div className="row gap"><button type="button" onClick={ubicar}>📍 Usar mi ubicación</button><span className="note">{gpsTxt}</span></div>
        <p className="note">No fotografíe rostros. La foto se analiza con IA para clasificar el reporte.</p>
        <button className="pri big" type="submit" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar reporte'}</button>
        <p className="note" aria-live="polite">{msg || reportes.estado}</p>
      </form>
      <div className="card">
        <h2>Reportes recientes</h2>
        <ul className="rlist">
          {reportes.lista.length === 0 && <li className="note">Aún no hay reportes.</li>}
          {reportes.lista.slice(0, 30).map((r, i) => (
            <li key={r.id || i}>
              <img alt="" src={fotoValida(r.mini) ? r.mini : undefined} />
              <div>
                <b>{TIPOS[r.tipo] || 'Reporte'}</b>{' '}
                {r.ia?.severidad && <span className={'sev l' + Math.min(3, Math.max(0, Math.round((+r.ia.severidad - 1) * 3 / 4)))}>Severidad {r.ia.severidad}/5</span>}
                <small>{r.ia?.resumen || r.desc || ''}</small>
                <small>{r.creado ? new Date(r.creado).toLocaleString('es-EC', { dateStyle: 'short', timeStyle: 'short' }) : ''}</small>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
