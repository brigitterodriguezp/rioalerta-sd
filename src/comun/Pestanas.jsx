// Barra de pestañas inferior · Responsable: Brigitte
const TABS = [
  { id: 'inicio', txt: 'Ríos', icon: <path d="M2 9c3-2 5-2 8 0s5 2 8 0 3-1 4-1M2 15c3-2 5-2 8 0s5 2 8 0 3-1 4-1" fill="none" stroke="currentColor" strokeWidth="2.2" /> },
  { id: 'mapa', txt: 'Mapa', icon: <path d="M9 3 3 5v16l6-2 6 2 6-2V3l-6 2z" fill="none" stroke="currentColor" strokeWidth="2" /> },
  { id: 'reportar', txt: 'Reportar', icon: <><rect x="3" y="7" width="18" height="13" rx="2" fill="none" stroke="currentColor" strokeWidth="2" /><circle cx="12" cy="13.5" r="3.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M8 7l2-3h4l2 3" /></> },
  { id: 'alertas', txt: 'Alertas', icon: <path d="M12 3a6 6 0 0 0-6 6v4l-2 3h16l-2-3V9a6 6 0 0 0-6-6zM10 19a2 2 0 0 0 4 0" /> }
];

export default function Pestanas({ vista, ir }) {
  return (
    <nav className="tabs" aria-label="Secciones">
      {TABS.map(t => (
        <button key={t.id} onClick={() => ir(t.id)} aria-current={vista === t.id ? 'page' : undefined}>
          <svg viewBox="0 0 24 24">{t.icon}</svg>{t.txt}
        </button>
      ))}
    </nav>
  );
}
