import { LS_KEYS } from './storage.js';

/**
 * Alterna entre modo Powerlifting y Gimnasio Estándar.
 * Guarda la preferencia en localStorage y aplica los cambios visuales.
 */
export function toggleAppMode() {
    const current = localStorage.getItem(LS_KEYS.APP_MODE) || 'powerlifting';
    const newMode = current === 'powerlifting' ? 'standard' : 'powerlifting';
    localStorage.setItem(LS_KEYS.APP_MODE, newMode);
    applyAppMode();
    actualizarModoUI();
    console.log('[MODE] Cambiado a', newMode);
}

/**
 * Aplica el modo de aplicación actual (clases CSS y ajustes de UI).
 * @param {string} mode - 'powerlifting' o 'standard'
 */
export function applyAppMode(mode = null) {
    const currentMode = mode || localStorage.getItem(LS_KEYS.APP_MODE) || 'powerlifting';
    window.APP_MODE = currentMode;

    // Aplicar clases al body para control por CSS
    document.body.classList.toggle('mode-standard', currentMode === 'standard');
    document.body.classList.toggle('mode-powerlifting', currentMode === 'powerlifting');

    // Ajustar columnas y métricas según el modo
    const isPowerlifting = currentMode === 'powerlifting';

    // Ocultar/mostrar columnas RPE
    const rpeInputs = document.querySelectorAll('.input-rpe');
    rpeInputs.forEach(inp => {
        const celda = inp.closest('.celda');
        if (celda) celda.style.display = isPowerlifting ? '' : 'none';
    });

    const rpeHeaders = document.querySelectorAll('.series-cabecera > div:nth-child(4)');
    rpeHeaders.forEach(h => h.style.display = isPowerlifting ? '' : 'none');

    // Ocultar/mostrar métrica e1RM
    const e1rmMetrics = document.querySelectorAll('.metrica-1rme');
    e1rmMetrics.forEach(m => m.style.display = isPowerlifting ? '' : 'none');

    // Ajustar distribución de grid para series
    const seriesRows = document.querySelectorAll('.serie-fila');
    seriesRows.forEach(row => {
        if (isPowerlifting) {
            row.style.gridTemplateColumns = 'minmax(0,1fr) 72px 56px 56px 44px';
        } else {
            row.style.gridTemplateColumns = 'minmax(0,1fr) 70px 56px 44px';
        }
    });

    // Ajustar cabecera de series
    const seriesHeaders = document.querySelectorAll('.series-cabecera');
    seriesHeaders.forEach(header => {
        if (isPowerlifting) {
            header.style.gridTemplateColumns = 'minmax(0,1fr) 72px 56px 56px 44px';
        } else {
            header.style.gridTemplateColumns = 'minmax(0,1fr) 70px 56px 44px';
        }
    });

    // Modal Config Series: ocultar/mostrar campos específicos de Powerlifting (RPE y % caída back-off)
    const rpeTopsetGroup = document.querySelector('#input-rpe-objetivo')?.closest('.config-grupo');
    const rpePlanasGroup = document.querySelector('#input-planas-rpe')?.closest('.config-grupo');
    const caidaBackoffGroup = document.querySelector('#select-backoff-caida')?.closest('.config-grupo');

    [rpeTopsetGroup, rpePlanasGroup, caidaBackoffGroup].forEach(g => {
        if (g) g.style.display = isPowerlifting ? '' : 'none';
    });
}

/**
 * Actualiza el texto del botón de toggle según el modo actual.
 */
export function actualizarModoUI() {
    const mode = localStorage.getItem(LS_KEYS.APP_MODE) || 'powerlifting';
    const btn = document.getElementById('btn-toggle-modo');
    if (btn) {
        const span = btn.querySelector('#texto-modo');
        if (span) {
            span.textContent = mode === 'powerlifting' ? 'Modo Powerlifting' : 'Modo Gimnasio';
        }
    }
}

/**
 * Inicializa el selector de modo de aplicación (Powerlifting / Gimnasio Estándar).
 * Aplica la preferencia guardada en localStorage al cargar la app.
 */
export function inicializarModoApp() {
    const btnToggle = document.getElementById('btn-toggle-modo');
    if (btnToggle) {
        btnToggle.addEventListener('click', toggleAppMode);
    }
    // Aplicar modo guardado al inicio
    applyAppMode();
    actualizarModoUI();
}
