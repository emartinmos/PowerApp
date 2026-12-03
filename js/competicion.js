import {
    LS_KEYS,
    leerLocalStorage,
    guardarLocalStorage,
    obtenerMarcas1RM,
    obtenerPesoAtleta,
    guardarPesoAtleta,
    obtenerSexoAtleta,
    guardarSexoAtleta,
} from './storage.js';
import { calcularPuntosIPFGL, calcularPuntosDOTS } from './formulas.js';
import { mostrarToast } from './ui/toast.js';
import { mostrarConfirmacion } from './ui/confirmar.js';

const MEET_DAY_DEFECTO = {
    pesoCorporal: 83.0,
    sexo: 'M',
    intentos: {
        squat: [
            { peso: 0, estado: 'pendiente' },
            { peso: 0, estado: 'pendiente' },
            { peso: 0, estado: 'pendiente' }
        ],
        bench: [
            { peso: 0, estado: 'pendiente' },
            { peso: 0, estado: 'pendiente' },
            { peso: 0, estado: 'pendiente' }
        ],
        deadlift: [
            { peso: 0, estado: 'pendiente' },
            { peso: 0, estado: 'pendiente' },
            { peso: 0, estado: 'pendiente' }
        ]
    }
};

function obtenerDatosCompeticion() {
    const guardado = leerLocalStorage(LS_KEYS.COMPETICION, null);
    if (!guardado || !guardado.intentos) {
        const porDefecto = JSON.parse(JSON.stringify(MEET_DAY_DEFECTO));
        porDefecto.pesoCorporal = obtenerPesoAtleta();
        porDefecto.sexo = obtenerSexoAtleta();
        return porDefecto;
    }
    return guardado;
}

function guardarDatosCompeticion(datos) {
    guardarLocalStorage(LS_KEYS.COMPETICION, datos);
}

export function renderizarMeetDay() {
    const vista = document.getElementById('vista-competicion');
    if (!vista) return;

    const datos = obtenerDatosCompeticion();

    // Sincronizar inputs de perfil
    const inputBW = document.getElementById('input-meet-peso-corporal');
    const selectSexo = document.getElementById('select-meet-sexo');
    if (inputBW && document.activeElement !== inputBW) {
        inputBW.value = datos.pesoCorporal || 83.0;
    }
    if (selectSexo) {
        selectSexo.value = datos.sexo || 'M';
    }

    const movimientos = ['squat', 'bench', 'deadlift'];
    let mejoresValidos = { squat: 0, bench: 0, deadlift: 0 };

    movimientos.forEach(mov => {
        const intentos = datos.intentos[mov] || [];
        let maxValido = 0;

        intentos.forEach((intento, idx) => {
            const card = document.getElementById(`card-intento-${mov}-${idx}`);
            if (card) {
                const inputPeso = card.querySelector('.input-intento-peso');
                const btnEstado = card.querySelector('.btn-estado-intento');
                const luces = card.querySelectorAll('.luz-arbitro');

                if (inputPeso && document.activeElement !== inputPeso) {
                    inputPeso.value = intento.peso || 0;
                }

                // Resetear clases
                card.classList.remove('valido', 'nulo');
                luces.forEach(l => l.classList.remove('valido', 'nulo'));
                btnEstado.classList.remove('estado-valido', 'estado-nulo', 'estado-pendiente');

                if (intento.estado === 'valido') {
                    card.classList.add('valido');
                    luces.forEach(l => l.classList.add('valido'));
                    btnEstado.classList.add('estado-valido');
                    btnEstado.textContent = '3 BLANCAS (VÁLIDO)';
                    if (intento.peso > maxValido) {
                        maxValido = intento.peso;
                    }
                } else if (intento.estado === 'nulo') {
                    card.classList.add('nulo');
                    luces.forEach(l => l.classList.add('nulo'));
                    btnEstado.classList.add('estado-nulo');
                    btnEstado.textContent = 'NULO';
                } else {
                    btnEstado.classList.add('estado-pendiente');
                    btnEstado.textContent = 'PENDIENTE';
                }
            }
        });

        mejoresValidos[mov] = maxValido;

        // Actualizar MEJOR en cabecera del movimiento
        const elMejor = document.getElementById(`meet-mejor-${mov}`);
        if (elMejor) {
            elMejor.textContent = `MEJOR: ${maxValido > 0 ? maxValido.toFixed(1) : '0.0'} KG`;
        }
    });

    // Totales y subtotales
    const totalOficial = mejoresValidos.squat + mejoresValidos.bench + mejoresValidos.deadlift;
    const elTotal = document.getElementById('meet-total-oficial');
    const elSubSQ = document.getElementById('meet-subtotal-squat');
    const elSubBP = document.getElementById('meet-subtotal-bench');
    const elSubDL = document.getElementById('meet-subtotal-deadlift');

    if (elTotal) {
        elTotal.innerHTML = `${totalOficial > 0 ? totalOficial.toFixed(1) : '0.0'} <span class="metrica-unidad">KG</span>`;
    }
    if (elSubSQ) elSubSQ.textContent = mejoresValidos.squat;
    if (elSubBP) elSubBP.textContent = mejoresValidos.bench;
    if (elSubDL) elSubDL.textContent = mejoresValidos.deadlift;

    // IPF GL & DOTS
    const bw = parseFloat(datos.pesoCorporal) || 83.0;
    const sexo = datos.sexo || 'M';
    const elIpf = document.getElementById('meet-puntos-ipf');
    const elDots = document.getElementById('meet-puntos-dots');

    if (totalOficial > 0 && bw > 0) {
        const ipf = calcularPuntosIPFGL(totalOficial, bw, sexo);
        const dots = calcularPuntosDOTS(totalOficial, bw, sexo);
        if (elIpf) elIpf.textContent = ipf > 0 ? (Math.round(ipf * 100) / 100).toFixed(2) : '--';
        if (elDots) elDots.textContent = dots > 0 ? (Math.round(dots * 100) / 100).toFixed(2) : '--';
    } else {
        if (elIpf) elIpf.textContent = '--';
        if (elDots) elDots.textContent = '--';
    }
}

function alternarEstadoIntento(mov, intentoIndex) {
    const datos = obtenerDatosCompeticion();
    if (!datos.intentos[mov] || !datos.intentos[mov][intentoIndex]) return;

    const actual = datos.intentos[mov][intentoIndex].estado;
    let nuevoEstado = 'pendiente';
    if (actual === 'pendiente') {
        nuevoEstado = 'valido';
    } else if (actual === 'valido') {
        nuevoEstado = 'nulo';
    } else {
        nuevoEstado = 'pendiente';
    }

    datos.intentos[mov][intentoIndex].estado = nuevoEstado;
    guardarDatosCompeticion(datos);
    renderizarMeetDay();
}

function precargarIntentosMeetDesde1RM() {
    const marcas = obtenerMarcas1RM();
    const datos = obtenerDatosCompeticion();

    const basicos = ['squat', 'bench', 'deadlift'];
    let cargados = 0;

    basicos.forEach(mov => {
        const rm = Math.max(marcas[mov]?.pr || 0, marcas[mov]?.e1rm || 0);
        if (rm > 0) {
            cargados++;
            // 1º Intento: 91%
            const p1 = Math.max(20, Math.round((rm * 0.91) / 2.5) * 2.5);
            // 2º Intento: 96%
            const p2 = Math.max(20, Math.round((rm * 0.96) / 2.5) * 2.5);
            // 3º Intento: 100%
            const p3 = Math.max(20, Math.round(rm / 2.5) * 2.5);

            datos.intentos[mov] = [
                { peso: p1, estado: 'pendiente' },
                { peso: p2, estado: 'pendiente' },
                { peso: p3, estado: 'pendiente' }
            ];
        }
    });

    if (cargados === 0) {
        mostrarToast('SIN MARCAS DE 1RM PARA CARGAR');
        return;
    }

    guardarDatosCompeticion(datos);
    renderizarMeetDay();
    mostrarToast('INTENTOS PROYECTADOS DESDE 1RM');
}

function resetearCompeticion() {
    mostrarConfirmacion('¿Deseas reiniciar todos los intentos de competición a 0 kg?', () => {
        const datos = JSON.parse(JSON.stringify(MEET_DAY_DEFECTO));
        datos.pesoCorporal = obtenerPesoAtleta();
        datos.sexo = obtenerSexoAtleta();
        guardarDatosCompeticion(datos);
        renderizarMeetDay();
        mostrarToast('TARIMA REINICIADA');
    }, 'REINICIAR');
}

let _competicionInicializada = false;
export function inicializarCompeticion() {
    if (_competicionInicializada) return;
    _competicionInicializada = true;

    const vista = document.getElementById('vista-competicion');
    if (!vista) return;

    // 1. Acciones de cabecera
    const btnCargar1RM = document.getElementById('btn-meet-cargar-1rm');
    const btnReset = document.getElementById('btn-meet-resetear');
    if (btnCargar1RM) btnCargar1RM.addEventListener('click', precargarIntentosMeetDesde1RM);
    if (btnReset) btnReset.addEventListener('click', resetearCompeticion);

    // 2. Perfil atleta (BW y Sexo)
    const inputBW = document.getElementById('input-meet-peso-corporal');
    const selectSexo = document.getElementById('select-meet-sexo');

    if (inputBW) {
        inputBW.addEventListener('input', () => {
            const val = parseFloat(inputBW.value);
            if (!isNaN(val) && val > 0) {
                const datos = obtenerDatosCompeticion();
                datos.pesoCorporal = val;
                guardarDatosCompeticion(datos);
                guardarPesoAtleta(val);
                renderizarMeetDay();
            }
        });
    }

    if (selectSexo) {
        selectSexo.addEventListener('change', () => {
            const val = selectSexo.value;
            const datos = obtenerDatosCompeticion();
            datos.sexo = val;
            guardarDatosCompeticion(datos);
            guardarSexoAtleta(val);
            renderizarMeetDay();
        });
    }

    // 3. Delegación de eventos en las tarjetas de intentos
    vista.addEventListener('click', (e) => {
        // Botón estado de intento (ciclo pendiente -> válido -> nulo)
        const btnEstado = e.target.closest('.btn-estado-intento');
        if (btnEstado) {
            const mov = btnEstado.dataset.mov;
            const idx = parseInt(btnEstado.dataset.intento, 10);
            if (mov && !isNaN(idx)) {
                alternarEstadoIntento(mov, idx);
            }
            return;
        }

        // Stepper botones +/-
        const btnStep = e.target.closest('.btn-meet-step');
        if (btnStep) {
            const mov = btnStep.dataset.mov;
            const idx = parseInt(btnStep.dataset.intento, 10);
            const delta = parseFloat(btnStep.dataset.delta) || 2.5;

            const datos = obtenerDatosCompeticion();
            if (datos.intentos[mov] && datos.intentos[mov][idx]) {
                const actual = parseFloat(datos.intentos[mov][idx].peso) || 0;
                const nuevo = Math.max(0, Math.round((actual + delta) * 10) / 10);
                datos.intentos[mov][idx].peso = nuevo;
                guardarDatosCompeticion(datos);
                renderizarMeetDay();
            }
            return;
        }
    });

    // 4. Input manual de peso en intento
    vista.addEventListener('input', (e) => {
        if (e.target.classList.contains('input-intento-peso')) {
            const mov = e.target.dataset.mov;
            const idx = parseInt(e.target.dataset.intento, 10);
            const valor = parseFloat(e.target.value) || 0;

            const datos = obtenerDatosCompeticion();
            if (datos.intentos[mov] && datos.intentos[mov][idx]) {
                datos.intentos[mov][idx].peso = valor;
                guardarDatosCompeticion(datos);
                renderizarMeetDay();
            }
        }
    });
}
