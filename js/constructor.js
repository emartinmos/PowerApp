import { APP } from './state.js';
import {
    obtenerRutinas,
    guardarRutinas,
    obtenerEjerciciosCustom,
    guardarEjerciciosCustom,
} from './storage.js';
import {
    buscarEjercicioPorId,
    obtenerIconoCategoria,
    obtenerNombreCategoria,
} from './catalogo.js';
import { generarId, escaparHTML, normalizarTexto } from './utils.js';
import { mostrarToast } from './ui/toast.js';
import { mostrarConfirmacion } from './ui/confirmar.js';
import { navegarA } from './ui/navegacion.js';
import { applyAppMode } from './modo-app.js';
import { renderizarRutinasEntrenar } from './entrenamiento.js';

// Variables de estado local para el buscador y configuración de series
let categoriaFiltroModal = 'todos';
let busquedaFiltroModal = '';
let ejercicioSeleccionadoParaConfig = null;
let indexEjercicioEnEdicion = null; // null si es nuevo, número si se edita serie en borrador

/**
 * Genera el nombre para una plantilla clonada con progresión inteligente de semanas o numeración de copias.
 * @param {string} nombreOriginal
 * @returns {string}
 */
export function generarNombreDuplicado(nombreOriginal) {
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
export function duplicarRutina(rutinaId) {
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
            abrirEditorRutina(rutinaId);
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

/**
 * Abre la pantalla del editor para crear o modificar una rutina.
 */
export function abrirEditorRutina(rutinaId = null) {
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
}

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

let _constructorInicializado = false;
export function inicializarConstructor() {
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

/**
 * Delegación permanente para las tarjetas de rutinas en el Constructor.
 */
export function inicializarDelegacionRutinasConstructor() {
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
