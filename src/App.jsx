// RíoAlerta SD · componente principal · Responsable: Brigitte
// Une las 4 pestañas. Cada carpeta de src/ tiene un responsable para no pisarse en git:
//   src/rios/     Andy  (modelo, datos en vivo, simulacro, gráficos)
//   src/mapa/     Lady  (mapa Leaflet)
//   src/reportar/ Lady  (reportes ciudadanos y Firebase)
//   src/alertas/  Axel  (Telegram, Worker, agentes, sirena)
//   src/comun/    Brigitte (encabezado, pestañas, utilidades)
import { Encabezado, Banner } from './comun/Encabezado.jsx';
import Pestanas from './comun/Pestanas.jsx';
import { useVista } from './comun/useVista.js';
import { useRiesgo } from './rios/useRiesgo.js';
import VistaRios from './rios/VistaRios.jsx';
import VistaMapa from './mapa/VistaMapa.jsx';
import VistaReportar from './reportar/VistaReportar.jsx';
import { useReportes } from './reportar/useReportes.js';
import VistaAlertas from './alertas/VistaAlertas.jsx';
import { useBitacora } from './alertas/useBitacora.js';
import { useAgentes } from './alertas/useAgentes.js';

export default function App() {
  const [vista, ir] = useVista();
  const bitacora = useBitacora();
  const rios = useRiesgo(bitacora.log);
  useAgentes(rios, bitacora);
  const reportes = useReportes();
  const w = rios.peor;

  return (
    <>
      <Encabezado modo={rios.modo} />
      <Banner zona={w} r={rios.res[w.id]} sim={rios.sim} />
      <main>
        <section className="view" hidden={vista !== 'inicio'}><VistaRios rios={rios} /></section>
        <section className="view" hidden={vista !== 'mapa'}><VistaMapa activa={vista === 'mapa'} res={rios.res} reportes={reportes.lista} /></section>
        <section className="view" hidden={vista !== 'reportar'}><VistaReportar reportes={reportes} bitacora={bitacora} /></section>
        <section className="view" hidden={vista !== 'alertas'}><VistaAlertas rios={rios} bitacora={bitacora} /></section>
      </main>
      <Pestanas vista={vista} ir={ir} />
    </>
  );
}
