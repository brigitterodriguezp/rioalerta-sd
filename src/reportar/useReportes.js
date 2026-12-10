// Reportes ciudadanos: Firebase (Firestore) o modo local · Responsable: Lady
import { useEffect, useRef, useState } from 'react';
import { CONFIG } from '../config.js';
import { store } from '../comun/util.js';

export function useReportes() {
  const [lista, setLista] = useState(() => CONFIG.firebase.projectId ? [] : store.get('ra.rep', []));
  const [estado, setEstado] = useState(CONFIG.firebase.projectId ? '' : 'Modo local: los reportes se guardan solo en este celular hasta configurar Firebase.');
  const fb = useRef(null);

  useEffect(() => {
    if (!CONFIG.firebase.projectId) return;
    let cancelar = () => { };
    (async () => {
      try {
        // Firebase se descarga solo si está configurado (la app carga más rápido)
        const [{ initializeApp }, { getAuth, signInAnonymously }, fs] = await Promise.all([
          import('firebase/app'), import('firebase/auth'), import('firebase/firestore')]);
        const app = initializeApp(CONFIG.firebase);
        await signInAnonymously(getAuth(app));
        const db = fs.getFirestore(app);
        fb.current = { db, fs };
        cancelar = fs.onSnapshot(fs.query(fs.collection(db, 'reportes'), fs.orderBy('creado', 'desc'), fs.limit(50)), snap => {
          setLista(snap.docs.map(d => { const x = d.data(); return { ...x, id: d.id, creado: x.creado?.toMillis?.() }; }));
        });
      } catch { setEstado('No se pudo conectar con Firebase. Revise la configuración.'); }
    })();
    return () => cancelar();
  }, []);

  // Guarda un reporte. "foto" es la versión grande (va en la colección fotos), "rep.mini" la miniatura.
  async function guardar(rep, foto) {
    if (fb.current) {
      const { fs, db } = fb.current;
      const ref = await fs.addDoc(fs.collection(db, 'reportes'), { ...rep, creado: fs.serverTimestamp() });
      if (foto) await fs.setDoc(fs.doc(db, 'fotos', ref.id), { foto, creado: fs.serverTimestamp() });
    } else {
      setLista(l => { const n = [{ ...rep, creado: Date.now() }, ...l]; store.set('ra.rep', n.slice(0, 20)); return n; });
    }
  }

  return { lista, estado, guardar };
}
