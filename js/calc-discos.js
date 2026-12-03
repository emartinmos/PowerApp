import { APP } from './state.js';
import { calcularCargaDiscos } from './formulas.js';

/**
 * Actualiza la interfaz del modal de carga de discos (sleeve, badges, métricas).
 */
export function actualizarVistaCalculadoraDiscos() {
    const inputPeso = document.getElementById('calc-peso-objetivo');
    const selectBarra = document.getElementById('calc-select-barra');
    const selectCollarines = document.getElementById('calc-select-collarines');
    const manguitoEl = document.getElementById('calc-manguito-barra');
    const chipsEl = document.getElementById('calc-desglose-chips');
    const valPorLado = document.getElementById('calc-valor-por-lado');
    const valBase = document.getElementById('calc-valor-base');
    const valTotal = document.getElementById('calc-valor-total');

    if (!inputPeso || !selectBarra || !selectCollarines || !manguitoEl || !chipsEl) return;

    const pesoObjetivo = parseFloat(inputPeso.value) || 0;
    const pesoBarra = parseFloat(selectBarra.value) || 20;
    const pesoCollarines = parseFloat(selectCollarines.value) || 0;

    const resultado = calcularCargaDiscos(pesoObjetivo, pesoBarra, pesoCollarines);

    // Actualizar métricas numéricas
    if (valPorLado) valPorLado.innerHTML = `${resultado.porLado} <small>kg</small>`;
    if (valBase) valBase.innerHTML = `${resultado.pesoBase} <small>kg</small>`;
    if (valTotal) valTotal.innerHTML = `${resultado.pesoTotalEfectivo} <small>kg</small>`;

    // Dibujar el Manguito de la barra (Sleeve)
    let sleeveHtml = `
        <div class="calc-tope-interior" title="Tope interior de la barra"></div>
        <div class="calc-eje-manguito"></div>
    `;

    if (resultado.discosPorLado.length === 0) {
        sleeveHtml += `<span class="calc-vacio-aviso">BARRA VACÍA (SIN DISCOS)</span>`;
    } else {
        sleeveHtml += `<div class="calc-discos-lista">`;
        resultado.discosPorLado.forEach(d => {
            for (let i = 0; i < d.cantidad; i++) {
                sleeveHtml += `<div class="calc-disco-visual ${d.clase}" title="Disco ${d.peso} kg">${d.texto}</div>`;
            }
        });
        sleeveHtml += `</div>`;
    }

    if (pesoCollarines > 0) {
        sleeveHtml += `<div class="calc-collarin-visual" title="Collarín competición (+2.5 kg por lado)"></div>`;
    }

    manguitoEl.innerHTML = sleeveHtml;

    // Dibujar Desglose en Badges / Chips
    if (resultado.discosPorLado.length === 0) {
        chipsEl.innerHTML = `<span style="font-size: 0.72rem; color: var(--gris-medio); font-family: var(--font-mono);">0 DISCOS A CARGAR</span>`;
    } else {
        chipsEl.innerHTML = resultado.discosPorLado.map(d => `
            <div class="calc-chip-disco">
                <span class="calc-chip-color" style="background-color: ${d.color};"></span>
                <span>${d.cantidad}x ${d.peso} kg</span>
            </div>
        `).join('');
    }
}

/**
 * Abre el modal de la calculadora de carga de barra pre-llenándolo opcionalmente.
 * @param {number|null} pesoInicial
 */
export function abrirModalCalculadoraDiscos(pesoInicial = null) {
    const modal = document.getElementById('modal-calculadora-discos');
    const inputPeso = document.getElementById('calc-peso-objetivo');
    if (!modal) return;

    if (pesoInicial !== null && !isNaN(pesoInicial) && pesoInicial > 0) {
        if (inputPeso) inputPeso.value = pesoInicial;
    }

    actualizarVistaCalculadoraDiscos();
    modal.classList.add('activo');
}

/**
 * Cierra el modal de la calculadora de carga de barra.
 */
export function cerrarModalCalculadoraDiscos() {
    const modal = document.getElementById('modal-calculadora-discos');
    if (modal) {
        modal.classList.remove('activo');
    }
}

let _calcDiscosInicializada = false;
export function inicializarCalculadoraDiscos() {
    if (_calcDiscosInicializada) return;
    _calcDiscosInicializada = true;

    const inputPeso = document.getElementById('calc-peso-objetivo');
    const selectBarra = document.getElementById('calc-select-barra');
    const selectCollarines = document.getElementById('calc-select-collarines');
    const btnMenos = document.getElementById('btn-calc-peso-menos');
    const btnMas = document.getElementById('btn-calc-peso-mas');
    const btnCerrarHeader = document.getElementById('btn-cerrar-modal-calc-discos');
    const btnCerrarFooter = document.getElementById('btn-cerrar-calc-discos');

    // Botones de apertura en diferentes vistas
    const btnAbrirActivo = document.getElementById('btn-abrir-calc-discos-activo');
    const btnAbrir1RM = document.getElementById('btn-abrir-calc-discos-1rm');

    if (btnAbrirActivo) {
        btnAbrirActivo.addEventListener('click', () => {
            let pesoSugerido = null;
            if (APP.sesionActiva && APP.sesionActiva.ejercicios && APP.sesionActiva.ejercicios.length > 0) {
                const primerEj = APP.sesionActiva.ejercicios[0];
                if (primerEj.series && primerEj.series.length > 0) {
                    pesoSugerido = parseFloat(primerEj.series[0].peso) || null;
                }
            }
            abrirModalCalculadoraDiscos(pesoSugerido);
        });
    }
    if (btnAbrir1RM) btnAbrir1RM.addEventListener('click', () => abrirModalCalculadoraDiscos());

    // Cierre
    if (btnCerrarHeader) btnCerrarHeader.addEventListener('click', cerrarModalCalculadoraDiscos);
    if (btnCerrarFooter) btnCerrarFooter.addEventListener('click', cerrarModalCalculadoraDiscos);

    // Cambios dinámicos en los controles
    if (inputPeso) {
        inputPeso.addEventListener('input', actualizarVistaCalculadoraDiscos);
    }
    if (selectBarra) {
        selectBarra.addEventListener('change', actualizarVistaCalculadoraDiscos);
    }
    if (selectCollarines) {
        selectCollarines.addEventListener('change', actualizarVistaCalculadoraDiscos);
    }

    if (btnMenos) {
        btnMenos.addEventListener('click', () => {
            if (inputPeso) {
                const actual = parseFloat(inputPeso.value) || 0;
                inputPeso.value = Math.max(0, actual - 2.5);
                actualizarVistaCalculadoraDiscos();
            }
        });
    }

    if (btnMas) {
        btnMas.addEventListener('click', () => {
            if (inputPeso) {
                const actual = parseFloat(inputPeso.value) || 0;
                inputPeso.value = actual + 2.5;
                actualizarVistaCalculadoraDiscos();
            }
        });
    }
}
