// Bitácora de los agentes (lo que muestra "Equipo de agentes") · Responsable: Axel
import { useCallback, useRef, useState } from 'react';

export function useBitacora() {
  const [entradas, setEntradas] = useState([]);
  const [ocupados, setOcupados] = useState([false, false, false, false]);
  const hora = useRef(() => '');
  const id = useRef(0);

  // agente: 'Vigía' | 'Hidrólogo' | 'Comunicador' | 'Coordinador'; lv: nivel de alerta para el color
  const log = useCallback((agente, txt, lv) => {
    const e = { id: ++id.current, hora: hora.current(), agente, txt, lv };
    setEntradas(l => [e, ...l].slice(0, 60));
  }, []);

  // enciende el punto del agente i por un momento
  const busy = useCallback(i => {
    setOcupados(o => o.map((v, k) => k === i ? true : v));
    setTimeout(() => setOcupados(o => o.map((v, k) => k === i ? false : v)), 900);
  }, []);

  return { entradas, ocupados, log, busy, hora };
}
