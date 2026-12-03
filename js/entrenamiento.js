import { APP } from './state.js';
import {
    obtenerRutinas,
    obtenerHistorial,
    guardarHistorial,
    obtenerMarcas1RM,
    obtenerRMNumero,
} from './storage.js';
import { buscarEjercicioPorId } from './catalogo.js';
import { calcularPorcentaje1RM } from './formulas.js';
import { generarId, escaparHTML, formatearFecha, fechaHoy } from './utils.js';
import { mostrarToast } from './ui/toast.js';
import { mostrarConfirmacion } from './ui/confirmar.js';
import { navegarA } from './ui/navegacion.js';
import {
    obtenerTipo1RM,
    calcularYActualizar1RM,
    renderizar1RM,
    actualizarTabla1RM,
} from './marcas.js';
import {
    solicitarWakeLock,
    liberarWakeLock,
    cerrarCronometro,
    desbloquearAudioContext,
    actualizarVistaCronometro,
} from './cronometro.js';
import { renderizarHistorial } from './historial.js';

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
            iniciarEntrenamiento(rutinaId);
        });
    });
}

/**
 * Actualiza en tiempo real los badges de resumen y el estado del botón NOTA en una tarjeta de serie.
 * @param {HTMLElement} card - Elemento .serie-card o .serie-card-edicion
 */
export function actualizarBadgesResumenSerie(card) {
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
 * Calcula el peso estimado por defecto para una serie según el 1RM o el ejercicio.
 */
export function obtenerPesoInicialSugerido(ejercicio, tipoSerie, marcas1RM) {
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
export function actualizarPorcentajeBloque(bloqueElemento, ejercicioCategoria, marcas1RM) {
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
 */
export function iniciarEntrenamiento(rutinaId) {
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
}

/**
 * Calcula y actualiza el footer del ejercicio con 1RME y Tonelaje
 * basado en las series completadas del bloque.
 */
export function actualizarFooterEjercicio(bloque) {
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
export function obtenerHistorialCargasEjercicio(ejercicioId) {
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
export function abrirHistorialCargasEjercicio(ejercicioId) {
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

let _workoutEventsInicializados = false;
export function inicializarEventosEntrenamientoActivo() {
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

/**
 * Recopila todos los datos de la sesión activa, los guarda en el historial y redirige.
 */
export function finalizarEntrenamiento() {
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
export function guardarSesionEnHistorial(ejercicios, seriesCompletadas, volumenKg) {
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

/**
 * Delegación permanente para las tarjetas de rutinas en la vista Entrenar.
 */
export function inicializarDelegacionRutinasEntrenar() {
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
