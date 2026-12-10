// Pestaña "Alertas": Telegram, agentes, mensaje e instalación · Responsable: Axel
import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { CONFIG } from '../config.js';
import { LC, store } from '../comun/util.js';
import { hablar } from './sirena.js';

const AGENTES = [['Vigía', 'Lee lluvia y caudal'], ['Hidrólogo', 'Pronostica 6 h'], ['Comunicador', 'Redacta con IA'], ['Coordinador', 'Propone acciones']];

export default function VistaAlertas({ rios, bitacora }) {
  const w = rios.peor, z = rios.res[w.id].lv > 0 ? w : rios.zona;
  const msg = (rios.sim ? '🧪 SIMULACRO\n' : '') + rios.mensaje(z).telegram;
  const [copiado, setCopiado] = useState('Copiar');
  const copiar = async () => {
    try { await navigator.clipboard.writeText(msg); setCopiado('Copiado'); } catch { setCopiado('No se pudo'); }
    setTimeout(() => setCopiado('Copiar'), 1500);
  };
  return (
    <>
      <Telegram />
      <div className="card">
        <h2>Equipo de agentes</h2>
        <div className="agents">
          {AGENTES.map(([n, d], i) => (
            <div key={n} className={'agent' + (bitacora.ocupados[i] ? ' busy' : '')}><b><i className="dot" />{n}</b><span>{d}</span></div>
          ))}
        </div>
        <ol className="log" aria-live="polite">
          {bitacora.entradas.map(e => (
            <li key={e.id} style={e.lv ? { borderLeft: `4px solid ${LC[e.lv]}` } : undefined}>
              <time>{e.hora}</time><span><b>{e.agente}</b> <span>{e.txt}</span></span>
            </li>
          ))}
        </ol>
      </div>
      <div className="card">
        <h2>Mensaje actual</h2>
        <pre className="msg">{msg}</pre>
        <div className="row gap">
          <button onClick={() => hablar(rios.mensaje(z).voz)}>🔊 Escuchar</button>
          <button onClick={copiar}>{copiado}</button>
        </div>
      </div>
      <Instalar />
      <details className="card"><summary>Ajustes del simulacro</summary>
        <label htmlFor="pin">PIN del simulacro (para enviar a Telegram)</label>
        <input id="pin" type="password" autoComplete="off" inputMode="numeric" defaultValue={store.get('ra.pin', '')} onChange={e => store.set('ra.pin', e.target.value)} />
        <p className="note">Solo el equipo lo conoce. Se guarda en este celular.</p>
      </details>
      <p className="note src">Datos: Open-Meteo (CC-BY 4.0) y GloFAS de Copernicus. Mapa © colaboradores de OpenStreetMap. Umbrales y zonas aproximados, pendientes de calibrar. Emergencias: 911.</p>
    </>
  );
}

function Telegram() {
  const c = CONFIG.telegramCanal, url = c ? 'https://t.me/' + encodeURIComponent(c) : '';
  const [qr, setQr] = useState('');
  useEffect(() => { if (url) QRCode.toDataURL(url, { width: 200, margin: 1 }).then(setQr).catch(() => { }); }, [url]);
  return (
    <div className="card tg">
      <h2>Reciba las alertas en Telegram</h2>
      <p>Únase al canal y su celular sonará cuando un río entre en alerta, en Android o iPhone.</p>
      <div className="qr">{qr && <img src={qr} alt={'Código QR del canal @' + c} width="200" height="200" />}</div>
      {url && <a className="btn pri big" href={url} target="_blank" rel="noopener">Abrir el canal en Telegram</a>}
      <p className="note">{c ? '@' + c : 'Falta configurar el canal de Telegram (src/config.js).'}</p>
    </div>
  );
}

function Instalar() {
  const [aviso, setAviso] = useState(null);
  const ios = /iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone;
  useEffect(() => {
    const f = e => { e.preventDefault(); setAviso(e); };
    window.addEventListener('beforeinstallprompt', f);
    return () => window.removeEventListener('beforeinstallprompt', f);
  }, []);
  if (!aviso && !ios) return null;
  const instalar = async () => { aviso.prompt(); await aviso.userChoice; setAviso(null); };
  return (
    <div className="card">
      <h2>Instalar la app</h2>
      <p className="note">{aviso ? 'Instálela para abrirla como una app y usarla sin conexión.' : 'En iPhone: toque Compartir y luego "Agregar a inicio".'}</p>
      {aviso && <button className="pri" onClick={instalar}>Instalar</button>}
    </div>
  );
}
