// Configuración de RíoAlerta SD. Rellenen estos valores siguiendo el README.
// Todo es opcional: si algo queda vacío, la app sigue funcionando en modo local.
export const CONFIG = {
  // Lady · Firebase > Configuración del proyecto > Tus apps > App web
  // (es público por diseño; la seguridad está en firestore.rules)
  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  },
  // Axel · URL del Cloudflare Worker, por ejemplo 'https://rioalerta.su-usuario.workers.dev'
  workerUrl: '',
  // Axel · Nombre público del canal de Telegram, sin @ (por ejemplo 'RioAlertaSD')
  telegramCanal: ''
};
