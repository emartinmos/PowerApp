import { actualizarTabla1RM } from '../marcas.js';
import { renderizarMeetDay } from '../competicion.js';
import { renderizarGraficaEvolucion } from '../evolucion.js';
import { renderizarRutinasEntrenar } from '../entrenamiento.js';
import { renderizarRutinasConstructor } from '../constructor.js';
import { renderizarHistorial } from '../historial.js';

// IDs de las vistas principales accesibles desde el bottom nav
export const VISTAS_NAV = ['vista-entrenar', 'vista-constructor', 'vista-competicion', 'vista-historial'];

// Todas las vistas (incluidas las que no están en el nav)
export const TODAS_LAS_VISTAS = [
    'vista-entrenar',
    'vista-entrenamiento',
    'vista-constructor',
    'vista-editor-rutina',
    'vista-competicion',
    'vista-historial'
];

/**
 * Navega a una vista específica ocultando todas las demás.
 * @param {string} vistaId - ID de la sección a mostrar
 * @param {Object} opciones - { actualizarNav: bool, scrollTop: bool }
 */
export function navegarA(vistaId, opciones = {}) {
    const { actualizarNav = true, scrollTop = true } = opciones;

    // Ocultar todas las vistas
    TODAS_LAS_VISTAS.forEach(id => {
        const seccion = document.getElementById(id);
        if (seccion) {
            seccion.classList.remove('activa');
        }
    });

    // Mostrar la vista seleccionada
    const vistaDestino = document.getElementById(vistaId);
    if (vistaDestino) {
        vistaDestino.classList.add('activa');
    }

    // Actualizar el bottom nav si la vista es una de las principales
    if (actualizarNav && VISTAS_NAV.includes(vistaId)) {
        actualizarNavActivo(vistaId);
    }

    // Scroll al top de la vista
    if (scrollTop) {
        window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // Mostrar/ocultar el bottom nav según la vista
    const navBottom = document.getElementById('nav-bottom');
    if (navBottom) {
        if (vistaId === 'vista-entrenamiento' || vistaId === 'vista-editor-rutina') {
            navBottom.style.display = 'none';
        } else {
            navBottom.style.display = 'flex';
        }
    }
}

/**
 * Actualiza la clase 'activo' en los botones del bottom nav.
 * @param {string} vistaId - ID de la vista activa
 */
export function actualizarNavActivo(vistaId) {
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        if (item.dataset.vista === vistaId) {
            item.classList.add('activo');
        } else {
            item.classList.remove('activo');
        }
    });
}

/**
 * Inicializa los event listeners del bottom nav.
 */
let _navegacionInicializada = false;
export function inicializarNavegacion() {
    if (_navegacionInicializada) return;
    _navegacionInicializada = true;

    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', () => {
            const vistaId = item.dataset.vista;
            if (vistaId) {
                navegarA(vistaId);

                // Actualizar contenido al entrar en cada vista
                if (vistaId === 'vista-entrenar') {
                    renderizarRutinasEntrenar();
                } else if (vistaId === 'vista-constructor') {
                    renderizarRutinasConstructor();
                } else if (vistaId === 'vista-competicion') {
                    if (typeof renderizarMeetDay === 'function') {
                        renderizarMeetDay();
                    }
                } else if (vistaId === 'vista-historial') {
                    renderizarHistorial();
                    actualizarTabla1RM();
                    if (typeof renderizarGraficaEvolucion === 'function') {
                        renderizarGraficaEvolucion();
                    }
                }
            }
        });
    });

    // Botón "Crear Rutina" desde el empty state de Entrenar
    const btnIrConstructor = document.getElementById('btn-ir-constructor');
    if (btnIrConstructor) {
        btnIrConstructor.addEventListener('click', () => {
            navegarA('vista-constructor');
        });
    }
}

/**
 * Inicializa la lógica de tabs en la vista de historial.
 */
let _tabsInicializadas = false;
export function inicializarTabs() {
    if (_tabsInicializadas) return;
    _tabsInicializadas = true;

    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(tab => {
        tab.addEventListener('click', () => {
            const targetId = tab.dataset.tab;

            // Desactivar todos los tabs
            tabs.forEach(t => t.classList.remove('activo'));

            // Desactivar todos los contenidos de tab
            document.querySelectorAll('.tab-contenido').forEach(tc => {
                tc.classList.remove('activo');
            });

            // Activar el tab clicado y su contenido
            tab.classList.add('activo');
            const contenido = document.getElementById(targetId);
            if (contenido) {
                contenido.classList.add('activo');
            }

            // Si entra a tab-1rm, refrescar la gráfica de evolución si el panel está expandido
            if (targetId === 'tab-1rm' && typeof renderizarGraficaEvolucion === 'function') {
                renderizarGraficaEvolucion();
            }
        });
    });
}
