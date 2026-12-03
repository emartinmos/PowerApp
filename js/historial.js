import { APP, CHIPS_TECNICOS_DISPONIBLES } from './state.js';
import { obtenerHistorial, guardarHistorial } from './storage.js';
import { escaparHTML, formatearFecha } from './utils.js';
import { mostrarToast } from './ui/toast.js';
import { mostrarConfirmacion } from './ui/confirmar.js';
import { recalcularTodosLos1RM, renderizar1RM, actualizarTabla1RM } from './marcas.js';
import { actualizarBadgesResumenSerie } from './entrenamiento.js';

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

/**
 * Abre el modal con el detalle completo de un entrenamiento realizado.
 */
export function abrirDetalleSesion(sesionId) {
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
}

/**
 * Inicializa los eventos del modal de detalle de sesión.
 */
let _detalleSesionInicializado = false;
export function inicializarModalDetalleSesion() {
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

/**
 * Asigna automáticamente los tipos de serie de un ejercicio según su formato
 * (TOP SET / PLANAS) y si cada serie está marcada como calentamiento (Warm-up).
 * @param {Object} ej - Objeto de ejercicio con array de series y formato
 */
export function actualizarTiposSeriesEjercicio(ej) {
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
export function abrirEditorSesion(sesionId) {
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
export function renderizarCuerpoEditorSesion() {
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
export function sincronizarDatosEditorSesionDesdeDOM() {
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
export function guardarEdicionSesion() {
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
export function cerrarEditorSesion() {
    const modal = document.getElementById('modal-editar-sesion');
    if (modal) modal.classList.remove('activo');
    APP.sesionEnEdicion = null;
}

/**
 * Inicializa los event listeners del modal de edición de sesión.
 */
let _editorSesionInicializado = false;
export function inicializarModalEditarSesion() {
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

/**
 * Delegación permanente para el listado de sesiones en Historial.
 */
export function inicializarDelegacionHistorial() {
    const contenedor = document.getElementById('lista-historial');
    if (!contenedor) return;

    contenedor.addEventListener('click', (e) => {
        const card = e.target.closest('.historial-card');
        if (card && card.dataset.sesionId) {
            abrirDetalleSesion(card.dataset.sesionId);
        }
    });
}
