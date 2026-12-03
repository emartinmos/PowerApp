const CACHE_NAME = 'powerlifting-pwa-v1.8.1-20261201';

const ASSETS = [
    './',
    './index.html',
    './manifest.json',
    './css/styles.css',
    './js/backup.js',
    './js/calc-discos.js',
    './js/catalogo.js',
    './js/changelog.js',
    './js/competicion.js',
    './js/constructor.js',
    './js/cronometro.js',
    './js/entrenamiento.js',
    './js/evolucion.js',
    './js/formulas.js',
    './js/historial.js',
    './js/main.js',
    './js/marcas.js',
    './js/modo-app.js',
    './js/pwa.js',
    './js/state.js',
    './js/storage.js',
    './js/ui/confirmar.js',
    './js/ui/modales.js',
    './js/ui/navegacion.js',
    './js/ui/steppers.js',
    './js/ui/toast.js',
    './js/utils.js',
    './data/ejercicios.json',
    './icons/icon.svg',
    './icons/apple-touch-icon.png',
    './icons/icon-192.png',
    './icons/icon-512.png',
    './icons/icon-512-maskable.png'
];

// Tiempo máximo de espera a la red en navegación antes de servir la caché
const TIMEOUT_RED_MS = 3000;

// 1. INSTALACIÓN: Precargar recursos y activar inmediatamente sin esperar
// `cache: 'reload'` evita que el precache reciba copias antiguas de la caché HTTP del navegador
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then((cache) => cache.addAll(ASSETS.map((url) => new Request(url, { cache: 'reload' }))))
            .then(() => self.skipWaiting())
    );
});

// 2. ACTIVACIÓN: Purgar cachés antiguas y tomar control inmediato de clientes abiertos
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames.map((name) => {
                    if (name !== CACHE_NAME) {
                        return caches.delete(name);
                    }
                })
            );
        }).then(() => self.clients.claim())
    );
});

// 3. FETCH: estrategia según el tipo de petición
// - Navegación (HTML): Network-First con timeout. Con mala cobertura en el gimnasio
//   no se espera más de TIMEOUT_RED_MS; se sirve la caché y la red actualiza en segundo plano.
// - Recursos estáticos (JS, CSS, JSON, iconos): Stale-While-Revalidate. Respuesta
//   instantánea desde caché y actualización en segundo plano. Cada release cambia
//   CACHE_NAME, lo que precarga la versión nueva y recarga la app vía `controllerchange`.
self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    if (new URL(request.url).origin !== self.location.origin) return;

    if (request.mode === 'navigate') {
        event.respondWith(networkFirstConTimeout(event));
    } else {
        event.respondWith(staleWhileRevalidate(event));
    }
});

function guardarEnCache(request, response) {
    if (!response || !response.ok || response.type !== 'basic') return Promise.resolve();
    return caches.open(CACHE_NAME).then((cache) => cache.put(request, response));
}

function buscarNavegacionEnCache(request) {
    return caches.match(request, { ignoreSearch: true })
        .then((cached) => cached || caches.match('./index.html'));
}

function networkFirstConTimeout(event) {
    const request = event.request;
    const promesaRed = fetch(request).then((response) => {
        event.waitUntil(guardarEnCache(request, response.clone()));
        return response;
    });
    // Mantiene vivo el SW para completar la actualización aunque se haya respondido desde caché
    event.waitUntil(promesaRed.catch(() => {}));

    return new Promise((resolve) => {
        let resuelto = false;
        const responder = (response) => {
            if (resuelto) return;
            resuelto = true;
            resolve(response);
        };

        const temporizador = setTimeout(() => {
            buscarNavegacionEnCache(request).then((cached) => {
                if (cached) responder(cached);
                // Sin caché: se sigue esperando a la red
            });
        }, TIMEOUT_RED_MS);

        promesaRed
            .then((response) => {
                clearTimeout(temporizador);
                responder(response);
            })
            .catch(() => {
                clearTimeout(temporizador);
                buscarNavegacionEnCache(request)
                    .then((cached) => responder(cached || Response.error()));
            });
    });
}

function staleWhileRevalidate(event) {
    const request = event.request;
    const promesaRed = fetch(request).then((response) => {
        event.waitUntil(guardarEnCache(request, response.clone()));
        return response;
    });
    event.waitUntil(promesaRed.catch(() => {}));

    return caches.match(request).then((cached) => cached || promesaRed);
}
