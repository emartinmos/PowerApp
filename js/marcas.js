import { calcularE1RM, calcularPuntosIPFGL, calcularPuntosDOTS } from './formulas.js';
import {
    obtenerMarcas1RM,
    guardarMarcas1RM,
    obtenerRMNumero,
    obtenerHistorial,
    obtenerPesoAtleta,
    guardarPesoAtleta,
    obtenerSexoAtleta,
    guardarSexoAtleta,
} from './storage.js';
import { buscarEjercicioPorId } from './catalogo.js';
import { escaparHTML, formatearFecha } from './utils.js';
import { mostrarToast } from './ui/toast.js';
import { mostrarConfirmacion } from './ui/confirmar.js';

/**
 * Recorre todas las series completadas de una sesión finalizada,
 * identifica si pertenecen a los 3 básicos y actualiza automáticamente
 * el PR Real y el e1RM si superan los valores guardados.
 * @param {Object} sesion - Objeto de la sesión recién completada
 * @returns {Array<string>} Nombres de los básicos con nuevo récord alcanzado
 */
export function calcularYActualizar1RM(sesion) {
    if (!sesion || !Array.isArray(sesion.ejercicios)) return [];

    const marcas = obtenerMarcas1RM();
    const nuevosRecords = [];
    const fechaSesion = sesion.fecha || new Date().toISOString();

    sesion.ejercicios.forEach(ej => {
        let tipo = obtenerTipo1RM(ej.categoria);
        if (!tipo && ej.ejercicioId) {
            const info = buscarEjercicioPorId(ej.ejercicioId);
            if (info) tipo = obtenerTipo1RM(info.categoria);
        }
        if (!tipo) return; // Solo procesa básico squat, bench o deadlift

        (ej.series || []).forEach(serie => {
            if (!serie.completada) return;

            const peso = parseFloat(serie.peso) || 0;
            const reps = parseInt(serie.reps, 10) || 0;
            const rpe = parseFloat(serie.rpe) || 10;
            if (peso <= 0 || reps <= 0) return;

            const e1rmCalc = calcularE1RM(peso, reps, rpe);
            let recordDetectado = false;

            // 1. Verificación de PR Real (peso absoluto levantado)
            if (peso > (marcas[tipo].pr || 0)) {
                marcas[tipo].pr = peso;
                marcas[tipo].fechaPR = fechaSesion;
                recordDetectado = true;
            }

            // 2. Verificación de e1RM Estimado (según Epley y RPE)
            if (e1rmCalc > (marcas[tipo].e1rm || 0)) {
                marcas[tipo].e1rm = e1rmCalc;
                marcas[tipo].fechaE1RM = fechaSesion;
                recordDetectado = true;
            }

            if (recordDetectado) {
                const nombresMap = { squat: 'SENTADILLA', bench: 'PRESS DE BANCA', deadlift: 'PESO MUERTO' };
                if (!nuevosRecords.includes(nombresMap[tipo])) {
                    nuevosRecords.push(nombresMap[tipo]);
                }
            }
        });
    });

    if (nuevosRecords.length > 0) {
        guardarMarcas1RM(marcas);
        renderizar1RM();
        actualizarTabla1RM();
    }

    return nuevosRecords;
}

/**
 * Recalcula desde cero todos los 1RM y e1RM recorriendo todo el historial.
 * Vital cuando se edita un peso erróneo a la baja o se elimina una sesión.
 * @returns {Object} Marcas 1RM actualizadas
 */
export function recalcularTodosLos1RM() {
    const historial = obtenerHistorial();
    const nuevasMarcas = {
        squat: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null },
        bench: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null },
        deadlift: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null }
    };

    // Ordenar cronológicamente para que las fechas de récord reflejen el orden temporal
    const historialCronologico = [...historial].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

    historialCronologico.forEach(sesion => {
        const fechaSesion = sesion.fecha || new Date().toISOString();
        (sesion.ejercicios || []).forEach(ej => {
            let tipo = obtenerTipo1RM(ej.categoria);
            if (!tipo && ej.ejercicioId) {
                const info = buscarEjercicioPorId(ej.ejercicioId);
                if (info) tipo = obtenerTipo1RM(info.categoria);
            }
            if (!tipo || !nuevasMarcas[tipo]) return;

            (ej.series || []).forEach(serie => {
                if (!serie.completada) return;

                const peso = parseFloat(serie.peso) || 0;
                const reps = parseInt(serie.reps, 10) || 0;
                const rpe = parseFloat(serie.rpe) || 10;
                if (peso <= 0 || reps <= 0) return;

                const e1rmCalc = calcularE1RM(peso, reps, rpe);

                // PR Real
                if (peso > (nuevasMarcas[tipo].pr || 0)) {
                    nuevasMarcas[tipo].pr = peso;
                    nuevasMarcas[tipo].fechaPR = fechaSesion;
                }

                // e1RM Estimado
                if (e1rmCalc > (nuevasMarcas[tipo].e1rm || 0)) {
                    nuevasMarcas[tipo].e1rm = e1rmCalc;
                    nuevasMarcas[tipo].fechaE1RM = fechaSesion;
                }
            });
        });
    });

    guardarMarcas1RM(nuevasMarcas);
    renderizar1RM();
    actualizarTabla1RM();
    return nuevasMarcas;
}

/**
 * Pinta en el DOM las tarjetas de 1RM con PR Real, e1RM y el TOTAL de Powerlifting.
 */
export function renderizar1RM() {
    const contenedor = document.getElementById('grid-tarjetas-1rm');
    if (!contenedor) return;

    const marcas = obtenerMarcas1RM();
    const basicos = [
        { id: 'squat', tag: 'SQ', nombre: 'SENTADILLA (SQUAT)' },
        { id: 'bench', tag: 'BP', nombre: 'PRESS DE BANCA (BENCH)' },
        { id: 'deadlift', tag: 'DL', nombre: 'PESO MUERTO (DEADLIFT)' }
    ];

    let totalPR = 0;
    let totalE1RM = 0;

    let html = basicos.map(item => {
        const datos = marcas[item.id] || { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null };
        totalPR += (datos.pr || 0);
        totalE1RM += (datos.e1rm || 0);

        const fechaPRTxt = datos.fechaPR ? formatearFecha(datos.fechaPR).corta : '--';
        const fechaE1RMTxt = datos.fechaE1RM ? formatearFecha(datos.fechaE1RM).corta : '--';

        return `
            <div class="tarjeta-1rm-pro">
                <div class="tarjeta-1rm-top">
                    <span class="badge-cat ${item.tag.toLowerCase()}">${item.tag}</span>
                    <span class="tarjeta-1rm-titulo">${escaparHTML(item.nombre)}</span>
                </div>
                <div class="tarjeta-1rm-stats">
                    <div class="stat-item">
                        <span class="stat-label">PR REAL</span>
                        <span class="stat-valor">${datos.pr || 0} <span style="font-size: 0.75rem; color: var(--gris-medio);">KG</span></span>
                        <span class="stat-fecha">${fechaPRTxt}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">e1RM (RPE)</span>
                        <span class="stat-valor e1rm">${datos.e1rm || 0} <span style="font-size: 0.75rem; color: var(--gris-medio);">KG</span></span>
                        <span class="stat-fecha">${fechaE1RMTxt}</span>
                    </div>
                </div>
            </div>
        `;
    }).join('');

    // Tarjeta del TOTAL Powerlifting
    html += `
        <div class="tarjeta-1rm-pro total">
            <div class="tarjeta-1rm-top">
                <span class="badge-cat tot">TOT</span>
                <span class="tarjeta-1rm-titulo" style="color: var(--rojo);">TOTAL POWERLIFTING</span>
            </div>
            <div class="tarjeta-1rm-stats">
                <div class="stat-item">
                    <span class="stat-label">TOTAL PR</span>
                    <span class="stat-valor">${Math.round(totalPR * 10) / 10} <span style="font-size: 0.75rem; color: var(--gris-medio);">KG</span></span>
                    <span class="stat-fecha">SUMA REAL</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">TOTAL e1RM</span>
                    <span class="stat-valor e1rm">${Math.round(totalE1RM * 10) / 10} <span style="font-size: 0.75rem; color: var(--gris-medio);">KG</span></span>
                    <span class="stat-fecha">SUMA ESTIMADA</span>
                </div>
            </div>
        </div>
    `;

    contenedor.innerHTML = html;
    actualizarCoeficientesCompeticion(totalPR > 0 ? totalPR : totalE1RM);
}

/**
 * Determina la categoría de 1RM de un ejercicio.
 * @param {string} categoriaId - Categoría del ejercicio
 * @returns {string|null}
 */
export function obtenerTipo1RM(categoriaId) {
    if (categoriaId === 'squat') return 'squat';
    if (categoriaId === 'bench') return 'bench';
    if (categoriaId === 'deadlift') return 'deadlift';
    return null;
}

/**
 * Genera y muestra la tabla de porcentajes en la calculadora.
 */
export function actualizarTabla1RM() {
    const selectEjercicio = document.getElementById('calc-ejercicio');
    const tablaPorcentajes = document.getElementById('tabla-porcentajes');
    if (!selectEjercicio || !tablaPorcentajes) return;

    const tipo = selectEjercicio.value; // 'squat', 'bench' o 'deadlift'
    const marcas = obtenerMarcas1RM();
    const rm = obtenerRMNumero(marcas, tipo);

    if (rm <= 0) {
        tablaPorcentajes.innerHTML = `
            <div class="empty-state-mini">
                <p>SIN REGISTRO DE 1RM EN ESTE BÁSICO (0 KG)</p>
            </div>
        `;
        return;
    }

    const porcentajes = [100, 97.5, 95, 92.5, 90, 87.5, 85, 82.5, 80, 77.5, 75, 72.5, 70, 67.5, 65, 62.5, 60, 57.5, 55, 52.5, 50];

    let html = `
        <div class="tabla-fila tabla-fila-header">
            <span class="tabla-col">% 1RM</span>
            <span class="tabla-col">CARGA EXACTA</span>
            <span class="tabla-col">REDONDEO 2.5 KG</span>
        </div>
    `;

    porcentajes.forEach(pct => {
        const peso = Math.round((rm * pct / 100) * 10) / 10;
        const pesoRedondeado = Math.round(peso / 2.5) * 2.5;

        html += `
            <div class="tabla-fila">
                <span class="tabla-col">${pct}%</span>
                <span class="tabla-col">${peso} KG</span>
                <span class="tabla-col">${pesoRedondeado} KG</span>
            </div>
        `;
    });

    tablaPorcentajes.innerHTML = html;
}

/**
 * Actualiza los paneles visuales de IPF GL y DOTS en la vista de 1RM.
 */
export function actualizarCoeficientesCompeticion(totalPowerlifting = null) {
    const elIpfGL = document.getElementById('valor-puntos-ipfgl');
    const elDots = document.getElementById('valor-puntos-dots');
    const inputPeso = document.getElementById('input-atleta-peso');
    if (!elIpfGL || !elDots) return;

    let total = totalPowerlifting;
    if (total === null || total === undefined) {
        const marcas = obtenerMarcas1RM();
        const prTotal = (marcas.squat?.pr || 0) + (marcas.bench?.pr || 0) + (marcas.deadlift?.pr || 0);
        const e1rmTotal = (marcas.squat?.e1rm || 0) + (marcas.bench?.e1rm || 0) + (marcas.deadlift?.e1rm || 0);
        total = prTotal > 0 ? prTotal : e1rmTotal;
    }

    const pesoAtleta = inputPeso && parseFloat(inputPeso.value) > 0 ? parseFloat(inputPeso.value) : obtenerPesoAtleta();
    const sexoAtleta = obtenerSexoAtleta();

    if (total > 0 && pesoAtleta > 0) {
        const ipfPoints = calcularPuntosIPFGL(total, pesoAtleta, sexoAtleta);
        const dotsPoints = calcularPuntosDOTS(total, pesoAtleta, sexoAtleta);
        elIpfGL.textContent = ipfPoints > 0 ? (Math.round(ipfPoints * 100) / 100).toFixed(2) : '--';
        elDots.textContent = dotsPoints > 0 ? (Math.round(dotsPoints * 100) / 100).toFixed(2) : '--';
    } else {
        elIpfGL.textContent = '--';
        elDots.textContent = '--';
    }
}

/**
 * Inicializa los eventos de la sección 1RM (automático + reset a 0 + coeficientes).
 */
let _1rmInicializado = false;
export function inicializar1RM() {
    if (_1rmInicializado) return;
    _1rmInicializado = true;

    // Botón resetear a 0 con confirmación
    const btnReset = document.getElementById('btn-reset-1rm');
    if (btnReset) {
        btnReset.addEventListener('click', () => {
            mostrarConfirmacion('¿Seguro que deseas reiniciar todos tus registros de 1RM a 0 kg?', () => {
                const marcasCero = {
                    squat: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null },
                    bench: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null },
                    deadlift: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null }
                };
                guardarMarcas1RM(marcasCero);
                renderizar1RM();
                actualizarTabla1RM();
                actualizarCoeficientesCompeticion(0);
                mostrarToast('MARCAS REINICIADAS A 0 KG');
            }, 'REINICIAR');
        });
    }

    // Selector calculadora
    const selectCalc = document.getElementById('calc-ejercicio');
    if (selectCalc) {
        selectCalc.addEventListener('change', actualizarTabla1RM);
    }

    // Configuración de Atleta para Coeficientes (IPF GL & DOTS)
    const inputPesoAtleta = document.getElementById('input-atleta-peso');
    const switchSexo = document.getElementById('switch-sexo-atleta');

    if (inputPesoAtleta) {
        inputPesoAtleta.value = obtenerPesoAtleta();
        inputPesoAtleta.addEventListener('input', () => {
            const peso = parseFloat(inputPesoAtleta.value);
            if (!isNaN(peso) && peso > 0) {
                guardarPesoAtleta(peso);
                actualizarCoeficientesCompeticion();
            }
        });
    }

    if (switchSexo) {
        const sexoGuardado = obtenerSexoAtleta();
        switchSexo.querySelectorAll('.btn-sexo').forEach(btn => {
            if (btn.dataset.sexo === sexoGuardado) {
                btn.classList.add('activo');
            } else {
                btn.classList.remove('activo');
            }

            btn.addEventListener('click', () => {
                switchSexo.querySelectorAll('.btn-sexo').forEach(b => b.classList.remove('activo'));
                btn.classList.add('activo');
                guardarSexoAtleta(btn.dataset.sexo);
                actualizarCoeficientesCompeticion();
            });
        });
    }

    renderizar1RM();
    actualizarTabla1RM();
}
