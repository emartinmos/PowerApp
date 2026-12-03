import { mostrarToast } from './ui/toast.js';

export const LS_KEYS = {
    RUTINAS: 'pl_rutinas',
    HISTORIAL: 'pl_historial',
    EJERCICIOS_CUSTOM: 'pl_ejercicios_custom',
    MARCAS_1RM: 'pl_marcas_1rm',
    CRONO_SONIDO: 'pl_crono_sonido',
    COMPETICION: 'pl_meet_day',
    APP_MODE: 'pl_app_mode'
};

// Valores iniciales limpios para las marcas 1RM (iniciadas estrictamente en 0 kg)
const MARCAS_1RM_DEFECTO = {
    squat: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null },
    bench: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null },
    deadlift: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null }
};

/**
 * Lee un valor de localStorage y lo parsea como JSON.
 * Si no existe o hay error de parseo, devuelve el valorDefecto.
 */
export function leerLocalStorage(clave, valorDefecto) {
    try {
        const datos = localStorage.getItem(clave);
        if (datos === null) {
            return valorDefecto;
        }
        return JSON.parse(datos);
    } catch (error) {
        console.warn(`Error leyendo localStorage[${clave}]:`, error);
        return valorDefecto;
    }
}

/**
 * Guarda un valor en localStorage serializado como JSON.
 */
export function guardarLocalStorage(clave, valor) {
    try {
        localStorage.setItem(clave, JSON.stringify(valor));
    } catch (error) {
        console.error(`Error guardando en localStorage[${clave}]:`, error);
        mostrarToast('Error al guardar datos');
    }
}

/**
 * Obtiene las rutinas guardadas.
 * @returns {Array} Array de objetos rutina
 */
export function obtenerRutinas() {
    return leerLocalStorage(LS_KEYS.RUTINAS, []);
}

/**
 * Guarda el array completo de rutinas.
 */
export function guardarRutinas(rutinas) {
    guardarLocalStorage(LS_KEYS.RUTINAS, rutinas);
}

/**
 * Obtiene el historial de sesiones completadas.
 * @returns {Array} Array de sesiones
 */
export function obtenerHistorial() {
    return leerLocalStorage(LS_KEYS.HISTORIAL, []);
}

/**
 * Guarda el historial completo.
 */
export function guardarHistorial(historial) {
    guardarLocalStorage(LS_KEYS.HISTORIAL, historial);
}

/**
 * Obtiene los ejercicios personalizados del usuario.
 * @returns {Array} Array de ejercicios custom
 */
export function obtenerEjerciciosCustom() {
    return leerLocalStorage(LS_KEYS.EJERCICIOS_CUSTOM, []);
}

/**
 * Guarda los ejercicios personalizados.
 */
export function guardarEjerciciosCustom(ejercicios) {
    guardarLocalStorage(LS_KEYS.EJERCICIOS_CUSTOM, ejercicios);
}

/**
 * Normaliza el objeto de marcas 1RM garantizando su esquema dual (PR y e1RM).
 */
export function normalizarMarcas1RM(marcasRaw) {
    const base = {
        squat: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null },
        bench: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null },
        deadlift: { pr: 0, e1rm: 0, fechaPR: null, fechaE1RM: null }
    };
    if (!marcasRaw || typeof marcasRaw !== 'object') return base;

    ['squat', 'bench', 'deadlift'].forEach(k => {
        if (typeof marcasRaw[k] === 'number') {
            base[k].pr = marcasRaw[k] || 0;
            base[k].e1rm = marcasRaw[k] || 0;
        } else if (marcasRaw[k] && typeof marcasRaw[k] === 'object') {
            base[k].pr = parseFloat(marcasRaw[k].pr) || 0;
            base[k].e1rm = parseFloat(marcasRaw[k].e1rm) || 0;
            base[k].fechaPR = marcasRaw[k].fechaPR || null;
            base[k].fechaE1RM = marcasRaw[k].fechaE1RM || null;
        }
    });
    return base;
}

/**
 * Obtiene las marcas 1RM del usuario normalizadas en 0 si no existen.
 * @returns {Object} { squat: { pr, e1rm, fechaPR, fechaE1RM }, ... }
 */
export function obtenerMarcas1RM() {
    const raw = leerLocalStorage(LS_KEYS.MARCAS_1RM, null);
    return normalizarMarcas1RM(raw);
}

/**
 * Devuelve el valor numérico representativo de 1RM para un movimiento.
 */
export function obtenerRMNumero(marcas, tipo) {
    if (!marcas || !marcas[tipo]) return 0;
    if (typeof marcas[tipo] === 'number') return marcas[tipo];
    return Math.max(marcas[tipo].pr || 0, marcas[tipo].e1rm || 0);
}

/**
 * Guarda las marcas 1RM.
 */
export function guardarMarcas1RM(marcas) {
    guardarLocalStorage(LS_KEYS.MARCAS_1RM, marcas);
}

export const STORAGE_ATLETA_PESO = 'pl_atleta_peso';
export const STORAGE_ATLETA_SEXO = 'pl_atleta_sexo';

export function obtenerPesoAtleta() {
    const val = localStorage.getItem(STORAGE_ATLETA_PESO);
    return val ? parseFloat(val) : 83;
}

export function guardarPesoAtleta(peso) {
    localStorage.setItem(STORAGE_ATLETA_PESO, peso);
}

export function obtenerSexoAtleta() {
    return localStorage.getItem(STORAGE_ATLETA_SEXO) || 'M';
}

export function guardarSexoAtleta(sexo) {
    localStorage.setItem(STORAGE_ATLETA_SEXO, sexo);
}
