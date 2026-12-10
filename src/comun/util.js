// Utilidades compartidas · Responsable: Brigitte
export const fmt = (n, d = 2) => Number(n).toLocaleString('es-EC', { minimumFractionDigits: d, maximumFractionDigits: d });
// Colores de alerta: Normal, Amarilla, Naranja, Roja
export const LC = ['var(--g)', 'var(--y)', 'var(--o)', 'var(--r)'];
export const COLOR_HEX = ['#2e9e5b', '#f2c230', '#f07c1e', '#d8312a'];
// Guardar en el celular (localStorage) sin romperse si no se puede
export const store = {
  get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } }
};
export const reduceMotion = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
