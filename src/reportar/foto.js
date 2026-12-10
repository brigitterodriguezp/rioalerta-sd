// Comprime la foto en el celular para que quepa gratis en Firestore · Responsable: Lady
export function comprimir(file, max, calidad) {
  return new Promise((ok, mal) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
      c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(img.src); ok(c.toDataURL('image/jpeg', calidad));
    };
    img.onerror = mal; img.src = URL.createObjectURL(file);
  });
}

// Foto grande (< 300 KB) y miniatura (160 px)
export async function prepararFoto(file) {
  let q = 0.7, grande = await comprimir(file, 1024, q);
  while (grande.length > 300000 && q > 0.3) { q -= 0.15; grande = await comprimir(file, 900, q); }
  const mini = await comprimir(file, 160, 0.6);
  return { grande, mini };
}
