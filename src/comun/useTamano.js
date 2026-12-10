import { useEffect, useRef, useState } from 'react';

// Mide el ancho y alto de un elemento y se actualiza cuando cambia (por ejemplo al girar el celular).
export function useTamano() {
  const ref = useRef(null);
  const [t, setT] = useState({ w: 0, h: 0 });
  useEffect(() => {
    const el = ref.current; if (!el) return;
    const ro = new ResizeObserver(() => setT({ w: el.clientWidth, h: el.clientHeight }));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, t];
}
