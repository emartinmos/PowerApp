/* ========================================
   PowerLifting Tracker - App.js
   PARTE 1: Estado, localStorage, Catálogo,
   Navegación SPA, Steppers, Tabs, Toast, 1RM
   ======================================== */

'use strict';

import {
    generarId,
    escaparHTML,
    normalizarTexto,
    formatearFecha,
    fechaHoy,
    formatearMinutosSegundos,
} from './utils.js';
import {
    calcularE1RM,
    calcularPorcentaje1RM,
    calcularPuntosIPFGL,
    calcularPuntosDOTS,
    DISCOS_COMPETICION,
    calcularCargaDiscos,
} from './formulas.js';
import { APP, CHIPS_TECNICOS_DISPONIBLES } from './state.js';
import {
    LS_KEYS,
    leerLocalStorage,
    guardarLocalStorage,
    obtenerRutinas,
    guardarRutinas,
    obtenerHistorial,
    guardarHistorial,
    obtenerEjerciciosCustom,
    guardarEjerciciosCustom,
    normalizarMarcas1RM,
    obtenerMarcas1RM,
    obtenerRMNumero,
    guardarMarcas1RM,
    STORAGE_ATLETA_PESO,
    STORAGE_ATLETA_SEXO,
    obtenerPesoAtleta,
    guardarPesoAtleta,
    obtenerSexoAtleta,
    guardarSexoAtleta,
} from './storage.js';
import {
    EJERCICIOS_FALLBACK,
    CATEGORIAS_FALLBACK,
    cargarCatalogoEjercicios,
    buscarEjercicioPorId,
    obtenerIconoCategoria,
    obtenerNombreCategoria,
} from './catalogo.js';
import {
    APP_VERSION,
    STORAGE_VERSION_LEIDA,
    NOTAS_DE_PARCHE,
    renderizarNotasParche,
    verificarNuevasVersionesChangelog,
    abrirModalChangelog,
    cerrarModalChangelog,
    inicializarChangelog,
} from './changelog.js';
import {
    validarBackup,
    exportarDatos,
    inicializarBackup,
} from './backup.js';
import { mostrarToast } from './ui/toast.js';
import { mostrarConfirmacion, inicializarModalConfirmar } from './ui/confirmar.js';
import {
    VISTAS_NAV,
    TODAS_LAS_VISTAS,
    navegarA,
    actualizarNavActivo,
    inicializarNavegacion,
    inicializarTabs,
} from './ui/navegacion.js';
import { inicializarSteppers } from './ui/steppers.js';
import { inicializarCierreModalesBackdrop } from './ui/modales.js';
import {
    calcularYActualizar1RM,
    recalcularTodosLos1RM,
    renderizar1RM,
    obtenerTipo1RM,
    actualizarTabla1RM,
    actualizarCoeficientesCompeticion,
    inicializar1RM,
} from './marcas.js';
import {
    actualizarVistaCalculadoraDiscos,
    abrirModalCalculadoraDiscos,
    cerrarModalCalculadoraDiscos,
    inicializarCalculadoraDiscos,
} from './calc-discos.js';
import { renderizarMeetDay, inicializarCompeticion } from './competicion.js';
import { renderizarGraficaEvolucion, inicializarModuloEvolucion } from './evolucion.js';
import {
    toggleAppMode,
    applyAppMode,
    actualizarModoUI,
    inicializarModoApp,
} from './modo-app.js';

// ============================================================
// 11. FUNCIONES PLACEHOLDER PARA PARTES 2 Y 3
//     (Se definirán completas en las siguientes partes)
// ============================================================

// Estas funciones se invocan desde la navegación y el DOMContentLoaded.
// Se definen aquí vacías para evitar errores de referencia y se
// sobreescribirán en las Partes 2 y 3 del JS.

export function renderizarRutinasEntrenar() {
    // PARTE 2: Renderiza las tarjetas de rutinas en la vista Entrenar
    const contenedor = document.getElementById('lista-rutinas-entrenar');
    const emptyState = document.getElementById('empty-entrenar');
    const rutinas = obtenerRutinas();

    if (!contenedor || !emptyState) return;

    if (rutinas.length === 0) {
        contenedor.innerHTML = '';
        emptyState.classList.remove('oculto');
        emptyState.style.display = '';
        return;
    }

    emptyState.classList.add('oculto');
    emptyState.style.display = 'none';

    contenedor.innerHTML = rutinas.map(rutina => {
        const numEjercicios = rutina.ejercicios ? rutina.ejercicios.length : 0;
        const badges = (rutina.ejercicios || []).map(ej => {
            const ejercicio = buscarEjercicioPorId(ej.ejercicioId);
            const nombre = ejercicio ? ejercicio.nombre : ej.ejercicioId;
            // Nombre corto: solo la primera parte significativa
            const nombreCorto = nombre.length > 20 ? nombre.substring(0, 20) + '…' : nombre;
            return `<span class="tarjeta-badge">${escaparHTML(nombreCorto)}</span>`;
        }).join('');

        return `
            <div class="tarjeta" data-rutina-id="${rutina.id}">
                <div class="tarjeta-header">
                    <h3 class="tarjeta-titulo">${escaparHTML(rutina.nombre)}</h3>
                </div>
                <p class="tarjeta-subtitulo">${numEjercicios} ejercicio${numEjercicios !== 1 ? 's' : ''}</p>
                <div class="tarjeta-ejercicios">${badges}</div>
                <div class="tarjeta-acciones">
                    <button class="btn btn-primary btn-empezar" data-rutina-id="${rutina.id}">
                        INICIAR PROTOCOLO
                    </button>
                </div>
            </div>
        `;
    }).join('');

    // Event listeners para los botones "Empezar"
    contenedor.querySelectorAll('.btn-empezar').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const rutinaId = btn.dataset.rutinaId;
            iniciarEntrenamiento(rutinaId); // Se define en PARTE 3
        });
    });
}

/**
 * Genera el nombre para una plantilla clonada con progresión inteligente de semanas o numeración de copias.
 * @param {string} nombreOriginal
 * @returns {string}
 */
function generarNombreDuplicado(nombreOriginal) {
    if (!nombreOriginal) return 'Plantilla (Copia)';

    // Patrón 1: Detectar "Semana X" / "Week X" / "Microciclo X" / "Bloque X" / "S X" / "W X"
    const regexSemana = /^(.*?\b(?:Semana|Week|Microciclo|Bloque|S|W)\s*)(\d+)(\b.*)$/i;
    const matchSemana = nombreOriginal.match(regexSemana);
    if (matchSemana) {
        const prefijo = matchSemana[1];
        const num = parseInt(matchSemana[2], 10) + 1;
        const sufijo = matchSemana[3];
        return `${prefijo}${num}${sufijo}`;
    }

    // Patrón 2: Detectar sufijo "(Copia X)"
    const regexCopiaNum = /^(.*?)\s*\(Copia\s*(\d+)\)$/i;
    const matchCopiaNum = nombreOriginal.match(regexCopiaNum);
    if (matchCopiaNum) {
        const base = matchCopiaNum[1];
        const num = parseInt(matchCopiaNum[2], 10) + 1;
        return `${base} (Copia ${num})`;
    }

    // Patrón 3: Detectar sufijo "(Copia)"
    const regexCopiaSimple = /^(.*?)\s*\(Copia\)$/i;
    const matchCopiaSimple = nombreOriginal.match(regexCopiaSimple);
    if (matchCopiaSimple) {
        return `${matchCopiaSimple[1]} (Copia 2)`;
    }

    // Por defecto: añadir " (Copia)"
    return `${nombreOriginal} (Copia)`;
}

/**
 * Clona profundamente una rutina y la persiste en localStorage.
 * @param {string} rutinaId
 */
function duplicarRutina(rutinaId) {
    const rutinas = obtenerRutinas();
    const rutinaOriginal = rutinas.find(r => r.id === rutinaId);

    if (!rutinaOriginal) {
        mostrarToast('Error al localizar la plantilla');
        return;
    }

    const nuevoNombre = generarNombreDuplicado(rutinaOriginal.nombre);
    const ejerciciosClonados = JSON.parse(JSON.stringify(rutinaOriginal.ejercicios || []));

    const nuevaRutina = {
        id: generarId(),
        nombre: nuevoNombre,
        ejercicios: ejerciciosClonados,
        fechaCreacion: new Date().toISOString()
    };

    rutinas.push(nuevaRutina);
    guardarRutinas(rutinas);

    renderizarRutinasConstructor();
    renderizarRutinasEntrenar();

    mostrarToast(`PLANTILLA CLONADA: ${nuevoNombre}`);
}

export function renderizarRutinasConstructor() {
    // PARTE 2: Renderiza las tarjetas de rutinas en el Constructor
    const contenedor = document.getElementById('lista-rutinas-constructor');
    const emptyState = document.getElementById('empty-constructor');
    const rutinas = obtenerRutinas();

    if (!contenedor || !emptyState) return;

    if (rutinas.length === 0) {
        contenedor.innerHTML = '';
        emptyState.classList.remove('oculto');
        emptyState.style.display = '';
        return;
    }

    emptyState.classList.add('oculto');
    emptyState.style.display = 'none';

    contenedor.innerHTML = rutinas.map(rutina => {
        const numEjercicios = rutina.ejercicios ? rutina.ejercicios.length : 0;
        const detalles = (rutina.ejercicios || []).map(ej => {
            const ejercicio = buscarEjercicioPorId(ej.ejercicioId);
            const nombre = ejercicio ? ejercicio.nombre : ej.ejercicioId;
            const nombreCorto = nombre.length > 25 ? nombre.substring(0, 25) + '…' : nombre;
            return `<span class="tarjeta-badge">${escaparHTML(nombreCorto)}</span>`;
        }).join('');

        return `
            <div class="tarjeta" data-rutina-id="${rutina.id}">
                <div class="tarjeta-header">
                    <h3 class="tarjeta-titulo">${escaparHTML(rutina.nombre)}</h3>
                </div>
                <p class="tarjeta-subtitulo">${numEjercicios} ejercicio${numEjercicios !== 1 ? 's' : ''}</p>
                <div class="tarjeta-ejercicios">${detalles}</div>
                <div class="tarjeta-acciones">
                    <button class="btn btn-secondary btn-editar-rutina" data-rutina-id="${rutina.id}">
                        EDITAR
                    </button>
                    <button class="btn btn-secondary btn-duplicar-rutina" data-rutina-id="${rutina.id}" title="Duplicar plantilla">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" style="vertical-align: -2px; margin-right: 4px;">
                            <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                            <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
                        </svg>
                        CLONAR
                    </button>
                    <button class="btn btn-danger btn-eliminar-rutina" data-rutina-id="${rutina.id}">
                        ELIMINAR
                    </button>
                </div>
            </div>
        `;
    }).join('');

    // Event listeners para editar
    contenedor.querySelectorAll('.btn-editar-rutina').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const rutinaId = btn.dataset.rutinaId;
            abrirEditorRutina(rutinaId); // Se define en PARTE 2
        });
    });

    // Event listeners para duplicar
    contenedor.querySelectorAll('.btn-duplicar-rutina').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const rutinaId = btn.dataset.rutinaId;
            duplicarRutina(rutinaId);
        });
    });

    // Event listeners para eliminar
    contenedor.querySelectorAll('.btn-eliminar-rutina').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const rutinaId = btn.dataset.rutinaId;
            mostrarConfirmacion('¿Eliminar esta rutina?', () => {
                let rutinas = obtenerRutinas();
                rutinas = rutinas.filter(r => r.id !== rutinaId);
                guardarRutinas(rutinas);
                renderizarRutinasConstructor();
                renderizarRutinasEntrenar();
                mostrarToast('Rutina eliminada');
            });
        });
    });
}

export function renderizarHistorial() {
    // PARTE 3: Renderiza el historial de sesiones completadas
    const contenedor = document.getElementById('lista-historial');
    const emptyState = document.getElementById('empty-historial');
    const historial = obtenerHistorial();

    if (!contenedor || !emptyState) return;

    if (historial.length === 0) {
        contenedor.innerHTML = '';
        emptyState.classList.remove('oculto');
        emptyState.style.display = '';
        return;
    }

    emptyState.classList.add('oculto');
    emptyState.style.display = 'none';

    // Ordenar por fecha descendente (más reciente primero)
    const historialOrdenado = [...historial].sort((a, b) => {
        return new Date(b.fecha) - new Date(a.fecha);
    });

    contenedor.innerHTML = historialOrdenado.map(sesion => {
        const fecha = formatearFecha(sesion.fecha);
        const numEjercicios = sesion.ejercicios ? sesion.ejercicios.length : 0;
        let totalSeries = 0;
        if (sesion.ejercicios) {
            sesion.ejercicios.forEach(ej => {
                if (ej.series) totalSeries += ej.series.length;
            });
        }

        return `
            <div class="historial-card" data-sesion-id="${sesion.id}">
                <div class="historial-fecha">
                    <span class="historial-fecha-dia">${fecha.dia}</span>
                    <span class="historial-fecha-mes">${fecha.mes}</span>
                </div>
                <div class="historial-info">
                    <p class="historial-nombre">${escaparHTML(sesion.rutinaNombre || 'Entrenamiento')}</p>
                    <p class="historial-resumen">${numEjercicios} ejercicio${numEjercicios !== 1 ? 's' : ''} · ${totalSeries} series · ${sesion.volumenTotalKg || 0} kg</p>
                </div>
                <span class="historial-flecha">›</span>
            </div>
        `;
    }).join('');

    // Event listeners para ver detalle (preview de la sesión)
    contenedor.querySelectorAll('.historial-card').forEach(card => {
        card.addEventListener('click', () => {
            const sesionId = card.dataset.sesionId;
            abrirDetalleSesion(sesionId);
        });
    });
}

// Placeholder para funciones que se definirán en PARTE 2 y PARTE 3
function iniciarEntrenamiento(rutinaId) {
    console.log('iniciarEntrenamiento() se definirá en PARTE 3. rutinaId:', rutinaId);
}

function abrirEditorRutina(rutinaId) {
    console.log('abrirEditorRutina() se definirá en PARTE 2. rutinaId:', rutinaId);
}

function abrirDetalleSesion(sesionId) {
    console.log('abrirDetalleSesion() se definirá en PARTE 3. sesionId:', sesionId);
}


// ============================================================
// 12. INICIALIZACIÓN DE LA APP
// Nota: La inicialización unificada de todas las partes se ejecuta
// al final del archivo mediante initApp().
// ============================================================


// ============================================================
// PARTE 2: BUSCADOR DE EJERCICIOS, CONSTRUCTOR DE RUTINAS
//          Y GESTIÓN DE PLANTILLAS
// ============================================================

// Variables de estado local para el buscador y configuración de series
let categoriaFiltroModal = 'todos';
let busquedaFiltroModal = '';
let ejercicioSeleccionadoParaConfig = null;
let indexEjercicioEnEdicion = null; // null si es nuevo, número si se edita serie en borrador

// ------------------------------------------------------------
// A. SELECTOR Y BUSCADOR DE EJERCICIOS (MODAL)
// ------------------------------------------------------------

/**
 * Renderiza los botones (chips) de categorías en el modal de ejercicios.
 */
function renderizarFiltrosCategorias() {
    const contenedor = document.getElementById('filtros-categoria');
    if (!contenedor) return;

    // Chip 'Todos' inicial
    let html = `<button class="filtro-chip ${categoriaFiltroModal === 'todos' ? 'activo' : ''}" data-filtro="todos">Todos</button>`;

    // Chips dinámicos desde APP.catalogoCategorias
    APP.catalogoCategorias.forEach(cat => {
        const estaActivo = categoriaFiltroModal === cat.id ? 'activo' : '';
        html += `<button class="filtro-chip ${estaActivo}" data-filtro="${cat.id}">${cat.icono} ${cat.nombre}</button>`;
    });

    contenedor.innerHTML = html;

    // Event listeners para los chips
    contenedor.querySelectorAll('.filtro-chip').forEach(chip => {
        chip.addEventListener('click', () => {
            categoriaFiltroModal = chip.dataset.filtro;
            contenedor.querySelectorAll('.filtro-chip').forEach(c => c.classList.remove('activo'));
            chip.classList.add('activo');
            renderizarCatalogoModal();
        });
    });
}

/**
 * Renderiza la lista filtrada de ejercicios dentro del modal de selección.
 */
function renderizarCatalogoModal() {
    const contenedor = document.getElementById('lista-catalogo-ejercicios');
    if (!contenedor) return;

    const query = normalizarTexto(busquedaFiltroModal);

    // Filtrar catálogo según categoría y búsqueda
    const ejerciciosFiltrados = APP.catalogoEjercicios.filter(ej => {
        const coincideCat = (categoriaFiltroModal === 'todos') || (ej.categoria === categoriaFiltroModal);
        if (!coincideCat) return false;

        if (!query) return true;

        const nombreNorm = normalizarTexto(ej.nombre);
        const equipNorm = normalizarTexto(ej.equipamiento);
        const musculosNorm = normalizarTexto((ej.musculosPrincipales || []).join(' '));

        return nombreNorm.includes(query) || equipNorm.includes(query) || musculosNorm.includes(query);
    });

    if (ejerciciosFiltrados.length === 0) {
        contenedor.innerHTML = `
            <div class="empty-state-mini">
                <p>No se encontraron ejercicios que coincidan con la búsqueda.</p>
            </div>
        `;
        return;
    }

    // Generar items del catálogo
    contenedor.innerHTML = ejerciciosFiltrados.map(ej => {
        const icono = obtenerIconoCategoria(ej.categoria);
        const nombreCat = obtenerNombreCategoria(ej.categoria);
        const etiquetaBasico = ej.esBasico ? ' • IPF COMP' : '';
        const etiquetaCustom = ej.esPersonalizado ? ' • PERSONALIZADO' : '';

        return `
            <div class="catalogo-item" data-id="${ej.id}">
                <div class="catalogo-item-icono">${icono}</div>
                <div class="catalogo-item-info">
                    <div class="catalogo-item-nombre">${escaparHTML(ej.nombre)}</div>
                    <div class="catalogo-item-cat">${nombreCat}${etiquetaBasico}${etiquetaCustom}</div>
                </div>
                <div class="catalogo-item-add">+</div>
            </div>
        `;
    }).join('');

    // Listener al pulsar un ejercicio del catálogo
    contenedor.querySelectorAll('.catalogo-item').forEach(item => {
        item.addEventListener('click', () => {
            const ejId = item.dataset.id;
            cerrarModalSelectorEjercicios();
            abrirModalConfigSeries(ejId);
        });
    });
}

/**
 * Abre el modal de búsqueda y selección de ejercicios.
 */
function abrirModalSelectorEjercicios() {
    const modal = document.getElementById('modal-ejercicios');
    const inputBuscar = document.getElementById('input-buscar-ejercicio');

    categoriaFiltroModal = 'todos';
    busquedaFiltroModal = '';

    if (inputBuscar) {
        inputBuscar.value = '';
    }

    renderizarFiltrosCategorias();
    renderizarCatalogoModal();

    if (modal) {
        modal.classList.add('activo');
        if (inputBuscar) {
            setTimeout(() => inputBuscar.focus(), 150);
        }
    }
}

/**
 * Cierra el modal de selección de ejercicios.
 */
function cerrarModalSelectorEjercicios() {
    const modal = document.getElementById('modal-ejercicios');
    if (modal) {
        modal.classList.remove('activo');
    }
}

// ------------------------------------------------------------
// B. CREACIÓN DE EJERCICIOS PERSONALIZADOS
// ------------------------------------------------------------

/**
 * Abre el modal para añadir un nuevo ejercicio personalizado.
 */
function abrirModalCustomEjercicio() {
    const modal = document.getElementById('modal-ejercicio-custom');
    const inputNombre = document.getElementById('input-custom-nombre');
    const selectCat = document.getElementById('select-custom-categoria');
    const inputNotas = document.getElementById('input-custom-notas');

    if (inputNombre) inputNombre.value = '';
    if (inputNotas) inputNotas.value = '';
    if (selectCat) selectCat.value = 'squat';

    if (modal) {
        modal.classList.add('activo');
        if (inputNombre) setTimeout(() => inputNombre.focus(), 150);
    }
}

/**
 * Cierra el modal de ejercicio personalizado.
 */
function cerrarModalCustomEjercicio() {
    const modal = document.getElementById('modal-ejercicio-custom');
    if (modal) {
        modal.classList.remove('activo');
    }
}

/**
 * Valida y guarda un nuevo ejercicio en localStorage y en la lista en memoria.
 */
function guardarNuevoEjercicioCustom() {
    const inputNombre = document.getElementById('input-custom-nombre');
    const selectCat = document.getElementById('select-custom-categoria');
    const inputNotas = document.getElementById('input-custom-notas');

    const nombre = inputNombre ? inputNombre.value.trim() : '';
    const categoria = selectCat ? selectCat.value : 'squat';
    const notas = inputNotas ? inputNotas.value.trim() : '';

    if (!nombre) {
        mostrarToast('NOMBRE DE EJERCICIO REQUERIDO');
        if (inputNombre) inputNombre.focus();
        return;
    }

    const nuevoEjercicio = {
        id: `custom_${generarId()}`,
        nombre: nombre,
        categoria: categoria,
        musculosPrincipales: [],
        musculosSecundarios: [],
        equipamiento: 'personalizado',
        esBasico: false,
        notas: notas,
        esPersonalizado: true
    };

    // Guardar en localStorage
    const ejerciciosCustom = obtenerEjerciciosCustom();
    ejerciciosCustom.push(nuevoEjercicio);
    guardarEjerciciosCustom(ejerciciosCustom);

    // Agregar al catálogo en memoria
    APP.catalogoEjercicios.push(nuevoEjercicio);

    mostrarToast('EJERCICIO REGISTRADO EN CATÁLOGO');
    cerrarModalCustomEjercicio();

    // Actualizar catálogo modal y pasar directo a configurar series para la rutina
    renderizarCatalogoModal();
    abrirModalConfigSeries(nuevoEjercicio.id);
}

// ------------------------------------------------------------
// C. CONFIGURADOR DE SERIES DINÁMICAS (WARM-UP / TOP SET / BACK-OFF / PLANAS)
// ------------------------------------------------------------

/**
 * Alterna el modo del modal de configuración entre "topset" y "planas".
 * @param {'topset'|'planas'} formato
 */
function cambiarFormatoSeriesModal(formato) {
    const btnTopset = document.querySelector('#selector-formato-series .btn-formato[data-formato="topset"]');
    const btnPlanas = document.querySelector('#selector-formato-series .btn-formato[data-formato="planas"]');
    const panelTopset = document.getElementById('panel-formato-topset');
    const panelPlanas = document.getElementById('panel-formato-planas');

    if (formato === 'planas') {
        if (btnTopset) btnTopset.classList.remove('activo');
        if (btnPlanas) btnPlanas.classList.add('activo');
        if (panelTopset) panelTopset.classList.add('oculto');
        if (panelPlanas) panelPlanas.classList.remove('oculto');
    } else {
        if (btnPlanas) btnPlanas.classList.remove('activo');
        if (btnTopset) btnTopset.classList.add('activo');
        if (panelPlanas) panelPlanas.classList.add('oculto');
        if (panelTopset) panelTopset.classList.remove('oculto');
    }
}

/**
 * Abre el modal para definir series, reps y RPE de un ejercicio.
 * @param {string} ejercicioId
 * @param {number|null} indexEditar - Índice en APP.editorRutina.ejercicios si se está editando
 */
function abrirModalConfigSeries(ejercicioId, indexEditar = null) {
    ejercicioSeleccionadoParaConfig = ejercicioId;
    indexEjercicioEnEdicion = indexEditar;

    const modal = document.getElementById('modal-config-series');
    const titulo = document.getElementById('titulo-config-series');
    const inputWarmup = document.getElementById('input-warmup-series');
    const inputTop = document.getElementById('input-top-series');
    const inputBackoff = document.getElementById('input-backoff-series');
    const inputRepsTop = document.getElementById('input-reps-objetivo');
    const inputRpeTop = document.getElementById('input-rpe-objetivo');
    const inputRepsBackoff = document.getElementById('input-reps-backoff');
    const selectCaidaBackoff = document.getElementById('select-backoff-caida');
    const inputPesoTopset = document.getElementById('input-peso-topset');
    const inputPesoBackoff = document.getElementById('input-peso-backoff');

    const inputPlanasWarmup = document.getElementById('input-planas-warmup');
    const inputPlanasSeries = document.getElementById('input-planas-series');
    const inputPlanasReps = document.getElementById('input-planas-reps');
    const inputPlanasRpe = document.getElementById('input-planas-rpe');
    const inputPesoPlanas = document.getElementById('input-peso-planas');

    const ej = buscarEjercicioPorId(ejercicioId);
    if (titulo) {
        titulo.textContent = ej ? ej.nombre : 'Configurar Series';
    }

    if (indexEditar !== null && APP.editorRutina.ejercicios[indexEditar]) {
        const item = APP.editorRutina.ejercicios[indexEditar];
        const configExistente = item.resumenConfig || {};
        const esPlanas = item.formato === 'planas' || configExistente.formato === 'planas' || (configExistente.planas !== undefined);

        if (esPlanas) {
            cambiarFormatoSeriesModal('planas');
            if (inputPlanasWarmup) inputPlanasWarmup.value = configExistente.warmup ?? 1;
            if (inputPlanasSeries) inputPlanasSeries.value = configExistente.planas ?? 3;
            if (inputPlanasReps) inputPlanasReps.value = configExistente.repsPlanas ?? 8;
            if (inputPlanasRpe) inputPlanasRpe.value = configExistente.rpePlanas ?? 8;
            if (inputPesoPlanas) inputPesoPlanas.value = configExistente.pesoFijoPlanas ?? '';

            if (inputWarmup) inputWarmup.value = 2;
            if (inputTop) inputTop.value = 1;
            if (inputBackoff) inputBackoff.value = 3;
            if (inputRepsTop) inputRepsTop.value = 3;
            if (inputRpeTop) inputRpeTop.value = 8;
            if (inputRepsBackoff) inputRepsBackoff.value = 5;
            if (selectCaidaBackoff) selectCaidaBackoff.value = '-10';
        } else {
            cambiarFormatoSeriesModal('topset');
            if (inputWarmup) inputWarmup.value = configExistente.warmup ?? 2;
            if (inputTop) inputTop.value = configExistente.topset ?? 1;
            if (inputBackoff) inputBackoff.value = configExistente.backoff ?? 3;
            if (inputRepsTop) inputRepsTop.value = configExistente.repsTop ?? 3;
            if (inputRpeTop) inputRpeTop.value = configExistente.rpeTop ?? 8;
            if (inputRepsBackoff) inputRepsBackoff.value = configExistente.repsBackoff ?? 5;
            if (selectCaidaBackoff) selectCaidaBackoff.value = String(configExistente.caidaBackoff !== undefined ? configExistente.caidaBackoff : -10);
            if (inputPesoTopset) inputPesoTopset.value = configExistente.pesoFijoTopset ?? '';
            if (inputPesoBackoff) inputPesoBackoff.value = configExistente.pesoFijoBackoff ?? '';

            if (inputPlanasWarmup) inputPlanasWarmup.value = 1;
            if (inputPlanasSeries) inputPlanasSeries.value = 3;
            if (inputPlanasReps) inputPlanasReps.value = 8;
            if (inputPlanasRpe) inputPlanasRpe.value = 8;
        }
    } else {
        // Por defecto arranca en Top Set + Back-off con valores estándar
        cambiarFormatoSeriesModal('topset');
        if (inputWarmup) inputWarmup.value = 2;
        if (inputTop) inputTop.value = 1;
        if (inputBackoff) inputBackoff.value = 3;
        if (inputRepsTop) inputRepsTop.value = 3;
        if (inputRpeTop) inputRpeTop.value = 8;
        if (inputRepsBackoff) inputRepsBackoff.value = 5;
        if (selectCaidaBackoff) selectCaidaBackoff.value = '-10';
        if (inputPesoTopset) inputPesoTopset.value = '';
        if (inputPesoBackoff) inputPesoBackoff.value = '';

        if (inputPlanasWarmup) inputPlanasWarmup.value = 1;
        if (inputPlanasSeries) inputPlanasSeries.value = 3;
        if (inputPlanasReps) inputPlanasReps.value = 8;
        if (inputPlanasRpe) inputPlanasRpe.value = 8;
        if (inputPesoPlanas) inputPesoPlanas.value = '';
    }

    if (modal) {
        modal.classList.add('activo');
        // Aplicar visibilidad de campos según modo actual al abrir el modal
        applyAppMode();
    }
}

/**
 * Cierra el modal de configuración de series.
 */
function cerrarModalConfigSeries() {
    const modal = document.getElementById('modal-config-series');
    if (modal) modal.classList.remove('activo');
    ejercicioSeleccionadoParaConfig = null;
    indexEjercicioEnEdicion = null;
}

/**
 * Construye la lista de series dinámicas y la incorpora a la rutina actual.
 */
function confirmarConfigSeries() {
    if (!ejercicioSeleccionadoParaConfig) return;

    const btnPlanas = document.querySelector('#selector-formato-series .btn-formato[data-formato="planas"]');
    const esFormatoPlanas = btnPlanas && btnPlanas.classList.contains('activo');

    const seriesConstruidas = [];
    let itemEjercicio = null;

    if (esFormatoPlanas) {
        const warmupCount = Math.max(0, parseInt(document.getElementById('input-planas-warmup')?.value) || 0);
        const seriesPlanasCount = Math.max(0, parseInt(document.getElementById('input-planas-series')?.value) || 0);
        const repsPlanas = Math.max(1, parseInt(document.getElementById('input-planas-reps')?.value) || 8);
        const rpePlanas = Math.min(10, Math.max(5, parseFloat(document.getElementById('input-planas-rpe')?.value) || 8));
        const pesoFijoPlanas = parseFloat(document.getElementById('input-peso-planas')?.value) || null;

        if (warmupCount + seriesPlanasCount === 0) {
            mostrarToast('CONFIGURA AL MENOS 1 SERIE');
            return;
        }

        // 1. Series de aproximación (Warm-up)
        for (let i = 1; i <= warmupCount; i++) {
            seriesConstruidas.push({
                tipo: 'warmup',
                etiqueta: 'Warm-up',
                repsObjetivo: repsPlanas,
                rpeObjetivo: 6,
                pesoSugerido: 0
            });
        }

        // 2. Series efectivas planas
        for (let i = 1; i <= seriesPlanasCount; i++) {
            seriesConstruidas.push({
                tipo: 'plana',
                etiqueta: 'Plana',
                repsObjetivo: repsPlanas,
                rpeObjetivo: rpePlanas,
                pesoSugerido: 0,
                pesoFijo: pesoFijoPlanas
            });
        }

        itemEjercicio = {
            ejercicioId: ejercicioSeleccionadoParaConfig,
            formato: 'planas',
            resumenConfig: {
                formato: 'planas',
                warmup: warmupCount,
                planas: seriesPlanasCount,
                repsPlanas: repsPlanas,
                rpePlanas: rpePlanas,
                pesoFijoPlanas: pesoFijoPlanas
            },
            series: seriesConstruidas
        };
    } else {
        const warmupCount = Math.max(0, parseInt(document.getElementById('input-warmup-series')?.value) || 0);
        const topCount = Math.max(0, parseInt(document.getElementById('input-top-series')?.value) || 0);
        const backoffCount = Math.max(0, parseInt(document.getElementById('input-backoff-series')?.value) || 0);

        const repsTop = Math.max(1, parseInt(document.getElementById('input-reps-objetivo')?.value) || 1);
        const rpeTop = Math.min(10, Math.max(5, parseFloat(document.getElementById('input-rpe-objetivo')?.value) || 8));
        const repsBackoff = Math.max(1, parseInt(document.getElementById('input-reps-backoff')?.value) || 1);

        const pesoFijoTopset = parseFloat(document.getElementById('input-peso-topset')?.value) || null;
        const pesoFijoBackoff = parseFloat(document.getElementById('input-peso-backoff')?.value) || null;

        if (warmupCount + topCount + backoffCount === 0) {
            mostrarToast('CONFIGURA AL MENOS 1 SERIE');
            return;
        }

        // 1. Series de aproximación (Warm-up)
        for (let i = 1; i <= warmupCount; i++) {
            seriesConstruidas.push({
                tipo: 'warmup',
                etiqueta: 'Warm-up',
                repsObjetivo: repsTop + 2,
                rpeObjetivo: 6,
                pesoSugerido: 0
            });
        }

        // 2. Series principales / pico (Top Set)
        for (let i = 1; i <= topCount; i++) {
            seriesConstruidas.push({
                tipo: 'topset',
                etiqueta: 'Top Set',
                repsObjetivo: repsTop,
                rpeObjetivo: rpeTop,
                pesoSugerido: 0,
                pesoFijo: pesoFijoTopset
            });
        }

        const caidaBackoff = parseFloat(document.getElementById('select-backoff-caida')?.value ?? '-10');

        // 3. Series efectivas de bajada (Back-off Sets)
        for (let i = 1; i <= backoffCount; i++) {
            seriesConstruidas.push({
                tipo: 'backoff',
                etiqueta: 'Back-off',
                repsObjetivo: repsBackoff,
                rpeObjetivo: Math.max(5, rpeTop - 1),
                pesoSugerido: 0,
                caidaPorcentaje: caidaBackoff,
                pesoFijo: pesoFijoBackoff
            });
        }

        itemEjercicio = {
            ejercicioId: ejercicioSeleccionadoParaConfig,
            formato: 'topset',
            resumenConfig: {
                formato: 'topset',
                warmup: warmupCount,
                topset: topCount,
                backoff: backoffCount,
                repsTop: repsTop,
                rpeTop: rpeTop,
                repsBackoff: repsBackoff,
                caidaBackoff: caidaBackoff,
                pesoFijoTopset: pesoFijoTopset,
                pesoFijoBackoff: pesoFijoBackoff
            },
            series: seriesConstruidas
        };
    }

    if (indexEjercicioEnEdicion !== null && indexEjercicioEnEdicion >= 0) {
        APP.editorRutina.ejercicios[indexEjercicioEnEdicion] = itemEjercicio;
        mostrarToast('Series actualizadas');
    } else {
        APP.editorRutina.ejercicios.push(itemEjercicio);
        mostrarToast('Ejercicio añadido a la rutina');
    }

    cerrarModalConfigSeries();
    renderizarEjerciciosEditor();
}

// ------------------------------------------------------------
// D. RENDERIZADO DEL BORRADOR DE EJERCICIOS EN EL EDITOR
// ------------------------------------------------------------

/**
 * Pinta la lista de ejercicios añadidos a la rutina en edición.
 */
function renderizarEjerciciosEditor() {
    const contenedor = document.getElementById('lista-ejercicios-rutina');
    const emptyState = document.getElementById('empty-editor');
    if (!contenedor || !emptyState) return;

    if (APP.editorRutina.ejercicios.length === 0) {
        contenedor.innerHTML = '';
        emptyState.style.display = 'block';
        return;
    }

    emptyState.style.display = 'none';

    contenedor.innerHTML = APP.editorRutina.ejercicios.map((item, index) => {
        const ejInfo = buscarEjercicioPorId(item.ejercicioId);
        const nombre = ejInfo ? ejInfo.nombre : 'Ejercicio';
        const cfg = item.resumenConfig || {};

        const partesResumen = [];
        if (item.formato === 'planas' || cfg.formato === 'planas' || cfg.planas !== undefined) {
            if (cfg.warmup > 0) partesResumen.push(`${cfg.warmup} Warm-up`);
            if (cfg.planas > 0) partesResumen.push(`${cfg.planas} Planas (${cfg.repsPlanas} reps @ RPE ${cfg.rpePlanas})`);
        } else {
            if (cfg.warmup > 0) partesResumen.push(`${cfg.warmup} Warm-up`);
            if (cfg.topset > 0) partesResumen.push(`${cfg.topset} Top Set (${cfg.repsTop} reps @ RPE ${cfg.rpeTop})`);
            if (cfg.backoff > 0) partesResumen.push(`${cfg.backoff} Back-off (${cfg.repsBackoff} reps)`);
        }

        return `
            <div class="ejercicio-rutina-card" data-index="${index}">
                <div class="ejercicio-rutina-info">
                    <div class="ejercicio-rutina-nombre">${index + 1}. ${escaparHTML(nombre)}</div>
                    <div class="ejercicio-rutina-detalles">
                        <span>${partesResumen.join(' · ')}</span>
                    </div>
                </div>
                <div class="ejercicio-rutina-acciones">
                    ${index > 0 ? `<button class="btn-mini btn-subir-ej" data-index="${index}" title="Subir">▲</button>` : ''}
                    ${index < APP.editorRutina.ejercicios.length - 1 ? `<button class="btn-mini btn-bajar-ej" data-index="${index}" title="Bajar">▼</button>` : ''}
                    <button class="btn-mini btn-config-ej" data-index="${index}" title="Configurar series">CFG</button>
                    <button class="btn-mini btn-eliminar-ej" data-index="${index}" title="Eliminar">DEL</button>
                </div>
            </div>
        `;
    }).join('');

    // Listeners para subir posición
    contenedor.querySelectorAll('.btn-subir-ej').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(btn.dataset.index, 10);
            if (idx > 0) {
                const temp = APP.editorRutina.ejercicios[idx];
                APP.editorRutina.ejercicios[idx] = APP.editorRutina.ejercicios[idx - 1];
                APP.editorRutina.ejercicios[idx - 1] = temp;
                renderizarEjerciciosEditor();
            }
        });
    });

    // Listeners para bajar posición
    contenedor.querySelectorAll('.btn-bajar-ej').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(btn.dataset.index, 10);
            if (idx < APP.editorRutina.ejercicios.length - 1) {
                const temp = APP.editorRutina.ejercicios[idx];
                APP.editorRutina.ejercicios[idx] = APP.editorRutina.ejercicios[idx + 1];
                APP.editorRutina.ejercicios[idx + 1] = temp;
                renderizarEjerciciosEditor();
            }
        });
    });

    // Listeners para reconfigurar series
    contenedor.querySelectorAll('.btn-config-ej').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(btn.dataset.index, 10);
            const item = APP.editorRutina.ejercicios[idx];
            if (item) {
                abrirModalConfigSeries(item.ejercicioId, idx);
            }
        });
    });

    // Listeners para eliminar ejercicio del borrador
    contenedor.querySelectorAll('.btn-eliminar-ej').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const idx = parseInt(btn.dataset.index, 10);
            APP.editorRutina.ejercicios.splice(idx, 1);
            renderizarEjerciciosEditor();
            mostrarToast('Ejercicio quitado');
        });
    });
}

// ------------------------------------------------------------
// E. GUARDADO Y GESTIÓN DE PLANTILLAS DE RUTINAS
// ------------------------------------------------------------

/**
 * Abre la pantalla del editor para crear o modificar una rutina.
 * (Sobrescribe limpiamente el placeholder de la Parte 1)
 */
abrirEditorRutina = function(rutinaId = null) {
    const inputNombre = document.getElementById('input-nombre-rutina');
    const tituloHeader = document.getElementById('titulo-editor-rutina');

    if (rutinaId) {
        // Cargar rutina existente para editar
        const rutinas = obtenerRutinas();
        const rutina = rutinas.find(r => r.id === rutinaId);

        if (!rutina) {
            mostrarToast('Error al cargar la rutina');
            return;
        }

        APP.editorRutina.id = rutina.id;
        // Clonar array de ejercicios para no mutar hasta guardar
        APP.editorRutina.ejercicios = JSON.parse(JSON.stringify(rutina.ejercicios || []));

        if (tituloHeader) tituloHeader.textContent = 'Editar Rutina';
        if (inputNombre) inputNombre.value = rutina.nombre || '';
    } else {
        // Nueva rutina en blanco
        APP.editorRutina.id = null;
        APP.editorRutina.ejercicios = [];

        if (tituloHeader) tituloHeader.textContent = 'Nueva Rutina';
        if (inputNombre) inputNombre.value = '';
    }

    renderizarEjerciciosEditor();
    navegarA('vista-editor-rutina');
};

/**
 * Valida los datos y guarda la rutina completa en localStorage.
 */
function guardarRutina() {
    const inputNombre = document.getElementById('input-nombre-rutina');
    const nombre = inputNombre ? inputNombre.value.trim() : '';

    if (!nombre) {
        mostrarToast('NOMBRE DE PLANTILLA REQUERIDO');
        if (inputNombre) inputNombre.focus();
        return;
    }

    if (APP.editorRutina.ejercicios.length === 0) {
        mostrarToast('AÑADE AL MENOS 1 EJERCICIO');
        return;
    }

    const rutinas = obtenerRutinas();

    if (APP.editorRutina.id) {
        // Actualizar rutina existente
        const index = rutinas.findIndex(r => r.id === APP.editorRutina.id);
        if (index !== -1) {
            rutinas[index].nombre = nombre;
            rutinas[index].ejercicios = APP.editorRutina.ejercicios;
            rutinas[index].ultimaActualizacion = new Date().toISOString();
        } else {
            rutinas.push({
                id: APP.editorRutina.id,
                nombre: nombre,
                ejercicios: APP.editorRutina.ejercicios,
                fechaCreacion: new Date().toISOString()
            });
        }
    } else {
        // Crear nueva rutina
        const nuevaRutina = {
            id: generarId(),
            nombre: nombre,
            ejercicios: APP.editorRutina.ejercicios,
            fechaCreacion: new Date().toISOString()
        };
        rutinas.push(nuevaRutina);
    }

    guardarRutinas(rutinas);
    mostrarToast('PLANTILLA GUARDADA');

    // Refrescar ambas listas en el DOM
    renderizarRutinasConstructor();
    renderizarRutinasEntrenar();

    // Regresar al listado de Mis Rutinas
    navegarA('vista-constructor');
}

/**
 * Gestiona la salida del editor comprobando si hay cambios pendientes.
 */
function salirDelEditorRutina() {
    const inputNombre = document.getElementById('input-nombre-rutina');
    const nombreActual = inputNombre ? inputNombre.value.trim() : '';

    const tieneCambios = nombreActual.length > 0 || APP.editorRutina.ejercicios.length > 0;

    if (tieneCambios) {
        mostrarConfirmacion('¿Descartar los cambios de esta rutina?', () => {
            navegarA('vista-constructor');
        }, 'Descartar');
    } else {
        navegarA('vista-constructor');
    }
}

// ------------------------------------------------------------
// F. INICIALIZACIÓN DE EVENTOS DEL CONSTRUCTOR (PARTE 2)
// ------------------------------------------------------------

let _constructorInicializado = false;
function inicializarConstructor() {
    if (_constructorInicializado) return;
    _constructorInicializado = true;

    // 1. Botón "Nueva" en el constructor
    const btnNuevaRutina = document.getElementById('btn-nueva-rutina');
    if (btnNuevaRutina) {
        btnNuevaRutina.addEventListener('click', () => abrirEditorRutina(null));
    }

    // 2. Botón volver en la barra superior del editor
    const btnVolver = document.getElementById('btn-volver-constructor');
    if (btnVolver) {
        btnVolver.addEventListener('click', salirDelEditorRutina);
    }

    // 3. Botón guardar rutina
    const btnGuardarRutina = document.getElementById('btn-guardar-rutina');
    if (btnGuardarRutina) {
        btnGuardarRutina.addEventListener('click', guardarRutina);
    }

    // 4. Botón "Añadir" ejercicio en el editor
    const btnAddEjercicio = document.getElementById('btn-añadir-ejercicio');
    if (btnAddEjercicio) {
        btnAddEjercicio.addEventListener('click', abrirModalSelectorEjercicios);
    }

    // 5. Controles del modal de ejercicios
    const btnCerrarModalEjercicios = document.getElementById('btn-cerrar-modal-ejercicios');
    if (btnCerrarModalEjercicios) {
        btnCerrarModalEjercicios.addEventListener('click', cerrarModalSelectorEjercicios);
    }

    const inputBuscar = document.getElementById('input-buscar-ejercicio');
    if (inputBuscar) {
        inputBuscar.addEventListener('input', (e) => {
            busquedaFiltroModal = e.target.value;
            renderizarCatalogoModal();
        });
    }

    // 6. Modal de ejercicio personalizado
    const btnCustomModal = document.getElementById('btn-ejercicio-personalizado');
    if (btnCustomModal) {
        btnCustomModal.addEventListener('click', () => {
            cerrarModalSelectorEjercicios();
            abrirModalCustomEjercicio();
        });
    }

    const btnCerrarCustom = document.getElementById('btn-cerrar-modal-custom');
    if (btnCerrarCustom) {
        btnCerrarCustom.addEventListener('click', cerrarModalCustomEjercicio);
    }

    const btnGuardarCustom = document.getElementById('btn-guardar-custom');
    if (btnGuardarCustom) {
        btnGuardarCustom.addEventListener('click', guardarNuevoEjercicioCustom);
    }

    // 7. Modal de configuración de series
    const btnCerrarConfig = document.getElementById('btn-cerrar-modal-config');
    if (btnCerrarConfig) {
        btnCerrarConfig.addEventListener('click', cerrarModalConfigSeries);
    }

    const btnConfirmarConfig = document.getElementById('btn-confirmar-config-series');
    if (btnConfirmarConfig) {
        btnConfirmarConfig.addEventListener('click', confirmarConfigSeries);
    }

    // 8. Switch de formato de series (Top Set vs Planas)
    const botonesFormato = document.querySelectorAll('#selector-formato-series .btn-formato');
    botonesFormato.forEach(btn => {
        btn.addEventListener('click', (e) => {
            const formato = e.currentTarget.dataset.formato;
            if (formato) {
                cambiarFormatoSeriesModal(formato);
            }
        });
    });
}


// ============================================================
// PARTE 3: ENTRENAMIENTO ACTIVO, CRONÓMETRO DE DESCANSO FLOTANTE,
//          FINALIZACIÓN Y GESTIÓN DEL HISTORIAL
// ============================================================

// ------------------------------------------------------------
// A. CRONÓMETRO DE DESCANSO INTEGRADO (FLOTANTE)
// ------------------------------------------------------------

let audioCtxGlobal = null;

/**
 * Obtiene o crea la instancia global de AudioContext, asegurando su reanudación.
 * @returns {AudioContext|null}
 */
function obtenerAudioContext() {
    try {
        if (!audioCtxGlobal) {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
                audioCtxGlobal = new AudioCtx();
            }
        }
        if (audioCtxGlobal && audioCtxGlobal.state === 'suspended') {
            audioCtxGlobal.resume().catch(() => {});
        }
        return audioCtxGlobal;
    } catch (e) {
        return null;
    }
}

/**
 * Desbloquea el AudioContext en la primera interacción del usuario.
 */
function desbloquearAudioContext() {
    obtenerAudioContext();
}

/**
 * Comprueba si el sonido del cronómetro está activo según localStorage.
 * @returns {boolean}
 */
function cronometroSonidoHabilitado() {
    return localStorage.getItem(LS_KEYS.CRONO_SONIDO) !== 'false';
}

/**
 * Alterna el estado de silencio/sonido del cronómetro flotante.
 */
function alternarSonidoCronometro() {
    desbloquearAudioContext();
    const habilitado = cronometroSonidoHabilitado();
    const nuevo = !habilitado;
    try {
        localStorage.setItem(LS_KEYS.CRONO_SONIDO, nuevo ? 'true' : 'false');
    } catch (e) {}
    actualizarBotonSonidoCronometro();
    mostrarToast(nuevo ? 'SONIDO DE CRONÓMETRO ACTIVADO' : 'SONIDO DE CRONÓMETRO SILENCIADO');
}

/**
 * Actualiza los iconos SVG y atributos del botón de sonido del cronómetro.
 */
function actualizarBotonSonidoCronometro() {
    const btn = document.getElementById('btn-cronometro-sonido');
    if (!btn) return;
    const habilitado = cronometroSonidoHabilitado();
    const iconOn = btn.querySelector('.icono-sonido-on');
    const iconOff = btn.querySelector('.icono-sonido-off');
    if (iconOn && iconOff) {
        if (habilitado) {
            iconOn.classList.remove('oculto');
            iconOff.classList.add('oculto');
            btn.setAttribute('aria-label', 'Silenciar sonido del cronómetro');
            btn.title = 'Silenciar cronómetro';
        } else {
            iconOn.classList.add('oculto');
            iconOff.classList.remove('oculto');
            btn.setAttribute('aria-label', 'Activar sonido del cronómetro');
            btn.title = 'Activar sonido cronómetro';
        }
    }
}

/**
 * Emite una alerta acústica técnica de cronómetro deportivo mediante Web Audio API:
 * 3 beeps cortos (880 Hz / La5, 80ms) + 1 beep final sostenido (1046.5 Hz / Do6, 350ms).
 */
function emitirAlertaAcusticaFinDescanso() {
    if (!cronometroSonidoHabilitado()) return;

    try {
        const ctx = obtenerAudioContext();
        if (!ctx) return;

        const ahora = ctx.currentTime;

        // Secuencia de 3 beeps cortos: t0, t0 + 0.15s, t0 + 0.30s (880 Hz, duración 80ms)
        const beepsCortos = [0, 0.15, 0.30];
        beepsCortos.forEach(offset => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const tInicio = ahora + offset;
            const tFin = tInicio + 0.08;

            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, tInicio);

            gain.gain.setValueAtTime(0.0001, tInicio);
            gain.gain.exponentialRampToValueAtTime(0.28, tInicio + 0.01);
            gain.gain.setValueAtTime(0.28, tFin - 0.01);
            gain.gain.exponentialRampToValueAtTime(0.0001, tFin);

            osc.connect(gain);
            gain.connect(ctx.destination);

            osc.start(tInicio);
            osc.stop(tFin);
        });

        // 1 beep final sostenido: t0 + 0.45s (1046.5 Hz / Do6, duración 350ms)
        const oscFinal = ctx.createOscillator();
        const gainFinal = ctx.createGain();
        const tInicioFinal = ahora + 0.45;
        const tFinFinal = tInicioFinal + 0.35;

        oscFinal.type = 'sine';
        oscFinal.frequency.setValueAtTime(1046.5, tInicioFinal);

        gainFinal.gain.setValueAtTime(0.0001, tInicioFinal);
        gainFinal.gain.exponentialRampToValueAtTime(0.32, tInicioFinal + 0.02);
        gainFinal.gain.setValueAtTime(0.32, tFinFinal - 0.05);
        gainFinal.gain.exponentialRampToValueAtTime(0.0001, tFinFinal);

        oscFinal.connect(gainFinal);
        gainFinal.connect(ctx.destination);

        oscFinal.start(tInicioFinal);
        oscFinal.stop(tFinFinal);
    } catch (e) {
        console.warn('Audio no permitido o bloqueado por el navegador:', e);
    }
}

// Alias retrocompatible
const emitirBipFinDescanso = emitirAlertaAcusticaFinDescanso;

// ------------------------------------------------------------
// A2. SCREEN WAKE LOCK API (PANTALLA SIEMPRE ENCENDIDA)
// ------------------------------------------------------------

let wakeLockSentinel = null;

/**
 * Solicita el bloqueo de pantalla encendida (Screen Wake Lock API)
 * para evitar que el dispositivo suspenda la pantalla durante el entrenamiento activo.
 */
async function solicitarWakeLock() {
    if ('wakeLock' in navigator && (!wakeLockSentinel || wakeLockSentinel.released)) {
        try {
            wakeLockSentinel = await navigator.wakeLock.request('screen');
            wakeLockSentinel.addEventListener('release', () => {
                wakeLockSentinel = null;
            });
        } catch (e) {
            wakeLockSentinel = null;
        }
    }
}

/**
 * Libera el bloqueo de pantalla encendida cuando finaliza o se cancela la sesión.
 */
async function liberarWakeLock() {
    if (wakeLockSentinel) {
        try {
            await wakeLockSentinel.release();
        } catch (e) {
            // Manejo silencioso
        }
        wakeLockSentinel = null;
    }
}

// Reactivar automáticamente el Wake Lock al regresar si hay entrenamiento en marcha
document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
        if (APP.entrenamientoActivo && APP.entrenamientoActivo.rutinaId) {
            solicitarWakeLock();
        }
    }
});

// ------------------------------------------------------------
// A3. GESTIÓN DE MICRO-NOTAS Y ETIQUETAS TÉCNICAS POR SERIE
// ------------------------------------------------------------

/**
 * Actualiza en tiempo real los badges de resumen y el estado del botón NOTA en una tarjeta de serie.
 * @param {HTMLElement} card - Elemento .serie-card o .serie-card-edicion
 */
function actualizarBadgesResumenSerie(card) {
    if (!card) return;
    const btnToggle = card.querySelector('.btn-toggle-nota');
    const contenedorResumen = card.querySelector('.serie-badges-resumen');
    const chipsActivos = Array.from(card.querySelectorAll('.chip-tag.activo')).map(c => c.dataset.tag || c.textContent.trim());
    const inputNota = card.querySelector('.input-micro-nota');
    const textoNota = inputNota ? inputNota.value.trim() : '';

    const tieneDatos = chipsActivos.length > 0 || textoNota.length > 0;

    if (btnToggle) {
        if (tieneDatos) btnToggle.classList.add('tiene-datos');
        else btnToggle.classList.remove('tiene-datos');
    }

    if (contenedorResumen) {
        if (!tieneDatos) {
            contenedorResumen.innerHTML = '';
            contenedorResumen.classList.add('oculto');
        } else {
            let html = chipsActivos.map(tag => `<span class="badge-tag-resumen">${escaparHTML(tag)}</span>`).join('');
            if (textoNota) {
                html += `<span class="badge-nota-resumen">"${escaparHTML(textoNota)}"</span>`;
            }
            contenedorResumen.innerHTML = html;
            contenedorResumen.classList.remove('oculto');
        }
    }
}

/**
 * Actualiza el texto y la barra de progreso del cronómetro en pantalla.
 */
function actualizarVistaCronometro() {
    const elTiempo = document.getElementById('cronometro-tiempo');
    const elBarra = document.getElementById('cronometro-barra-progreso');

    if (elTiempo) {
        elTiempo.textContent = formatearMinutosSegundos(APP.cronometro.segundosRestantes);
    }

    if (elBarra && APP.cronometro.segundosTotales > 0) {
        const porcentaje = Math.max(0, Math.min(100, (APP.cronometro.segundosRestantes / APP.cronometro.segundosTotales) * 100));
        elBarra.style.width = `${porcentaje}%`;
    }
}

/**
 * Ejecuta cada tick de 1 segundo del cronómetro.
 */
function tickCronometro() {
    if (APP.cronometro.pausado) return;

    APP.cronometro.segundosRestantes--;

    if (APP.cronometro.segundosRestantes <= 0) {
        APP.cronometro.segundosRestantes = 0;
        clearInterval(APP.cronometro.intervalo);
        APP.cronometro.intervalo = null;
        APP.cronometro.activo = false;

        actualizarVistaCronometro();

        // Alerta visual y auditiva
        const elFlotante = document.getElementById('cronometro-flotante');
        if (elFlotante) {
            elFlotante.classList.add('alerta');
        }

        const btnPausar = document.getElementById('btn-cronometro-pausar');
        if (btnPausar) {
            btnPausar.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>';
        }

        // Vibración háptica en móvil (si el navegador lo permite)
        if ('vibrate' in navigator) {
            try {
                navigator.vibrate([250, 100, 250, 100, 400]);
            } catch (e) {}
        }

        emitirAlertaAcusticaFinDescanso();
        mostrarToast('INTERVALO DE DESCANSO FINALIZADO');
    } else {
        actualizarVistaCronometro();
    }
}

/**
 * Inicia o reinicia el cronómetro de descanso flotante.
 * @param {number|null} segundos - Duración opcional en segundos
 */
function iniciarCronometro(segundos = null) {
    desbloquearAudioContext();
    if (APP.cronometro.intervalo) {
        clearInterval(APP.cronometro.intervalo);
        APP.cronometro.intervalo = null;
    }

    if (segundos && segundos > 0) {
        APP.cronometro.segundosTotales = segundos;
        APP.cronometro.segundosRestantes = segundos;
    } else if (APP.cronometro.segundosRestantes <= 0) {
        APP.cronometro.segundosRestantes = APP.cronometro.segundosTotales;
    }

    APP.cronometro.activo = true;
    APP.cronometro.pausado = false;

    const elFlotante = document.getElementById('cronometro-flotante');
    if (elFlotante) {
        elFlotante.classList.remove('oculto', 'alerta');
    }

    const btnPausar = document.getElementById('btn-cronometro-pausar');
    if (btnPausar) {
        btnPausar.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="6" y1="4" x2="6" y2="20"/><line x1="18" y1="4" x2="18" y2="20"/></svg>';
        btnPausar.setAttribute('aria-label', 'Pausar cronómetro');
    }

    actualizarVistaCronometro();
    APP.cronometro.intervalo = setInterval(tickCronometro, 1000);
}

/**
 * Pausa o reanuda el cronómetro.
 */
function alternarPausaCronometro() {
    desbloquearAudioContext();
    const btnPausar = document.getElementById('btn-cronometro-pausar');
    const elFlotante = document.getElementById('cronometro-flotante');

    // Si el cronómetro no está en marcha, arrancarlo
    if (!APP.cronometro.activo) {
        if (elFlotante) elFlotante.classList.remove('alerta');
        const seg = (APP.cronometro.segundosRestantes > 0)
            ? APP.cronometro.segundosRestantes
            : APP.cronometro.segundosTotales;
        iniciarCronometro(seg);
        return;
    }

    // Si ya está activo, alternar pausa/reanudación
    APP.cronometro.pausado = !APP.cronometro.pausado;

    if (btnPausar) {
        btnPausar.innerHTML = APP.cronometro.pausado
            ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>'
            : '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="6" y1="4" x2="6" y2="20"/><line x1="18" y1="4" x2="18" y2="20"/></svg>';
        btnPausar.setAttribute('aria-label', APP.cronometro.pausado ? 'Reanudar cronómetro' : 'Pausar cronómetro');
    }
}

/**
 * Reinicia el cronómetro al tiempo configurado actualmente.
 */
function reiniciarCronometro() {
    desbloquearAudioContext();
    const elFlotante = document.getElementById('cronometro-flotante');
    if (elFlotante) elFlotante.classList.remove('alerta');
    if (APP.cronometro.activo) {
        iniciarCronometro(APP.cronometro.segundosTotales);
    } else {
        APP.cronometro.segundosRestantes = APP.cronometro.segundosTotales;
        actualizarVistaCronometro();
    }
}

/**
 * Cierra y detiene el cronómetro flotante.
 */
function cerrarCronometro() {
    if (APP.cronometro.intervalo) {
        clearInterval(APP.cronometro.intervalo);
        APP.cronometro.intervalo = null;
    }

    APP.cronometro.activo = false;
    APP.cronometro.pausado = false;

    const elFlotante = document.getElementById('cronometro-flotante');
    if (elFlotante) {
        elFlotante.classList.add('oculto');
        elFlotante.classList.remove('alerta');
    }

    const btnPausar = document.getElementById('btn-cronometro-pausar');
    if (btnPausar) {
        btnPausar.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>';
        btnPausar.setAttribute('aria-label', 'Iniciar cronómetro');
    }
}

/**
 * Inicializa todos los eventos del cronómetro flotante.
 */
let _cronometroInicializado = false;
function inicializarCronometro() {
    if (_cronometroInicializado) return;
    _cronometroInicializado = true;

    const btnPausar = document.getElementById('btn-cronometro-pausar');
    if (btnPausar) btnPausar.addEventListener('click', alternarPausaCronometro);

    const btnReset = document.getElementById('btn-cronometro-reset');
    if (btnReset) btnReset.addEventListener('click', reiniciarCronometro);

    const btnCerrar = document.getElementById('btn-cronometro-cerrar');
    if (btnCerrar) btnCerrar.addEventListener('click', cerrarCronometro);

    const btnSonido = document.getElementById('btn-cronometro-sonido');
    if (btnSonido) btnSonido.addEventListener('click', alternarSonidoCronometro);
    actualizarBotonSonidoCronometro();

    // Botones rápidos de selección de tiempo (3 min, 5 min, 8 min)
    const botonesTiempo = document.querySelectorAll('.btn-tiempo');
    botonesTiempo.forEach(btn => {
        btn.addEventListener('click', () => {
            desbloquearAudioContext();
            const seg = parseInt(btn.dataset.tiempo, 10);
            if (!isNaN(seg)) {
                APP.cronometro.segundosTotales = seg;
                botonesTiempo.forEach(b => b.classList.remove('activo'));
                btn.classList.add('activo');
                iniciarCronometro(seg);
            }
        });
    });
}

// ------------------------------------------------------------
// B. INICIAR ENTRENAMIENTO ACTIVO Y CÁLCULO DE % 1RM
// ------------------------------------------------------------

/**
 * Calcula el peso estimado por defecto para una serie según el 1RM o el ejercicio.
 */
function obtenerPesoInicialSugerido(ejercicio, tipoSerie, marcas1RM) {
    const tipo1rm = obtenerTipo1RM(ejercicio.categoria);
    const rm = tipo1rm ? obtenerRMNumero(marcas1RM, tipo1rm) : 0;

    if (rm > 0) {
        if (tipoSerie === 'warmup') {
            return Math.max(20, Math.round((rm * 0.5) / 2.5) * 2.5);
        } else if (tipoSerie === 'topset') {
            return Math.max(20, Math.round((rm * 0.8) / 2.5) * 2.5);
        } else if (tipoSerie === 'plana') {
            return Math.max(20, Math.round((rm * 0.75) / 2.5) * 2.5);
        } else if (tipoSerie === 'backoff') {
            return Math.max(20, Math.round((rm * 0.7) / 2.5) * 2.5);
        }
    }

    // Si el usuario aún no tiene marcas o es un accesorio: barra olímpica estándar (20 kg)
    return 20;
}

/**
 * Actualiza la etiqueta de porcentaje de 1RM en la cabecera de un bloque de ejercicio.
 */
function actualizarPorcentajeBloque(bloqueElemento, ejercicioCategoria, marcas1RM) {
    const tipo1rm = obtenerTipo1RM(ejercicioCategoria);
    const etiquetaPct = bloqueElemento.querySelector('.ejercicio-porcentaje');
    if (!etiquetaPct || !tipo1rm) return;

    const rm = obtenerRMNumero(marcas1RM, tipo1rm);
    if (rm <= 0) {
        etiquetaPct.textContent = '--%';
        return;
    }

    // Encontrar el peso más alto entre las series del bloque (priorizando el Top Set)
    const inputsPeso = bloqueElemento.querySelectorAll('.input-peso');
    let maxPeso = 0;
    inputsPeso.forEach(input => {
        const p = parseFloat(input.value) || 0;
        if (p > maxPeso) maxPeso = p;
    });

    if (maxPeso > 0) {
        const pct = calcularPorcentaje1RM(maxPeso, rm);
        etiquetaPct.textContent = `@ ${pct}% de 1RM (${maxPeso} kg)`;
    } else {
        etiquetaPct.textContent = `@ 1RM: ${rm} kg`;
    }
}

/**
 * Arranca la pantalla de entrenamiento activo a partir de una rutina guardada.
 * (Sobrescribe limpiamente el placeholder de la Parte 1)
 */
iniciarEntrenamiento = function(rutinaId) {
    const rutinas = obtenerRutinas();
    const rutina = rutinas.find(r => r.id === rutinaId);

    if (!rutina) {
        mostrarToast('Error: No se encontró la rutina seleccionada');
        return;
    }

    if (!rutina.ejercicios || rutina.ejercicios.length === 0) {
        mostrarToast('Esta rutina no tiene ejercicios configurados');
        return;
    }

    const marcas1RM = obtenerMarcas1RM();

    // Guardar estado del entrenamiento activo
    APP.entrenamientoActivo = {
        rutinaId: rutina.id,
        rutinaNombre: rutina.nombre,
        fechaInicio: new Date().toISOString(),
        ejercicios: []
    };

    // Solicitar pantalla siempre encendida (Screen Wake Lock API)
    solicitarWakeLock();

    // Actualizar encabezados
    const elTitulo = document.getElementById('titulo-entrenamiento');
    const elFecha = document.getElementById('fecha-entrenamiento');
    if (elTitulo) elTitulo.textContent = rutina.nombre;
    if (elFecha) elFecha.textContent = fechaHoy();

    const contenedor = document.getElementById('contenido-entrenamiento');
    if (!contenedor) return;

    // Generar la hoja completa de entrenamiento
    contenedor.innerHTML = rutina.ejercicios.map((ejConfig, indexEj) => {
        const ejInfo = buscarEjercicioPorId(ejConfig.ejercicioId) || {
            nombre: ejConfig.ejercicioId,
            categoria: 'accesorio_pierna'
        };

        const tipo1rm = obtenerTipo1RM(ejInfo.categoria);
        const rmVal = tipo1rm ? obtenerRMNumero(marcas1RM, tipo1rm) : 0;
        const texto1RMInicial = rmVal > 0 ? `@ 1RM: ${rmVal} kg` : (tipo1rm ? '--%' : '');

        // Construir filas de series en formato tabla condensada
        const seriesHtml = (ejConfig.series || []).map((serie, indexSerie) => {
            const esTopSet = serie.tipo === 'topset';
            const esWarmup = serie.tipo === 'warmup';
            const esPlana = serie.tipo === 'plana';
            const esBackoff = serie.tipo === 'backoff';
            const claseFila = esTopSet ? 'fila-topset' : (esWarmup ? 'fila-warmup' : (esPlana ? 'fila-plana' : 'fila-backoff'));
            const etiquetaTipo = esTopSet ? 'Top Set' : (esWarmup ? 'Warm-up' : (esPlana ? 'Plana' : 'Back-off'));

            const pesoSugerido = obtenerPesoInicialSugerido(ejInfo, serie.tipo, marcas1RM);
            const repsSugeridas = serie.repsObjetivo || (esTopSet ? 3 : (esPlana ? 8 : 5));
            const rpeSugerido = serie.rpeObjetivo || (esTopSet ? 8 : (esPlana ? 8 : 6));

            // OBJETIVO: si hay peso fijo definido en la rutina, usarlo; si no, usar cálculo dinámico; si no hay 1RM, mostrar guión
            let objetivoTexto;
            if (serie.pesoFijo !== undefined && serie.pesoFijo !== null) {
                objetivoTexto = `${serie.pesoFijo} x ${repsSugeridas}`;
            } else if (pesoSugerido > 0) {
                objetivoTexto = `${pesoSugerido} x ${repsSugeridas}`;
            } else {
                objetivoTexto = `− x ${repsSugeridas}`;
            }

            // Valor del input PESO: si hay peso fijo, usarlo como valor inicial; si no, usar sugerido
            const pesoInputInicial = (serie.pesoFijo !== undefined && serie.pesoFijo !== null) ? serie.pesoFijo : pesoSugerido;

            // Back-offs usan la caída guardada en la config, sin selector visible en la UI
            // const caidaDefecto = (serie.caidaPorcentaje !== undefined) ? serie.caidaPorcentaje : -10;

            return `
                <div class="serie-fila ${claseFila}" data-ej-index="${indexEj}" data-serie-index="${indexSerie}" data-tipo="${serie.tipo}">
                    <div class="celda objetivo" data-label="OBJETIVO">
                        <span class="objetivo-texto">${objetivoTexto}</span>
                    </div>
                    <div class="celda peso" data-label="PESO">
                        <input type="number" class="input-peso" value="${pesoInputInicial}" step="2.5" min="0" inputmode="decimal" placeholder="−" aria-label="Peso en kg">
                    </div>
                    <div class="celda reps" data-label="REPS">
                        <input type="number" class="input-reps" value="${repsSugeridas}" step="1" min="1" max="50" inputmode="numeric" placeholder="−" aria-label="Repeticiones">
                    </div>
                    <div class="celda rpe" data-label="RPE">
                        <input type="number" class="input-rpe" value="${rpeSugerido}" step="0.5" min="5" max="10" inputmode="decimal" placeholder="−" aria-label="RPE">
                    </div>
                    <div class="celda check" data-label="">
                        <button type="button" class="btn-check" aria-label="Completar serie">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        </button>
                    </div>
                </div>
            `;
        }).join('');

        // Calcular 1RME y Tonelaje del ejercicio para el footer
        const seriesCompletadasEjercicio = (ejConfig.series || []).filter((s, idx) => {
            // Se calculará dinámicamente en el DOM, aquí solo preparamos el contenedor
            return false;
        });
        const footerHtml = `
            <div class="ejercicio-footer">
                <span class="metrica-1rme" data-ej-index="${indexEj}">1RME <span class="valor">−</span></span>
                <span class="metrica-tonelaje" data-ej-index="${indexEj}">Tonelaje <span class="valor">0</span></span>
            </div>
        `;

        return `
            <div class="bloque-ejercicio" data-ej-index="${indexEj}" data-ej-id="${ejInfo.id}" data-categoria="${ejInfo.categoria}">
                <div class="bloque-ejercicio-header">
                    <h2 class="ejercicio-nombre clickeable" data-ej-id="${escaparHTML(ejInfo.id)}" style="cursor:pointer;">${indexEj + 1}. ${escaparHTML(ejInfo.nombre)}</h2>
                    <span class="ejercicio-porcentaje">${texto1RMInicial}</span>
                </div>
                <div class="series-lista">
                    <div class="series-cabecera">
                        <div>OBJETIVO</div>
                        <div>PESO</div>
                        <div>REPS</div>
                        <div>RPE</div>
                        <div></div>
                    </div>
                    ${seriesHtml}
                </div>
                ${footerHtml}
            </div>
        `;
    }).join('');

    // Calcular porcentajes iniciales de los bloques
    contenedor.querySelectorAll('.bloque-ejercicio').forEach(bloque => {
        const cat = bloque.dataset.categoria;
        actualizarPorcentajeBloque(bloque, cat, marcas1RM);
    });

    navegarA('vista-entrenamiento');
    mostrarToast('SESIÓN INICIADA');
};

/**
 * Calcula y actualiza el footer del ejercicio con 1RME y Tonelaje
 * basado en las series completadas del bloque.
 */
function actualizarFooterEjercicio(bloque) {
    if (!bloque) return;

    const filas = bloque.querySelectorAll('.serie-fila');
    let max1RME = 0;
    let tonelajeTotal = 0;

    filas.forEach(fila => {
        const completada = fila.classList.contains('completada');
        const peso = parseFloat(fila.querySelector('.input-peso')?.value) || 0;
        const reps = parseInt(fila.querySelector('.input-reps')?.value, 10) || 0;
        const rpe = parseFloat(fila.querySelector('.input-rpe')?.value) || 0;

        if (completada && peso > 0 && reps > 0) {
            // Calcular 1RM estimado (Epley) ajustado por RPE si está disponible
            let e1rm = peso * (1 + reps / 30);

            // Ajuste por RPE (basado en tabla RPE-RIR)
            if (rpe >= 5 && rpe <= 10) {
                const rir = 10 - rpe;
                // Fórmula de ajuste aproximada: e1rm / (1 + rir/30)
                // o usar tabla estándar: 100% = RPE10, 97.5% = RPE9.5, 95% = RPE9, etc.
                const rpeFactor = 1 - (rir * 0.025); // 2.5% por RIR
                e1rm = e1rm * rpeFactor;
            }

            if (e1rm > max1RME) max1RME = e1rm;
            tonelajeTotal += (peso * reps);
        }
    });

    // Actualizar elementos del footer
    const metrica1RME = bloque.querySelector('.metrica-1rme .valor');
    const metricaTonelaje = bloque.querySelector('.metrica-tonelaje .valor');

    if (metrica1RME) {
        metrica1RME.textContent = max1RME > 0 ? Math.round(max1RME) : '−';
    }
    if (metricaTonelaje) {
        metricaTonelaje.textContent = tonelajeTotal > 0 ? tonelajeTotal.toFixed(1).replace('.', ',') : '0';
    }
}

/**
 * Obtiene todas las series completadas de un ejercicio desde el historial,
 * organizadas por sesiones y con resumen por tipo (Top Set, Back-off, Plana, Warm-up).
 */
function obtenerHistorialCargasEjercicio(ejercicioId) {
    const historial = obtenerHistorial();
    const sesiones = [];

    for (let i = 0; i < historial.length; i++) {
        const ses = historial[i];
        if (!ses.ejercicios) continue;
        for (const ej of ses.ejercicios) {
            if (ej.ejercicioId === ejercicioId) {
                const series = (ej.series || []).filter(s => s.completada && s.peso > 0 && s.reps > 0);
                if (series.length === 0) continue;
                // Agrupar por tipo
                const porTipo = {};
                series.forEach(s => {
                    const tipo = s.tipo || 'warmup';
                    if (!porTipo[tipo]) porTipo[tipo] = [];
                    porTipo[tipo].push({
                        peso: s.peso,
                        reps: s.reps,
                        rpe: s.rpe ?? null
                    });
                });
                sesiones.push({
                    fecha: ses.fecha,
                    fechaFormateada: formatearFecha(ses.fecha).completa,
                    rutinaNombre: ses.rutinaNombre || 'Entrenamiento',
                    porTipo
                });
                break; // un ejercicio por sesión
            }
        }
    }
    // Ordenar de más reciente a menos reciente
    sesiones.sort((a, b) => b.fecha.localeCompare(a.fecha));
    return sesiones;
}

/**
 * Abre un modal con el historial de cargas de un ejercicio durante el entrenamiento.
 */
function abrirHistorialCargasEjercicio(ejercicioId) {
    const ejInfo = buscarEjercicioPorId(ejercicioId);
    const nombre = ejInfo ? ejInfo.nombre : ejercicioId;
    const sesiones = obtenerHistorialCargasEjercicio(ejercicioId);

    let html = `
        <h3 style="margin-bottom:12px; font-size:1.1rem; font-weight:700;">${escaparHTML(nombre)}</h3>
    `;

    if (sesiones.length === 0) {
        html += `<p style="color:var(--gris-medio);">No hay registros de cargas completadas para este ejercicio.</p>`;
    } else {
        sesiones.forEach(ses => {
            html += `
                <section class="historial-cargas-sesion">
                    <header class="historial-cargas-sesion-header">
                        <span class="historial-cargas-fecha">${ses.fechaFormateada}</span>
                        <span class="historial-cargas-rutina">${escaparHTML(ses.rutinaNombre)}</span>
                    </header>
            `;
            Object.entries(ses.porTipo).forEach(([tipo, items]) => {
                const labelTipo = tipo === 'topset' ? 'Top Set' : tipo === 'backoff' ? 'Back-off' : tipo === 'plana' ? 'Plana' : 'Warm-up';
                html += `<div class="historial-cargas-tipo"><strong>${labelTipo}</strong></div>`;
                items.forEach(it => {
                    const rpeTxt = it.rpe ? ` @ RPE ${it.rpe}` : '';
                    html += `<div class="historial-cargas-entrada">${it.peso} kg × ${it.reps}${rpeTxt}</div>`;
                });
            });
            html += `</section>`;
        });
    }

    const modal = document.getElementById('modal-historial-cargas');
    if (!modal) return;

    const contenido = document.getElementById('contenido-historial-cargas');
    if (contenido) contenido.innerHTML = html;

    modal.classList.add('activo');

    const btnCerrar = document.getElementById('btn-cerrar-historial-cargas');
    if (btnCerrar) {
        btnCerrar.onclick = () => {
            modal.classList.remove('activo');
        };
    }
}

// ------------------------------------------------------------
// C. DELEGACIÓN DE EVENTOS EN EL ENTRENAMIENTO ACTIVO
// ------------------------------------------------------------

let _workoutEventsInicializados = false;
function inicializarEventosEntrenamientoActivo() {
    if (_workoutEventsInicializados) return;
    _workoutEventsInicializados = true;

    const contenedor = document.getElementById('contenido-entrenamiento');
    if (!contenedor) return;

    // Delegación de click en nombres de ejercicio: abrir historial de cargas
    contenedor.addEventListener('click', (e) => {
        const titulo = e.target.closest('.ejercicio-nombre.clickeable');
        if (titulo) {
            const ejId = titulo.dataset.ejId;
            if (ejId) abrirHistorialCargasEjercicio(ejId);
        }
    });

    // Función para calcular e inyectar automáticamente la carga en Back-offs desde el Top Set
    function actualizarCargasBackoffsDesdeTopSet(bloque, indexEj = null) {
        if (!bloque) return;
        const filaTop = bloque.querySelector('.serie-fila[data-tipo="topset"]');
        if (!filaTop) return;
        const pesoTop = parseFloat(filaTop.querySelector('.input-peso')?.value) || 0;
        if (pesoTop <= 0) return;

        // Obtener el índice del ejercicio si no se pasó
        if (indexEj === null) {
            indexEj = parseInt(bloque.dataset.ejIndex ?? bloque.dataset.ejId ?? '0', 10);
        }

        const rutina = APP.entrenamientoActivo.rutinaId ? obtenerRutinas().find(r => r.id === APP.entrenamientoActivo.rutinaId) : null;
        const ejConfig = rutina?.ejercicios?.[indexEj];
        const seriesConfig = ejConfig?.series || [];

        const filasBackoff = bloque.querySelectorAll('.serie-fila[data-tipo="backoff"]');
        let actualizados = 0;
        filasBackoff.forEach((fila, idx) => {
            // Usar la caída guardada en la configuración de la serie (data-serie-index)
            const serieIdx = parseInt(fila.dataset.serieIndex ?? String(idx), 10);
            const serieConfig = seriesConfig[serieIdx];
            const caida = (serieConfig?.caidaPorcentaje !== undefined) ? serieConfig.caidaPorcentaje : -10;

            // NO auto-calcular si la serie tiene peso fijo definido en la rutina
            const tienePesoFijo = (serieConfig?.pesoFijo !== undefined && serieConfig?.pesoFijo !== null);

            if (caida !== 0 && !tienePesoFijo) {
                const factor = 1 + (caida / 100);
                const pesoCalc = Math.max(20, Math.round((pesoTop * factor) / 2.5) * 2.5);
                const inputPeso = fila.querySelector('.input-peso');
                const inputReps = fila.querySelector('.input-reps');
                if (inputPeso && parseFloat(inputPeso.value) !== pesoCalc) {
                    inputPeso.value = pesoCalc;
                    inputPeso.classList.remove('peso-auto-actualizado');
                    void inputPeso.offsetWidth;
                    inputPeso.classList.add('peso-auto-actualizado');
                    // Actualizar objetivo texto del backoff
                    const reps = parseInt(inputReps?.value, 10) || 0;
                    const objetivoEl = fila.querySelector('.objetivo-texto');
                    if (objetivoEl && pesoCalc > 0 && reps > 0) {
                        objetivoEl.textContent = `${pesoCalc} x ${reps}`;
                    }
                    actualizados++;
                }
            }
        });
        if (actualizados > 0) {
            mostrarToast(`BACK-OFFS CALCULADOS (${actualizados})`);
        }
    }

    // 1. Escuchar cambios de peso/REPS/RPE para actualizar % 1RM, back-offs y footer
    contenedor.addEventListener('input', (e) => {
        if (e.target.classList.contains('input-peso')) {
            const bloque = e.target.closest('.bloque-ejercicio');
            const fila = e.target.closest('.serie-fila');
            if (bloque) {
                const cat = bloque.dataset.categoria;
                const marcas = obtenerMarcas1RM();
                actualizarPorcentajeBloque(bloque, cat, marcas);
                if (fila && fila.dataset.tipo === 'topset') {
                    const indexEj = parseInt(bloque.dataset.ejIndex ?? bloque.dataset.ejId ?? '0', 10);
                    actualizarCargasBackoffsDesdeTopSet(bloque, indexEj);
                }
            }
            // Actualizar footer del ejercicio (1RME y Tonelaje) en cada cambio
            if (bloque) {
                actualizarFooterEjercicio(bloque);
            }
            // Actualizar texto OBJETIVO en la fila actual (peso x reps)
            if (fila) {
                const inputReps = fila.querySelector('.input-reps');
                const peso = parseFloat(e.target.value) || 0;
                const reps = parseInt(inputReps?.value, 10) || 0;
                const objetivoEl = fila.querySelector('.objetivo-texto');
                if (objetivoEl && peso > 0 && reps > 0) {
                    objetivoEl.textContent = `${peso} x ${reps}`;
                }
            }
        } else if (e.target.classList.contains('input-reps')) {
            const bloque = e.target.closest('.bloque-ejercicio');
            const fila = e.target.closest('.serie-fila');
            if (bloque) {
                actualizarFooterEjercicio(bloque);
            }
            // Actualizar texto OBJETIVO en la fila actual
            if (fila) {
                const inputPeso = fila.querySelector('.input-peso');
                const peso = parseFloat(inputPeso?.value) || 0;
                const reps = parseInt(e.target.value, 10) || 0;
                const objetivoEl = fila.querySelector('.objetivo-texto');
                if (objetivoEl && peso > 0 && reps > 0) {
                    objetivoEl.textContent = `${peso} x ${reps}`;
                }
            }
        } else if (e.target.classList.contains('input-rpe')) {
            const bloque = e.target.closest('.bloque-ejercicio');
            if (bloque) {
                actualizarFooterEjercicio(bloque);
            }
        }
    });

    // 2. Click en botón "Check"
    contenedor.addEventListener('click', (e) => {
        const btnCheck = e.target.closest('.btn-check');
        if (!btnCheck) return;

        const fila = btnCheck.closest('.serie-fila');
        if (!fila) return;

        const estaCompletada = fila.classList.contains('completada');

        if (!estaCompletada) {
            // Marcar completada
            fila.classList.add('completada');
            btnCheck.classList.add('checked');
            btnCheck.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';

            // Si es un Top Set, recalcular e inyectar Back-offs automáticamente
            if (fila.dataset.tipo === 'topset') {
                const bloque = fila.closest('.bloque-ejercicio');
                const indexEj = parseInt(bloque.dataset.ejIndex ?? bloque.dataset.ejId ?? '0', 10);
                actualizarCargasBackoffsDesdeTopSet(bloque, indexEj);
            }

            // Comprobar si todas las series del entrenamiento están completadas
            const todasLasSeries = contenedor.querySelectorAll('.serie-fila');
            const completadas = contenedor.querySelectorAll('.serie-fila.completada');

            if (todasLasSeries.length === completadas.length) {
                mostrarToast('TODAS LAS SERIES COMPLETADAS');
            } else {
                mostrarToast('SERIE REGISTRADA');
            }
        } else {
            // Desmarcar si el usuario pulsó por error
            fila.classList.remove('completada');
            btnCheck.classList.remove('checked');
            btnCheck.innerHTML = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
        }
    });

    // 3. Botón "Volver" en la cabecera del entrenamiento activo
    const btnVolver = document.getElementById('btn-volver-entrenar');
    if (btnVolver) {
        btnVolver.addEventListener('click', () => {
            mostrarConfirmacion('¿Salir del entrenamiento? Los datos de la sesión actual no se guardarán.', () => {
                liberarWakeLock();
                APP.entrenamientoActivo = {
                    rutinaId: null,
                    rutinaNombre: '',
                    fechaInicio: null,
                    ejercicios: []
                };
                cerrarCronometro();
                navegarA('vista-entrenar');
            }, 'Salir');
        });
    }

    // 4. Botón "Finalizar" entrenamiento
    const btnFinalizar = document.getElementById('btn-finalizar-entrenamiento');
    if (btnFinalizar) {
        btnFinalizar.addEventListener('click', finalizarEntrenamiento);
    }

    // 5. Botón para abrir / cerrar cronómetro desde la cabecera
    const btnToggleCrono = document.getElementById('btn-toggle-crono');
    if (btnToggleCrono) {
        btnToggleCrono.addEventListener('click', () => {
            desbloquearAudioContext();
            const elFlotante = document.getElementById('cronometro-flotante');
            if (!elFlotante) return;

            const estaOculto = elFlotante.classList.contains('oculto');
            if (estaOculto) {
                if (APP.cronometro.segundosRestantes === 0) {
                    APP.cronometro.segundosRestantes = APP.cronometro.segundosTotales;
                }
                if (!APP.cronometro.activo) {
                    const btnPausar = document.getElementById('btn-cronometro-pausar');
                    if (btnPausar) {
                        btnPausar.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><polygon points="5 3 19 12 5 21 5 3"/></svg>';
                        btnPausar.setAttribute('aria-label', 'Iniciar cronómetro');
                    }
                }
                actualizarVistaCronometro();
                elFlotante.classList.remove('oculto');
            } else {
                elFlotante.classList.add('oculto');
            }
        });
    }
}

// ------------------------------------------------------------
// D. FINALIZACIÓN DE SESIÓN Y PERSISTENCIA EN HISTORIAL
// ------------------------------------------------------------

/**
 * Recopila todos los datos de la sesión activa, los guarda en el historial y redirige.
 */
function finalizarEntrenamiento() {
    const contenedor = document.getElementById('contenido-entrenamiento');
    if (!contenedor) return;

    const bloques = contenedor.querySelectorAll('.bloque-ejercicio');
    const ejerciciosResultado = [];
    let totalSeriesCompletadas = 0;
    let volumenTotalKg = 0;

    bloques.forEach(bloque => {
        const ejId = bloque.dataset.ejId;
        const ejInfo = buscarEjercicioPorId(ejId);
        const seriesFilas = bloque.querySelectorAll('.serie-fila');
        const seriesData = [];

        seriesFilas.forEach(fila => {
            const inputPeso = fila.querySelector('.input-peso');
            const inputReps = fila.querySelector('.input-reps');
            const inputRpe = fila.querySelector('.input-rpe');

            const peso = parseFloat(inputPeso?.value) || 0;
            const reps = parseInt(inputReps?.value, 10) || 0;
            const rpe = parseFloat(inputRpe?.value) || 0;
            const completada = fila.classList.contains('completada');
            const tipo = fila.dataset.tipo || 'warmup';

            // Tags y notas ya no existen en la nueva vista condensada
            const tags = [];
            const nota = '';

            if (completada) {
                totalSeriesCompletadas++;
                volumenTotalKg += (peso * reps);
            }

            seriesData.push({
                tipo: tipo,
                peso: peso,
                reps: reps,
                rpe: rpe,
                completada: completada,
                tags: tags,
                nota: nota
            });
        });

        ejerciciosResultado.push({
            ejercicioId: ejId,
            nombre: ejInfo ? ejInfo.nombre : ejId,
            categoria: ejInfo ? ejInfo.categoria : 'accesorio_pierna',
            series: seriesData
        });
    });

    if (totalSeriesCompletadas === 0) {
        mostrarConfirmacion('No has marcado ninguna serie como completada. ¿Finalizar y guardar de todos modos?', () => {
            guardarSesionEnHistorial(ejerciciosResultado, 0, 0);
        }, 'Finalizar', 'btn-primary');
        return;
    }

    mostrarConfirmacion('¿Deseas finalizar el entrenamiento y guardar la sesión?', () => {
        guardarSesionEnHistorial(ejerciciosResultado, totalSeriesCompletadas, volumenTotalKg);
    }, 'Finalizar', 'btn-primary');
}

/**
 * Guarda el objeto de sesión formateado en localStorage y navega al historial.
 */
function guardarSesionEnHistorial(ejercicios, seriesCompletadas, volumenKg) {
    const ahora = new Date();
    const fechaInicio = APP.entrenamientoActivo.fechaInicio ? new Date(APP.entrenamientoActivo.fechaInicio) : ahora;
    const duracionMinutos = Math.max(1, Math.round((ahora - fechaInicio) / 60000));

    const nuevaSesion = {
        id: generarId(),
        rutinaId: APP.entrenamientoActivo.rutinaId,
        rutinaNombre: APP.entrenamientoActivo.rutinaNombre || 'Entrenamiento Libre',
        fecha: ahora.toISOString(),
        duracionMinutos: duracionMinutos,
        totalSeriesCompletadas: seriesCompletadas,
        volumenTotalKg: Math.round(volumenKg * 10) / 10,
        ejercicios: ejercicios
    };

    const historial = obtenerHistorial();
    historial.unshift(nuevaSesion); // Sesión más reciente al principio
    guardarHistorial(historial);

    // Liberar Screen Wake Lock y resetear estado del entrenamiento activo
    liberarWakeLock();
    APP.entrenamientoActivo = {
        rutinaId: null,
        rutinaNombre: '',
        fechaInicio: null,
        ejercicios: []
    };

    // Calcular y actualizar marcas 1RM automáticamente a partir de la sesión
    const nuevosRecords = calcularYActualizar1RM(nuevaSesion);

    cerrarCronometro();

    if (nuevosRecords && nuevosRecords.length > 0) {
        mostrarToast(`NUEVO RÉCORD EN ${nuevosRecords.join(' · ')}`);
    } else {
        mostrarToast(`SESIÓN FINALIZADA · VOLUMEN: ${nuevaSesion.volumenTotalKg} KG`);
    }

    // Actualizar vistas
    renderizarHistorial();
    renderizar1RM();
    actualizarTabla1RM();

    // Activar pestaña Historial dentro de la vista Historial
    const tabs = document.querySelectorAll('.tab');
    tabs.forEach(t => {
        if (t.dataset.tab === 'tab-historial') t.classList.add('activo');
        else t.classList.remove('activo');
    });
    const contHistorial = document.getElementById('tab-historial');
    const cont1rm = document.getElementById('tab-1rm');
    if (contHistorial) contHistorial.classList.add('activo');
    if (cont1rm) cont1rm.classList.remove('activo');

    navegarA('vista-historial');
}

// ------------------------------------------------------------
// E. MODAL DE DETALLE DE SESIÓN Y ELIMINACIÓN DE HISTORIAL
// ------------------------------------------------------------

/**
 * Abre el modal con el detalle completo de un entrenamiento realizado.
 * (Sobrescribe limpiamente el placeholder de la Parte 1)
 */
abrirDetalleSesion = function(sesionId) {
    const historial = obtenerHistorial();
    const sesion = historial.find(s => s.id === sesionId);
    if (!sesion) {
        mostrarToast('Error al abrir la sesión');
        return;
    }

    APP.sesionSeleccionadaId = sesionId;

    const modal = document.getElementById('modal-detalle-sesion');
    const titulo = document.getElementById('titulo-detalle-sesion');
    const contenedor = document.getElementById('contenido-detalle-sesion');

    const f = formatearFecha(sesion.fecha);

    if (titulo) {
        titulo.textContent = sesion.rutinaNombre || 'Detalle de Sesión';
    }

    if (contenedor) {
        let ejerciciosHtml = '';

        (sesion.ejercicios || []).forEach(ej => {
            const seriesHtml = (ej.series || []).map((serie, idx) => {
                const tipoClase = serie.tipo === 'topset' ? 'serie-topset' : (serie.tipo === 'warmup' ? 'serie-warmup' : (serie.tipo === 'plana' ? 'serie-plana' : 'serie-backoff'));
                const tipoTexto = serie.tipo === 'topset' ? 'Top Set' : (serie.tipo === 'warmup' ? 'Warm-up' : (serie.tipo === 'plana' ? 'Plana' : 'Back-off'));
                const estadoIcono = serie.completada ? 'OK' : '--';
                const estadoColor = serie.completada ? 'var(--verde)' : 'var(--gris-medio)';

                const tags = Array.isArray(serie.tags) ? serie.tags : [];
                const tieneNota = Boolean(serie.nota && serie.nota.trim());
                const tieneMeta = tags.length > 0 || tieneNota;

                const metaHtml = tieneMeta ? `
                    <div class="detalle-serie-meta">
                        ${tags.map(t => `<span class="badge-micro-tag">${escaparHTML(t)}</span>`).join('')}
                        ${tieneNota ? `<span class="detalle-serie-nota">"${escaparHTML(serie.nota.trim())}"</span>` : ''}
                    </div>
                ` : '';

                return `
                    <div class="detalle-serie">
                        <span class="tarjeta-badge ${tipoClase} detalle-serie-tipo">${tipoTexto}</span>
                        <div class="detalle-serie-datos">
                            <span class="detalle-serie-valor"><strong>${serie.peso}</strong> <span>kg</span></span>
                            <span class="detalle-serie-valor"><strong>${serie.reps}</strong> <span>reps</span></span>
                            <span class="detalle-serie-valor"><strong>@${serie.rpe}</strong> <span>RPE</span></span>
                        </div>
                        <span style="color: ${estadoColor}; font-weight: bold; font-size: 1.1rem;">${estadoIcono}</span>
                        ${metaHtml}
                    </div>
                `;
            }).join('');

            ejerciciosHtml += `
                <div class="detalle-ejercicio">
                    <h3 class="detalle-ejercicio-nombre">${escaparHTML(ej.nombre)}</h3>
                    <div class="detalle-ejercicio-series">
                        ${seriesHtml}
                    </div>
                </div>
            `;
        });

        contenedor.innerHTML = `
            <div style="background-color: var(--superficie); border-radius: var(--radio-md); padding: var(--espacio-md); margin-bottom: var(--espacio-lg); border: 1px solid var(--borde);">
                <p style="font-size: 0.85rem; color: var(--gris-claro); margin-bottom: 4px;">FECHA: ${f.completa.toUpperCase()}</p>
                <p style="font-size: 0.85rem; color: var(--blanco);">DURACIÓN: <strong>${sesion.duracionMinutos || 0} min</strong> · Series: <strong>${sesion.totalSeriesCompletadas || 0}</strong> · Volumen: <strong>${sesion.volumenTotalKg || 0} kg</strong></p>
            </div>
            ${ejerciciosHtml}
        `;
    }

    if (modal) {
        modal.classList.add('activo');
    }
};

/**
 * Inicializa los eventos del modal de detalle de sesión.
 */
let _detalleSesionInicializado = false;
function inicializarModalDetalleSesion() {
    if (_detalleSesionInicializado) return;
    _detalleSesionInicializado = true;

    const modal = document.getElementById('modal-detalle-sesion');
    const btnCerrar = document.getElementById('btn-cerrar-modal-detalle');
    const btnEditarModal = document.getElementById('btn-editar-sesion-modal');
    const btnEliminar = document.getElementById('btn-eliminar-sesion');

    if (btnCerrar) {
        btnCerrar.addEventListener('click', () => {
            if (modal) modal.classList.remove('activo');
            APP.sesionSeleccionadaId = null;
        });
    }

    if (btnEditarModal) {
        btnEditarModal.addEventListener('click', () => {
            if (!APP.sesionSeleccionadaId) return;
            const sesionId = APP.sesionSeleccionadaId;
            if (modal) modal.classList.remove('activo');
            APP.sesionSeleccionadaId = null;
            abrirEditorSesion(sesionId);
        });
    }

    if (btnEliminar) {
        btnEliminar.addEventListener('click', () => {
            if (!APP.sesionSeleccionadaId) return;

            mostrarConfirmacion('¿Seguro que deseas eliminar esta sesión del historial?', () => {
                let historial = obtenerHistorial();
                historial = historial.filter(s => s.id !== APP.sesionSeleccionadaId);
                guardarHistorial(historial);

                // Recalcular 1RM tras eliminar la sesión
                recalcularTodosLos1RM();

                if (modal) modal.classList.remove('activo');
                APP.sesionSeleccionadaId = null;

                renderizarHistorial();
                mostrarToast('Sesión eliminada del historial');
            }, 'Eliminar');
        });
    }
}

// ------------------------------------------------------------
// G. MÓDULO DE EDICIÓN DE SESIÓN DEL HISTORIAL
// ------------------------------------------------------------

/**
 * Asigna automáticamente los tipos de serie de un ejercicio según su formato
 * (TOP SET / PLANAS) y si cada serie está marcada como calentamiento (Warm-up).
 * @param {Object} ej - Objeto de ejercicio con array de series y formato
 */
function actualizarTiposSeriesEjercicio(ej) {
    if (!ej || !ej.series) return;
    const formato = ej.formato || 'planas';
    let primeraEfectivaEncontrada = false;

    ej.series.forEach(serie => {
        if (serie.esWarmup) {
            serie.tipo = 'warmup';
        } else {
            if (formato === 'topset') {
                if (!primeraEfectivaEncontrada) {
                    serie.tipo = 'topset';
                    primeraEfectivaEncontrada = true;
                } else {
                    serie.tipo = 'backoff';
                }
            } else {
                serie.tipo = 'plana';
            }
        }
    });
}

/**
 * Abre el modal de edición cargando todos los ejercicios y series de la sesión.
 * @param {string} sesionId - ID de la sesión a editar
 */
function abrirEditorSesion(sesionId) {
    const historial = obtenerHistorial();
    const sesion = historial.find(s => s.id === sesionId);

    if (!sesion) {
        mostrarToast('Error: no se encontró la sesión');
        return;
    }

    // Copia profunda para editar sin alterar hasta pulsar Guardar
    APP.sesionEnEdicion = JSON.parse(JSON.stringify(sesion));

    // Inicializar formato y estado de calentamiento de cada ejercicio
    (APP.sesionEnEdicion.ejercicios || []).forEach(ej => {
        const tieneTopSetOBackoff = (ej.series || []).some(s => s.tipo === 'topset' || s.tipo === 'backoff');
        ej.formato = tieneTopSetOBackoff ? 'topset' : 'planas';

        (ej.series || []).forEach(serie => {
            serie.esWarmup = (serie.tipo === 'warmup');
        });

        actualizarTiposSeriesEjercicio(ej);
    });

    const modal = document.getElementById('modal-editar-sesion');
    const titulo = document.getElementById('titulo-editar-sesion');
    const subtitulo = document.getElementById('subtitulo-editar-sesion');

    if (titulo) {
        titulo.textContent = APP.sesionEnEdicion.rutinaNombre || 'EDITAR SESIÓN';
    }

    if (subtitulo) {
        const f = formatearFecha(APP.sesionEnEdicion.fecha);
        subtitulo.textContent = `${f.completa.toUpperCase()} · ${APP.sesionEnEdicion.duracionMinutos || 0} MIN`;
    }

    renderizarCuerpoEditorSesion();

    if (modal) {
        modal.classList.add('activo');
    }
}

/**
 * Renderiza los bloques de ejercicios y series editables dentro del modal.
 */
function renderizarCuerpoEditorSesion() {
    const contenedor = document.getElementById('contenido-editar-sesion');
    if (!contenedor || !APP.sesionEnEdicion) return;

    const scrollActual = contenedor.scrollTop;

    if (!APP.sesionEnEdicion.ejercicios || APP.sesionEnEdicion.ejercicios.length === 0) {
        contenedor.innerHTML = `
            <div class="empty-state-mini">
                <p>No hay ejercicios en esta sesión.</p>
            </div>
        `;
        return;
    }

    contenedor.innerHTML = APP.sesionEnEdicion.ejercicios.map((ej, ejIdx) => {
        const cat = ej.categoria || '';
        const badgeCat = cat.includes('squat') ? 'sq' : (cat.includes('bench') ? 'bp' : (cat.includes('deadlift') ? 'dl' : 'tot'));
        const badgeTexto = cat ? cat.replace('accesorio_', '').toUpperCase() : 'EJ';
        const formatoActual = ej.formato || 'planas';

        const seriesHtml = (ej.series || []).map((serie, serieIdx) => {
            const esTopSet = serie.tipo === 'topset';
            const esWarmup = serie.tipo === 'warmup';
            const esPlana = serie.tipo === 'plana';
            const claseCard = esTopSet ? 'serie-topset' : (esWarmup ? 'serie-warmup' : (esPlana ? 'serie-plana' : 'serie-backoff'));
            const etiquetaBadge = esTopSet ? 'TOP SET' : (esWarmup ? 'WARM-UP' : (esPlana ? 'PLANA' : 'BACK-OFF'));

            const pesoVal = serie.peso !== undefined ? serie.peso : 20;
            const repsVal = serie.reps !== undefined ? serie.reps : 5;
            const rpeVal = serie.rpe !== undefined ? serie.rpe : 8;
            const completada = serie.completada !== false;

            const tagsActuales = Array.isArray(serie.tags) ? serie.tags : [];
            const notaActual = (typeof serie.nota === 'string') ? serie.nota.trim() : '';
            const tieneDatosNota = tagsActuales.length > 0 || notaActual.length > 0;
            const notaEscapada = escaparHTML(notaActual);

            return `
                <div class="serie-card serie-card-edicion ${claseCard}" data-ej-idx="${ejIdx}" data-serie-idx="${serieIdx}">
                    <div class="serie-header-edicion">
                        <div class="serie-info-tipo">
                            <span class="serie-numero">Serie ${serieIdx + 1}</span>
                            <span class="serie-tipo">${etiquetaBadge}</span>
                        </div>
                        <div class="serie-acciones-header">
                            <button type="button" class="btn-toggle-nota ${tieneDatosNota ? 'tiene-datos' : ''}" data-ej-idx="${ejIdx}" data-serie-idx="${serieIdx}" aria-label="Notas y sensaciones técnicas" title="Añadir notas técnicas">
                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <path d="M12 20h9"/>
                                    <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                                </svg>
                                <span>NOTA</span>
                            </button>
                            <label class="switch-calentamiento" title="Marcar como serie de calentamiento">
                                <input type="checkbox" class="check-warmup-serie" data-ej-idx="${ejIdx}" data-serie-idx="${serieIdx}" ${serie.esWarmup ? 'checked' : ''}>
                                <span class="switch-slider"></span>
                                <span class="switch-texto">WARM-UP</span>
                            </label>
                            <button type="button" class="btn-eliminar-serie-edicion" data-ej-idx="${ejIdx}" data-serie-idx="${serieIdx}" aria-label="Eliminar serie" title="Eliminar serie">
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                    <polyline points="3 6 5 6 21 6"/>
                                    <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                                </svg>
                            </button>
                        </div>
                    </div>
                    <div class="serie-badges-resumen ${tieneDatosNota ? '' : 'oculto'}">
                        ${tagsActuales.map(t => `<span class="badge-tag-resumen">${escaparHTML(t)}</span>`).join('')}
                        ${notaActual ? `<span class="badge-nota-resumen">"${escaparHTML(notaActual)}"</span>` : ''}
                    </div>
                    <div class="serie-inputs">
                        <div class="campo-grupo">
                            <label>Peso (kg)</label>
                            <div class="stepper">
                                <button type="button" class="stepper-btn stepper-menos" data-step="-2.5">−</button>
                                <input type="number" class="input-peso-edicion" value="${pesoVal}" step="2.5" min="0" inputmode="decimal">
                                <button type="button" class="stepper-btn stepper-mas" data-step="2.5">+</button>
                            </div>
                        </div>
                        <div class="campo-grupo">
                            <label>Reps</label>
                            <div class="stepper">
                                <button type="button" class="stepper-btn stepper-menos" data-step="-1">−</button>
                                <input type="number" class="input-reps-edicion" value="${repsVal}" step="1" min="1" max="50" inputmode="numeric">
                                <button type="button" class="stepper-btn stepper-mas" data-step="1">+</button>
                            </div>
                        </div>
                        <div class="campo-grupo">
                            <label>RPE</label>
                            <div class="stepper stepper-rpe">
                                <button type="button" class="stepper-btn stepper-menos" data-step="-0.5">−</button>
                                <input type="number" class="input-rpe-edicion" value="${rpeVal}" step="0.5" min="5" max="10" inputmode="decimal">
                                <button type="button" class="stepper-btn stepper-mas" data-step="0.5">+</button>
                            </div>
                        </div>
                    </div>
                    <div class="serie-panel-nota oculto">
                        <div class="chips-tags-tecnicos">
                            ${CHIPS_TECNICOS_DISPONIBLES.map(chip => {
                                const activo = tagsActuales.includes(chip);
                                return `<button type="button" class="chip-tag ${activo ? 'activo' : ''}" data-tag="${chip}">${chip}</button>`;
                            }).join('')}
                        </div>
                        <div class="campo-micro-nota">
                            <input type="text" class="input-micro-nota" maxlength="60" value="${notaEscapada}" placeholder="Sensaciones técnicas (máx. 60 caracteres)...">
                        </div>
                    </div>
                    <button type="button" class="btn-check btn-check-edicion ${completada ? 'checked' : ''}" data-ej-idx="${ejIdx}" data-serie-idx="${serieIdx}">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                        <span>${completada ? 'SERIE REALIZADA' : 'NO REALIZADA'}</span>
                    </button>
                </div>
            `;
        }).join('');

        return `
            <div class="bloque-ejercicio-edicion" data-ej-idx="${ejIdx}">
                <div class="ejercicio-header-edicion">
                    <h3 class="ejercicio-nombre-edicion">${ejIdx + 1}. ${escaparHTML(ej.nombre)}</h3>
                    <span class="badge-cat ${badgeCat}">${badgeTexto}</span>
                </div>
                <div class="ejercicio-controles-edicion">
                    <div class="switch-formato-ejercicio" data-ej-idx="${ejIdx}">
                        <button type="button" class="btn-formato ${formatoActual === 'topset' ? 'activo' : ''}" data-ej-idx="${ejIdx}" data-formato="topset">TOP SET</button>
                        <button type="button" class="btn-formato ${formatoActual === 'planas' ? 'activo' : ''}" data-ej-idx="${ejIdx}" data-formato="planas">PLANAS</button>
                    </div>
                    <button type="button" class="btn-nueva-serie-edicion" data-ej-idx="${ejIdx}">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                        <span>AÑADIR SERIE</span>
                    </button>
                </div>
                <div class="series-lista">
                    ${seriesHtml || '<div class="empty-state-mini"><p>Sin series en este ejercicio</p></div>'}
                </div>
            </div>
        `;
    }).join('');

    contenedor.scrollTop = scrollActual;
}

/**
 * Lee los datos actuales de los inputs del DOM y los sincroniza en APP.sesionEnEdicion.
 */
function sincronizarDatosEditorSesionDesdeDOM() {
    const contenedor = document.getElementById('contenido-editar-sesion');
    if (!contenedor || !APP.sesionEnEdicion) return;

    const bloques = contenedor.querySelectorAll('.bloque-ejercicio-edicion');
    bloques.forEach(bloque => {
        const ejIdx = parseInt(bloque.dataset.ejIdx, 10);
        if (isNaN(ejIdx) || !APP.sesionEnEdicion.ejercicios[ejIdx]) return;

        const ej = APP.sesionEnEdicion.ejercicios[ejIdx];
        const seriesCards = bloque.querySelectorAll('.serie-card-edicion');
        const seriesData = [];

        seriesCards.forEach(card => {
            const inputPeso = card.querySelector('.input-peso-edicion');
            const inputReps = card.querySelector('.input-reps-edicion');
            const inputRpe = card.querySelector('.input-rpe-edicion');
            const checkWarmup = card.querySelector('.check-warmup-serie');
            const btnCheck = card.querySelector('.btn-check-edicion');

            const peso = parseFloat(inputPeso?.value) || 0;
            const reps = parseInt(inputReps?.value, 10) || 0;
            const rpe = parseFloat(inputRpe?.value) || 8;
            const esWarmup = checkWarmup ? checkWarmup.checked : false;
            const completada = btnCheck ? btnCheck.classList.contains('checked') : true;

            const tags = Array.from(card.querySelectorAll('.chip-tag.activo')).map(c => c.dataset.tag || c.textContent.trim());
            const inputNota = card.querySelector('.input-micro-nota');
            const nota = inputNota ? inputNota.value.trim() : '';

            seriesData.push({
                esWarmup: esWarmup,
                tipo: esWarmup ? 'warmup' : 'plana',
                peso: peso,
                reps: reps,
                rpe: rpe,
                completada: completada,
                tags: tags,
                nota: nota
            });
        });

        ej.series = seriesData;
        actualizarTiposSeriesEjercicio(ej);
    });
}

/**
 * Guarda los cambios efectuados en la sesión en localStorage y recalcula todo el 1RM.
 */
function guardarEdicionSesion() {
    if (!APP.sesionEnEdicion || !APP.sesionEnEdicion.id) return;

    sincronizarDatosEditorSesionDesdeDOM();

    let totalSeries = 0;
    let volumenKg = 0;

    (APP.sesionEnEdicion.ejercicios || []).forEach(ej => {
        (ej.series || []).forEach(s => {
            if (s.completada) {
                totalSeries++;
                volumenKg += ((parseFloat(s.peso) || 0) * (parseInt(s.reps, 10) || 0));
            }
        });
    });

    APP.sesionEnEdicion.totalSeriesCompletadas = totalSeries;
    APP.sesionEnEdicion.volumenTotalKg = Math.round(volumenKg * 10) / 10;

    let historial = obtenerHistorial();
    const idx = historial.findIndex(s => s.id === APP.sesionEnEdicion.id);

    if (idx !== -1) {
        historial[idx] = APP.sesionEnEdicion;
        guardarHistorial(historial);
    } else {
        mostrarToast('Error al actualizar la sesión');
        return;
    }

    // ¡CRÍTICO! Recalcular todos los 1RM y PRs desde cero
    recalcularTodosLos1RM();

    // Cerrar modales
    const modalEditar = document.getElementById('modal-editar-sesion');
    if (modalEditar) modalEditar.classList.remove('activo');

    const modalDetalle = document.getElementById('modal-detalle-sesion');
    if (modalDetalle) modalDetalle.classList.remove('activo');

    APP.sesionEnEdicion = null;
    APP.sesionSeleccionadaId = null;

    // Refrescar vistas inmediatamente
    renderizarHistorial();
    renderizar1RM();
    actualizarTabla1RM();

    mostrarToast('SESIÓN ACTUALIZADA Y 1RM RECÁLCULADO');
}

/**
 * Cierra el modal de edición de sesión descartando cambios temporales.
 */
function cerrarEditorSesion() {
    const modal = document.getElementById('modal-editar-sesion');
    if (modal) modal.classList.remove('activo');
    APP.sesionEnEdicion = null;
}

/**
 * Inicializa los event listeners del modal de edición de sesión.
 */
let _editorSesionInicializado = false;
function inicializarModalEditarSesion() {
    if (_editorSesionInicializado) return;
    _editorSesionInicializado = true;

    const modal = document.getElementById('modal-editar-sesion');
    const btnCerrar = document.getElementById('btn-cerrar-modal-editar-sesion');
    const btnCancelar = document.getElementById('btn-cancelar-editar-sesion');
    const btnGuardar = document.getElementById('btn-guardar-editar-sesion');
    const contenedor = document.getElementById('contenido-editar-sesion');

    if (btnCerrar) btnCerrar.addEventListener('click', cerrarEditorSesion);
    if (btnCancelar) btnCancelar.addEventListener('click', cerrarEditorSesion);
    if (btnGuardar) btnGuardar.addEventListener('click', guardarEdicionSesion);

    if (contenedor) {
        // Escucha cambios en inputs de texto de micro-notas para refrescar resumen
        contenedor.addEventListener('input', (e) => {
            if (e.target.classList.contains('input-micro-nota')) {
                const card = e.target.closest('.serie-card-edicion');
                if (card) {
                    actualizarBadgesResumenSerie(card);
                    sincronizarDatosEditorSesionDesdeDOM();
                }
            }
        });

        // Delegación de eventos para clicks: formato, notas, tags, añadir serie, eliminar serie y check
        contenedor.addEventListener('click', (e) => {
            // Toggle panel de micro-notas en modo edición
            const btnToggleNota = e.target.closest('.btn-toggle-nota');
            if (btnToggleNota) {
                const card = btnToggleNota.closest('.serie-card-edicion');
                if (card) {
                    const panel = card.querySelector('.serie-panel-nota');
                    if (panel) {
                        panel.classList.toggle('oculto');
                        btnToggleNota.classList.toggle('activo', !panel.classList.contains('oculto'));
                        if (!panel.classList.contains('oculto')) {
                            const inputNota = panel.querySelector('.input-micro-nota');
                            if (inputNota) inputNota.focus();
                        }
                    }
                }
                return;
            }

            // Selección de chips de etiquetas en modo edición
            const btnChip = e.target.closest('.chip-tag');
            if (btnChip) {
                const card = btnChip.closest('.serie-card-edicion');
                if (card) {
                    btnChip.classList.toggle('activo');
                    actualizarBadgesResumenSerie(card);
                    sincronizarDatosEditorSesionDesdeDOM();
                }
                return;
            }

            // 1. Alternar formato de ejercicio: TOP SET vs PLANAS
            const btnFormato = e.target.closest('.switch-formato-ejercicio .btn-formato');
            if (btnFormato) {
                const ejIdx = parseInt(btnFormato.dataset.ejIdx, 10);
                const nuevoFormato = btnFormato.dataset.formato;
                if (!isNaN(ejIdx) && APP.sesionEnEdicion && APP.sesionEnEdicion.ejercicios[ejIdx]) {
                    sincronizarDatosEditorSesionDesdeDOM();
                    const ej = APP.sesionEnEdicion.ejercicios[ejIdx];
                    if (ej.formato !== nuevoFormato) {
                        ej.formato = nuevoFormato;
                        actualizarTiposSeriesEjercicio(ej);
                        renderizarCuerpoEditorSesion();
                    }
                }
                return;
            }

            // 2. Añadir nueva serie al ejercicio
            const btnNuevaSerie = e.target.closest('.btn-nueva-serie-edicion');
            if (btnNuevaSerie) {
                sincronizarDatosEditorSesionDesdeDOM();
                const ejIdx = parseInt(btnNuevaSerie.dataset.ejIdx, 10);
                if (!isNaN(ejIdx) && APP.sesionEnEdicion && APP.sesionEnEdicion.ejercicios[ejIdx]) {
                    const ej = APP.sesionEnEdicion.ejercicios[ejIdx];
                    const series = ej.series;
                    const ultima = series[series.length - 1];
                    series.push({
                        esWarmup: false,
                        tipo: 'plana',
                        peso: ultima ? ultima.peso : 20,
                        reps: ultima ? ultima.reps : 5,
                        rpe: ultima ? ultima.rpe : 8,
                        completada: true,
                        tags: [],
                        nota: ''
                    });
                    actualizarTiposSeriesEjercicio(ej);
                    renderizarCuerpoEditorSesion();
                }
                return;
            }

            // 3. Eliminar serie
            const btnEliminar = e.target.closest('.btn-eliminar-serie-edicion');
            if (btnEliminar) {
                sincronizarDatosEditorSesionDesdeDOM();
                const ejIdx = parseInt(btnEliminar.dataset.ejIdx, 10);
                const serieIdx = parseInt(btnEliminar.dataset.serieIdx, 10);
                if (!isNaN(ejIdx) && !isNaN(serieIdx) && APP.sesionEnEdicion && APP.sesionEnEdicion.ejercicios[ejIdx]) {
                    const ej = APP.sesionEnEdicion.ejercicios[ejIdx];
                    ej.series.splice(serieIdx, 1);
                    actualizarTiposSeriesEjercicio(ej);
                    renderizarCuerpoEditorSesion();
                }
                return;
            }

            // 4. Toggle de serie realizada
            const btnCheck = e.target.closest('.btn-check-edicion');
            if (btnCheck) {
                btnCheck.classList.toggle('checked');
                const span = btnCheck.querySelector('span');
                if (span) {
                    span.textContent = btnCheck.classList.contains('checked') ? 'SERIE REALIZADA' : 'NO REALIZADA';
                }
                return;
            }
        });

        // Evento change para el switch de calentamiento (Warm-up)
        contenedor.addEventListener('change', (e) => {
            if (e.target.classList.contains('check-warmup-serie')) {
                sincronizarDatosEditorSesionDesdeDOM();
                const ejIdx = parseInt(e.target.dataset.ejIdx, 10);
                if (!isNaN(ejIdx) && APP.sesionEnEdicion && APP.sesionEnEdicion.ejercicios[ejIdx]) {
                    actualizarTiposSeriesEjercicio(APP.sesionEnEdicion.ejercicios[ejIdx]);
                    renderizarCuerpoEditorSesion();
                }
            }
        });
    }
}

// ------------------------------------------------------------
// H. INICIALIZACIÓN FINAL DEL BLOQUE 3 (UNIFICADA)
// ------------------------------------------------------------

function inicializarParte3() {
    inicializarCronometro();
    inicializarEventosEntrenamientoActivo();
    inicializarModalDetalleSesion();
    inicializarModalEditarSesion();
}


// ============================================================
// PARCHE DE AUDITORÍA QA: DELEGACIÓN GLOBAL DE EVENTOS
// Y ARRANQUE DEFINITIVO UNIFICADO (initApp)
// ============================================================

/**
 * Delegación permanente para las tarjetas de rutinas en la vista Entrenar.
 */
function inicializarDelegacionRutinasEntrenar() {
    const contenedor = document.getElementById('lista-rutinas-entrenar');
    if (!contenedor) return;

    contenedor.addEventListener('click', (e) => {
        const tarjeta = e.target.closest('.tarjeta');
        if (!tarjeta) return;

        const rutinaId = tarjeta.dataset.rutinaId;
        if (rutinaId) {
            iniciarEntrenamiento(rutinaId);
        }
    });
}

/**
 * Delegación permanente para las tarjetas de rutinas en el Constructor.
 */
function inicializarDelegacionRutinasConstructor() {
    const contenedor = document.getElementById('lista-rutinas-constructor');
    if (!contenedor) return;

    contenedor.addEventListener('click', (e) => {
        const btnEditar = e.target.closest('.btn-editar-rutina');
        const btnDuplicar = e.target.closest('.btn-duplicar-rutina');
        const btnEliminar = e.target.closest('.btn-eliminar-rutina');

        if (btnEditar) {
            e.stopPropagation();
            abrirEditorRutina(btnEditar.dataset.rutinaId);
            return;
        }

        if (btnDuplicar) {
            e.stopPropagation();
            duplicarRutina(btnDuplicar.dataset.rutinaId);
            return;
        }

        if (btnEliminar) {
            e.stopPropagation();
            const rutinaId = btnEliminar.dataset.rutinaId;
            mostrarConfirmacion('¿Eliminar esta rutina?', () => {
                let rutinas = obtenerRutinas().filter(r => r.id !== rutinaId);
                guardarRutinas(rutinas);
                renderizarRutinasConstructor();
                renderizarRutinasEntrenar();
                mostrarToast('Rutina eliminada');
            });
        }
    });
}

/**
 * Delegación permanente para el listado de sesiones en Historial.
 */
function inicializarDelegacionHistorial() {
    const contenedor = document.getElementById('lista-historial');
    if (!contenedor) return;

    contenedor.addEventListener('click', (e) => {
        const card = e.target.closest('.historial-card');
        if (card && card.dataset.sesionId) {
            abrirDetalleSesion(card.dataset.sesionId);
        }
    });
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

