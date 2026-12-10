# RíoAlerta SD

App móvil (PWA) de alerta temprana de inundaciones con IA y reportes ciudadanos para Santo Domingo de los Tsáchilas. EcoHack ESPE 2026, línea Prevención y Gestión de Riesgos Naturales.

Hecha con **React 19 + Vite** (framework) y publicada gratis en GitHub Pages. Costo: $0. Ninguna cuenta pide tarjeta de crédito.

## 1. Qué instalar (cada integrante, una sola vez)

1. **Node.js LTS**: descárguenlo de [nodejs.org](https://nodejs.org) (botón "LTS") e instálenlo con "Siguiente, Siguiente". Trae `npm`.
2. **Git** o **GitHub Desktop** ([desktop.github.com](https://desktop.github.com)). GitHub Desktop es lo más fácil si nunca usaron git.
3. **Visual Studio Code** ([code.visualstudio.com](https://code.visualstudio.com)) para editar.

Para comprobar, abran una terminal (en VS Code: menú Terminal → New Terminal) y escriban:

```bash
node -v    # debe decir v20.19 o más (ideal v22 o v24)
npm -v
```

## 2. Correr la app en su computadora

```bash
npm install      # solo la primera vez (o cuando cambie package.json); crea la carpeta node_modules
npm run dev      # abre la app en http://localhost:5173
```

- Cada vez que guardan un archivo, la página se actualiza sola.
- La terminal también muestra una dirección `Network: http://192.168.x.x:5173`: ábranla en el celular (mismo wifi) para probar.
- Para parar: `Ctrl + C` en la terminal.
- `npm run build` arma la versión final en `dist/`. Si da error, GitHub Pages tampoco va a funcionar: arréglenlo antes de subir.

**Nunca suban la carpeta `node_modules` ni `dist`** (ya están en `.gitignore`).

## 3. Quién toca qué (para no pisarse en git)

| Carpeta | Responsable | Qué hay |
|---|---|---|
| `src/model/model.js` | Andy | Modelo hidrológico y de riesgo (lo usa también el Worker) |
| `src/rios/` | Andy | Pestaña Ríos: datos en vivo, dibujo del río, gráfico, simulacro, "Por qué" |
| `src/mapa/` | Lady | Pestaña Mapa (Leaflet + OpenStreetMap) |
| `src/reportar/` | Lady | Pestaña Reportar, fotos y Firebase |
| `src/alertas/` | Axel | Pestaña Alertas, agentes, sirena, llamadas al Worker (Telegram y Gemini) |
| `worker/` | Axel | Cloudflare Worker (no usa React) |
| `src/App.jsx`, `src/comun/`, `src/app.css`, `public/`, `.github/` | Brigitte | Unión de pestañas, encabezado, estilos, PWA y publicación |
| `src/config.js` | Lady (Firebase) y Axel (Worker, Telegram) | Lo único que hay que rellenar |

Cómo trabajar con ramas:

1. Antes de empezar: cámbiense a `develop` y hagan **Pull** (traer cambios).
2. Creen su rama: `andy/modelo`, `lady/mapa`, `axel/telegram`…
3. Hagan cambios, `npm run dev` para probar, y **Commit** + **Push**.
4. En GitHub abran un **Pull Request** de su rama hacia `develop`. Brigitte lo revisa y lo une.
5. Cuando `develop` funciona, Brigitte abre un Pull Request de `develop` a `main`. Al unirlo, la app se publica sola.

## 4. Publicar en GitHub Pages (Brigitte, una sola vez)

1. En el repositorio: **Settings → Pages → Build and deployment → Source: GitHub Actions** (ya no "Deploy from a branch").
2. Listo. Cada vez que algo entra a `main`, la pestaña **Actions** compila y publica la app (tarda 1–2 min) en `https://brigitterodriguezp.github.io/rioalerta-sd/`.
3. En cada Pull Request, Actions también compila: si sale una ❌ roja, hay un error que arreglar antes de unir.

## Arquitectura

1. **Datos**: el navegador pide la lluvia por hora a Open-Meteo, sin llave, y el caudal diario a GloFAS a través de la Flood API de Open-Meteo.
2. **Modelo** (`src/model/model.js`):
   - Calcula la escorrentía con el Número de Curva SCS, ajustado según la lluvia de las últimas 72 h.
   - Aplica un hidrograma unitario triangular para cada río.
   - Pasa del caudal al nivel con una curva de descarga.
   - Calcula la probabilidad de desborde en 6 h con una regresión logística explicable.
3. **Frontend React**: `App.jsx` guarda el estado con hooks (`useRiesgo`, `useReportes`, `useBitacora`, `useAgentes`) y lo pasa a las 4 pestañas como componentes.
4. **Agentes**: Vigía (lee datos), Hidrólogo (pronostica), Comunicador (redacta con Gemini o plantilla), Coordinador (propone acciones).
5. **Nube**: GitHub Pages sirve la app; Firestore guarda los reportes y las fotos comprimidas; un Cloudflare Worker con cron cada hora revisa los ríos y publica en el canal de Telegram.
6. **PWA**: `public/manifest.webmanifest` y `public/sw.js` la hacen instalable y le permiten abrir sin conexión.

La app funciona sin configurar nada: los datos de lluvia en vivo y el simulacro andan desde el primer momento, y los reportes se guardan solo en el celular hasta que conecten Firebase.

## Puesta en marcha de los servicios

### 2. Firebase: reportes ciudadanos (15 min)
1. En [console.firebase.google.com](https://console.firebase.google.com) creen un proyecto. Se queda en el plan **Spark (gratis)**.
2. En Build → Authentication → Sign-in method, activen **Anónimo**.
3. En Build → Firestore Database, creen la base en modo producción.
4. En la pestaña **Reglas**, peguen el contenido de `firestore.rules` y publiquen.
5. En Configuración del proyecto → Tus apps → `</>` (Web), copien `apiKey`, `authDomain`, `projectId` y `appId` en `src/config.js`.
6. En Authentication → Settings → Authorized domains, agreguen `SU-USUARIO.github.io`.

**No activen Storage**: exige el plan Blaze con tarjeta. Las fotos se comprimen en el celular (menos de 300 KB) y se guardan en Firestore, que admite documentos de hasta 1 MiB. La miniatura va en `reportes` y la foto completa en `fotos`.

### 3. Telegram (10 min)
1. En Telegram, hablen con **@BotFather**, envíen `/newbot` y guarden el **token**. Nunca lo suban a GitHub.
2. Creen un **canal público**, por ejemplo `@RioAlertaSD`, y agreguen el bot como **administrador** con permiso para publicar.
3. Pongan el nombre del canal, sin la `@`, en `telegramCanal` dentro de `src/config.js`. La pestaña Alertas mostrará un código QR para unirse.

### 4. Gemini (5 min)
1. En [aistudio.google.com](https://aistudio.google.com), creen una **API key**. No pide tarjeta.
2. En AI Studio → Rate limits, revisen el cupo gratis. Es chico, del orden de 20 a 500 solicitudes al día según el modelo; por eso se usa un modelo Flash-Lite y solo se llama cuando cambia una alerta o llega una foto.
3. Si `gemini-flash-lite-latest` no aparece, cambien `GEMINI_MODEL` en `worker/wrangler.toml` por el Flash-Lite que liste AI Studio.

No suban fotos con rostros: en el plan gratis, Google puede usar el contenido para mejorar sus productos.

### 5. Cloudflare Worker (20 min)
Necesitan Node.js instalado. El Worker importa el modelo desde `src/model/model.js`, así que despliéguenlo desde la carpeta `worker/` del repositorio completo.

```bash
cd worker
npx wrangler login                       # abre el navegador; cuenta gratis
npx wrangler kv namespace create ESTADO  # copie el id en wrangler.toml
npx wrangler secret put TELEGRAM_TOKEN   # token de BotFather
npx wrangler secret put TELEGRAM_CHAT_ID # @RioAlertaSD
npx wrangler secret put GEMINI_API_KEY
npx wrangler secret put DEMO_PIN         # un número que solo sepa el equipo
npx wrangler deploy
```

1. En `wrangler.toml`, pongan `ALLOWED_ORIGIN = "https://SU-USUARIO.github.io"`.
2. Copien la URL que da `deploy`, por ejemplo `https://rioalerta.SU-USUARIO.workers.dev`, en `workerUrl` dentro de `src/config.js`.
3. Para probar, abran `https://.../salud` en el navegador. Debe responder `{"ok":true,"telegram":true,"gemini":true}`.

Límites gratis: 100 000 solicitudes al día y 5 tareas programadas por cuenta. Usamos una, cada hora.

## Guion de la demo (3 min)

1. Muestren el QR de la pestaña **Alertas** y pidan al jurado que se una al canal.
2. En **Ríos**, muestren los datos en vivo de hoy: lluvia real y caudal GloFAS.
3. Activen **Simulacro**, elijan *Tormenta extrema*, marquen *Enviar el simulacro al canal de Telegram* y pulsen **Reproducir**. La alerta sube de amarilla a naranja y a roja horas antes del desborde, suena la sirena y **les llega el mensaje a los celulares del jurado**. El mensaje empieza con "🧪 SIMULACRO".
4. Vayan a **Reportar**, tomen una foto, envíen el reporte y muestren cómo Gemini la clasifica y cómo aparece en el **Mapa**.
5. Cierren con *Por qué este nivel de riesgo*, que muestra la IA explicable, y con el costo de $0.

Antes de la demo, ingresen el PIN en Alertas → Ajustes del simulacro.

## Lo que falta calibrar (honestidad ante el jurado)

- Coordenadas, umbrales, población y puntos seguros de las 5 zonas son **aproximados**. Ajústenlos en `src/model/model.js` con información del GAD, la SNGR o noticias de eventos pasados.
- GloFAS tiene celdas de unos 5 km y es diario. Sirve de referencia para ríos grandes como el Toachi y el Baba; para el Pove y el Code manda el modelo de lluvia.
- No encontramos una API pública del INAMHI. Queda como fuente a futuro.
- Las notificaciones push en iPhone solo funcionan con la app instalada en la pantalla de inicio y un servidor de push. Por eso las alertas van por Telegram.

## Fuentes de datos

- Open-Meteo Forecast API y Flood API (GloFAS v4, Copernicus). Licencia CC-BY 4.0, uso no comercial.
- Mapa © colaboradores de OpenStreetMap.
