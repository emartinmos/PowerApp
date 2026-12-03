import { APP } from './state.js';
import { LS_KEYS } from './storage.js';
import { formatearMinutosSegundos } from './utils.js';
import { mostrarToast } from './ui/toast.js';

let audioCtxGlobal = null;

/**
 * Obtiene o crea la instancia global de AudioContext, asegurando su reanudación.
 * @returns {AudioContext|null}
 */
export function obtenerAudioContext() {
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
export function desbloquearAudioContext() {
    obtenerAudioContext();
}

/**
 * Comprueba si el sonido del cronómetro está activo según localStorage.
 * @returns {boolean}
 */
export function cronometroSonidoHabilitado() {
    return localStorage.getItem(LS_KEYS.CRONO_SONIDO) !== 'false';
}

/**
 * Alterna el estado de silencio/sonido del cronómetro flotante.
 */
export function alternarSonidoCronometro() {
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
export function actualizarBotonSonidoCronometro() {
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
export function emitirAlertaAcusticaFinDescanso() {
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
export const emitirBipFinDescanso = emitirAlertaAcusticaFinDescanso;

let wakeLockSentinel = null;

/**
 * Solicita el bloqueo de pantalla encendida (Screen Wake Lock API)
 * para evitar que el dispositivo suspenda la pantalla durante el entrenamiento activo.
 */
export async function solicitarWakeLock() {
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
export async function liberarWakeLock() {
    if (wakeLockSentinel) {
        try {
            await wakeLockSentinel.release();
        } catch (e) {
            // Manejo silencioso
        }
        wakeLockSentinel = null;
    }
}

/**
 * Actualiza el texto y la barra de progreso del cronómetro en pantalla.
 */
export function actualizarVistaCronometro() {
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
export function tickCronometro() {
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
export function iniciarCronometro(segundos = null) {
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
export function alternarPausaCronometro() {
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
export function reiniciarCronometro() {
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
export function cerrarCronometro() {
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
 * Inicializa todos los eventos del cronómetro flotante y la reactivación del Wake Lock.
 */
let _cronometroInicializado = false;
export function inicializarCronometro() {
    if (_cronometroInicializado) return;
    _cronometroInicializado = true;

    // Reactivar automáticamente el Wake Lock al regresar si hay entrenamiento en marcha
    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
            if (APP.entrenamientoActivo && APP.entrenamientoActivo.rutinaId) {
                solicitarWakeLock();
            }
        }
    });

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
