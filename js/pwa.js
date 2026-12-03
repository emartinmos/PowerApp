import { mostrarToast } from './ui/toast.js';

let eventoInstalacionPWA = null;
let _capturaInstalacionRegistrada = false;

/**
 * Detecta si el dispositivo del usuario es un entorno iOS (iPhone, iPad, iPod)
 * contemplando también iPads con iPadOS 13+ que envían plataforma MacIntel con pantalla táctil.
 * @returns {boolean}
 */
export function esDispositivoIOS() {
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
export function estaEnModoStandalone() {
    const standaloneMQ = window.matchMedia && window.matchMedia('(display-mode: standalone)').matches;
    const standaloneNav = window.navigator.standalone === true;
    return Boolean(standaloneMQ || standaloneNav);
}

/**
 * Abre el modal con las instrucciones de instalación paso a paso en Safari para iOS.
 */
export function abrirModalInstalarIOS() {
    const modal = document.getElementById('modal-instalar-ios');
    if (modal) {
        modal.classList.add('activo');
    }
}

/**
 * Cierra el modal de instrucciones de instalación para iOS.
 */
export function cerrarModalInstalarIOS() {
    const modal = document.getElementById('modal-instalar-ios');
    if (modal) {
        modal.classList.remove('activo');
    }
}

/**
 * Captura el evento beforeinstallprompt de Chrome/Android de inmediato (sin race condition).
 */
export function registrarCapturaInstalacionPWA() {
    if (_capturaInstalacionRegistrada) return;
    _capturaInstalacionRegistrada = true;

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
}

/**
 * Conecta los listeners del botón de instalación, modal de iOS y evento appinstalled.
 */
export function inicializarInstalacionPWA() {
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
