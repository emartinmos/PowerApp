/* ========================================
   PowerLifting Tracker - App.js
   PARTE 1: Estado, localStorage, Catálogo,
   Navegación SPA, Steppers, Tabs, Toast, 1RM
   ======================================== */

'use strict';

import { cargarCatalogoEjercicios } from './catalogo.js';
import { inicializarChangelog } from './changelog.js';
import { inicializarBackup } from './backup.js';
import { mostrarToast } from './ui/toast.js';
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

// ------------------------------------------------------------
// H. INICIALIZACIÓN FINAL DEL BLOQUE 3 (UNIFICADA)
// ------------------------------------------------------------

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
    if (typeof inicializarConstructor === 'function') {
        inicializarConstructor();
    }

    // 5. Módulo Entrenamiento Activo y Cronómetro (Parte 3)
    if (typeof inicializarCronometro === 'function') {
        inicializarCronometro();
    }
    if (typeof inicializarEventosEntrenamientoActivo === 'function') {
        inicializarEventosEntrenamientoActivo();
    }
    if (typeof inicializarModalDetalleSesion === 'function') {
        inicializarModalDetalleSesion();
    }
    if (typeof inicializarModalEditarSesion === 'function') {
        inicializarModalEditarSesion();
    }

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

// ============================================================
// 17. MÓDULO PROGRESSIVE WEB APP (PWA & OFFLINE)
// ============================================================

let eventoInstalacionPWA = null;

/**
 * Detecta si el dispositivo del usuario es un entorno iOS (iPhone, iPad, iPod)
 * contemplando también iPads con iPadOS 13+ que envían plataforma MacIntel con pantalla táctil.
 * @returns {boolean}
 */
function esDispositivoIOS() {
    const ua = window.navigator.userAgent || '';
    const esIOS = /iPad|iPhone|iPod/.test(ua);
    const esIPadOS = navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
    return esIOS || esIPadOS;
}

/**
 * Comprueba si la aplicación se está ejecutando en modo standalone (instalada en pantalla de inicio)
 * comprobando media queries CSS estándar y la propiedad propietaria de WebKit en iOS.
 * @returns {boolean}
 */
function estaEnModoStandalone() {
    const standaloneMQ = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    const standaloneNav = window.navigator.standalone === true;
    return Boolean(standaloneMQ || standaloneNav);
}

/**
 * Abre el modal con las instrucciones de instalación paso a paso en Safari para iOS.
 */
function abrirModalInstalarIOS() {
    const modal = document.getElementById('modal-instalar-ios');
    if (modal) {
        modal.classList.add('activo');
    }
}

/**
 * Cierra el modal de instrucciones de instalación para iOS.
 */
function cerrarModalInstalarIOS() {
    const modal = document.getElementById('modal-instalar-ios');
    if (modal) {
        modal.classList.remove('activo');
    }
}

// Capturar el evento beforeinstallprompt de Chrome/Android de inmediato (sin race condition)
window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    eventoInstalacionPWA = e;

    // Si ya está en modo standalone, no mostrar el botón
    if (estaEnModoStandalone()) return;

    const btnInstalar = document.getElementById('btn-instalar-app');
    if (btnInstalar) {
        btnInstalar.style.display = 'inline-flex';
    }
    console.log('[PWA] Evento beforeinstallprompt capturado.');
});

/**
 * Conecta los listeners del botón de instalación, modal de iOS y evento appinstalled.
 */
function inicializarInstalacionPWA() {
    const btnInstalar = document.getElementById('btn-instalar-app');
    const btnCerrarModalIOS = document.getElementById('btn-cerrar-modal-ios');
    const btnCerrarIOSFooter = document.getElementById('btn-cerrar-ios-footer');

    // Conectar eventos de cierre del modal de instalación iOS
    if (btnCerrarModalIOS) {
        btnCerrarModalIOS.addEventListener('click', cerrarModalInstalarIOS);
    }
    if (btnCerrarIOSFooter) {
        btnCerrarIOSFooter.addEventListener('click', cerrarModalInstalarIOS);
    }

    if (!btnInstalar) return;

    // Si ya está ejecutándose como aplicación instalada (standalone), ocultar botón
    if (estaEnModoStandalone()) {
        btnInstalar.style.display = 'none';
        return;
    }

    // Si es dispositivo iOS y no está instalada, mostrar el botón
    if (esDispositivoIOS()) {
        btnInstalar.style.display = 'inline-flex';
    } else if (eventoInstalacionPWA) {
        // En Android / Chromium si el evento beforeinstallprompt llegó antes de completar initApp
        btnInstalar.style.display = 'inline-flex';
    }

    // Click en el botón INSTALAR APP
    btnInstalar.addEventListener('click', async () => {
        // En iOS Safari: abrir el modal explicativo técnico con los pasos de instalación
        if (esDispositivoIOS()) {
            abrirModalInstalarIOS();
            return;
        }

        // En Android / Chromium: ejecutar el prompt nativo
        if (!eventoInstalacionPWA) return;

        eventoInstalacionPWA.prompt();

        try {
            const { outcome } = await eventoInstalacionPWA.userChoice;
            console.log(`[PWA] Respuesta del usuario a la instalación: ${outcome}`);

            if (outcome === 'accepted') {
                btnInstalar.style.display = 'none';
                eventoInstalacionPWA = null;
            }
        } catch (err) {
            console.warn('[PWA] Error al procesar prompt de instalación:', err);
        }
    });

    // Evento appinstalled cuando se finaliza la instalación en navegadores compatibles
    window.addEventListener('appinstalled', () => {
        eventoInstalacionPWA = null;
        btnInstalar.style.display = 'none';
        console.log('[PWA] Aplicación instalada exitosamente.');
        if (typeof mostrarToast === 'function') {
            mostrarToast('APLICACIÓN INSTALADA');
        }
    });
}

// 4. Registro del Service Worker con rutas relativas y actualización automática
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

