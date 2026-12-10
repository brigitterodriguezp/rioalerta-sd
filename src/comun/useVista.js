import { useEffect, useState } from 'react';

// Navegación entre pestañas con el # de la dirección (#inicio, #mapa, #reportar, #alertas).
export const VISTAS = ['inicio', 'mapa', 'reportar', 'alertas'];
const leer = () => { const v = location.hash.slice(1); return VISTAS.includes(v) ? v : 'inicio'; };

export function useVista() {
  const [vista, setVista] = useState(leer);
  useEffect(() => {
    const f = () => setVista(leer());
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  const ir = v => {
    setVista(v);
    if (location.hash.slice(1) !== v) history.replaceState(null, '', '#' + v);
    window.scrollTo(0, 0);
  };
  return [vista, ir];
}
