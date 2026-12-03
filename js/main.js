import { cargarCatalogoEjercicios } from './catalogo.js';
import { inicializarChangelog } from './changelog.js';
import { inicializarBackup } from './backup.js';
import { inicializarModalConfirmar } from './ui/confirmar.js';
import { inicializarNavegacion, inicializarTabs } from './ui/navegacion.js';
import { inicializarSteppers } from './ui/steppers.js';
import { inicializarCierreModalesBackdrop } from './ui/modales.js';
import { inicializar1RM } from './marcas.js';
import { inicializarCalculadoraDiscos } from './calc-discos.js';
import { renderizarMeetDay, inicializarCompeticion } from './competicion.js';
import { inicializarModuloEvolucion } from './evolucion.js';
import { inicializarModoApp } from './modo-app.js';
import {
    renderizarRutinasConstructor,
    inicializarConstructor,
    inicializarDelegacionRutinasConstructor,
} from './constructor.js';
import { inicializarCronometro } from './cronometro.js';
import {
    renderizarRutinasEntrenar,
    inicializarEventosEntrenamientoActivo,
    inicializarDelegacionRutinasEntrenar,
} from './entrenamiento.js';
import {
    renderizarHistorial,
    inicializarModalDetalleSesion,
    inicializarModalEditarSesion,
    inicializarDelegacionHistorial,
} from './historial.js';
import {
    registrarCapturaInstalacionPWA,
    inicializarInstalacionPWA,
} from './pwa.js';

function inicializarParte3() {
    inicializarCronometro();
    inicializarEventosEntrenamientoActivo();
    inicializarModalDetalleSesion();
    inicializarModalEditarSesion();
}

/**
 * INICIALIZACIÓN DEFINITIVA Y UNIFICADA (initApp).
 * Se encarga de arrancar todos los módulos de las Partes 1, 2 y 3 sin condiciones de carrera.
 */
async function initApp() {
    console.log('[INIT] [QA Engine] Inicializando PowerLifting Tracker...');

    // 1. Cargar el catálogo JSON + personalizados
    await cargarCatalogoEjercicios();

    // 2. Sistemas base de interfaz
    inicializarNavegacion();
    inicializarTabs();
    inicializarSteppers();
    inicializarModalConfirmar();
    inicializarCierreModalesBackdrop();

    // 3. Módulo 1RM, Coeficientes, Calculadora de Carga y Changelog
    inicializar1RM();
    inicializarCalculadoraDiscos();
    inicializarChangelog();
    inicializarBackup();

    // 4. Módulo Constructor de Rutinas (Parte 2)
    inicializarConstructor();

    // 5. Módulo Entrenamiento Activo y Cronómetro (Parte 3)
    inicializarParte3();

    // 6. Módulos de Tarima (Meet Day) y Evolución de Fuerza (Sparklines)
    inicializarCompeticion();
    inicializarModuloEvolucion();

    // 7. Delegaciones permanentes de eventos dinámicos
    inicializarDelegacionRutinasEntrenar();
    inicializarDelegacionRutinasConstructor();
    inicializarDelegacionHistorial();

    // 8. Renderizado inicial de vistas
    renderizarRutinasEntrenar();
    renderizarRutinasConstructor();
    renderizarHistorial();
    renderizarMeetDay();

    // 9. Inicializar instalador PWA
    inicializarInstalacionPWA();

    // 10. Inicializar selector de modo de aplicación
    inicializarModoApp();

    document.documentElement.dataset.appListo = '1';
    console.log('[OK] [QA Engine] Todos los botones y eventos quedaron conectados correctamente.');
}

// Capturar beforeinstallprompt antes de completar la carga asíncrona
registrarCapturaInstalacionPWA();

// Registro del Service Worker con rutas relativas y actualización automática
if ('serviceWorker' in navigator) {
    // Si se activa un nuevo Service Worker en segundo plano, recargar limpiamente sin reinstalar
    let recargando = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => {
        if (recargando) return;
        recargando = true;
        window.location.reload();
    });

    window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js')
            .then((registration) => {
                console.log('[PWA] Service Worker registrado con éxito. Scope:', registration.scope);
                // Comprobar automáticamente si hay una nueva versión
                registration.update();
            })
            .catch((error) => {
                console.warn('[PWA] Error al registrar el Service Worker:', error);
            });
    });
}

// Disparo seguro e inmediato de la inicialización unificada
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}
