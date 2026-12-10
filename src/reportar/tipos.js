// Tipos de reporte ciudadano · Responsable: Lady
export const TIPOS = { quebrada: 'Quebrada tapada', calle: 'Calle inundada', rio: 'Río crecido', socavon: 'Socavón o deslizamiento' };
export const fotoValida = s => /^data:image\/jpeg;base64,/.test(s || '');
