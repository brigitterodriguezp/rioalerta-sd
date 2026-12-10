// Pestaña "Mapa" con Leaflet y OpenStreetMap · Responsable: Lady
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import { ZONES, LV } from '../model/model.js';
import { fmt, COLOR_HEX } from '../comun/util.js';
import { TIPOS, fotoValida } from '../reportar/tipos.js';

// Texto seguro para los globos del mapa (Leaflet usa HTML)
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export default function VistaMapa({ activa, res, reportes }) {
  const div = useRef(null), mapa = useRef(null), capas = useRef(null);

  // el mapa se crea la primera vez que se abre la pestaña
  useEffect(() => {
    if (!activa) return;
    if (!mapa.current) {
      mapa.current = L.map(div.current, { zoomControl: true }).setView([-0.30, -79.12], 10);
      L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(mapa.current);
      capas.current = { zonas: L.layerGroup().addTo(mapa.current), rep: L.layerGroup().addTo(mapa.current) };
    }
    setTimeout(() => mapa.current?.invalidateSize(), 50);
  }, [activa]);

  // círculos de riesgo por zona
  useEffect(() => {
    if (!capas.current) return;
    capas.current.zonas.clearLayers();
    for (const z of ZONES) {
      const r = res[z.id];
      L.circle([z.lat, z.lon], { radius: 1500 + 600 * r.lv, color: COLOR_HEX[r.lv], fillColor: COLOR_HEX[r.lv], fillOpacity: .35, weight: 2 })
        .bindPopup(`<b>${esc(z.name)}</b><br>${esc(z.sector)}<br>Alerta: ${LV[r.lv]} · ${fmt(r.nivel)} m · ${Math.round(r.p * 100)} %`).addTo(capas.current.zonas);
    }
  }, [res, activa]);

  // puntos azules de reportes ciudadanos
  useEffect(() => {
    if (!capas.current) return;
    capas.current.rep.clearLayers();
    for (const r of reportes) if (typeof r.lat === 'number' && typeof r.lon === 'number')
      L.circleMarker([r.lat, r.lon], { radius: 9, color: '#fff', weight: 2, fillColor: '#2563eb', fillOpacity: 1 })
        .bindPopup(`<b>${esc(TIPOS[r.tipo] || 'Reporte')}</b><br>${esc(r.ia?.resumen || r.desc || '')}${fotoValida(r.mini) ? `<img alt="" src="${r.mini}">` : ''}`).addTo(capas.current.rep);
  }, [reportes, activa]);

  return (
    <>
      <div id="map" ref={div} aria-label="Mapa de riesgo" />
      <div className="legend"><span><i className="d l0" />Normal</span><span><i className="d l1" />Amarilla</span><span><i className="d l2" />Naranja</span><span><i className="d l3" />Roja</span><span><i className="d rep" />Reporte ciudadano</span></div>
      <p className="note">Ubicación de las zonas aproximada. Toque un reporte para ver la foto.</p>
    </>
  );
}
