import { APP } from './state.js';
import { obtenerEjerciciosCustom } from './storage.js';

// Fallback mínimo por si falla el fetch (los 3 básicos + algunos accesorios)
export const EJERCICIOS_FALLBACK = [
    {
        id: 'sq_low_bar',
        nombre: 'Sentadilla Barra Baja (Low Bar)',
        categoria: 'squat',
        musculosPrincipales: ['glúteos', 'isquiotibiales', 'cuádriceps'],
        musculosSecundarios: ['erectores espinales', 'core'],
        equipamiento: 'barra',
        esBasico: true,
        notas: 'Barra apoyada sobre deltoides posteriores. Variante más común en competición.'
    },
    {
        id: 'sq_high_bar',
        nombre: 'Sentadilla Barra Alta (High Bar)',
        categoria: 'squat',
        musculosPrincipales: ['cuádriceps', 'glúteos'],
        musculosSecundarios: ['isquiotibiales', 'erectores espinales', 'core'],
        equipamiento: 'barra',
        esBasico: true,
        notas: 'Barra apoyada sobre trapecios superiores.'
    },
    {
        id: 'sq_pausa',
        nombre: 'Sentadilla con Pausa (Paused Squat)',
        categoria: 'squat',
        musculosPrincipales: ['cuádriceps', 'glúteos'],
        musculosSecundarios: ['isquiotibiales', 'erectores espinales', 'core'],
        equipamiento: 'barra',
        esBasico: false,
        notas: 'Pausa de 2-3 segundos en el punto más bajo.'
    },
    {
        id: 'bp_competicion',
        nombre: 'Press de Banca Competición (Pausa)',
        categoria: 'bench',
        musculosPrincipales: ['pectoral mayor', 'tríceps'],
        musculosSecundarios: ['deltoides anterior', 'dorsal ancho'],
        equipamiento: 'barra, banco plano',
        esBasico: true,
        notas: 'Barra desciende al pecho con pausa completa. Estándar IPF.'
    },
    {
        id: 'bp_tng',
        nombre: 'Press de Banca Touch and Go (TNG)',
        categoria: 'bench',
        musculosPrincipales: ['pectoral mayor', 'tríceps'],
        musculosSecundarios: ['deltoides anterior', 'dorsal ancho'],
        equipamiento: 'barra, banco plano',
        esBasico: true,
        notas: 'Sin pausa en el pecho: se toca y se empuja directamente.'
    },
    {
        id: 'bp_close_grip',
        nombre: 'Press de Banca Agarre Cerrado (Close Grip)',
        categoria: 'bench',
        musculosPrincipales: ['tríceps', 'pectoral mayor'],
        musculosSecundarios: ['deltoides anterior'],
        equipamiento: 'barra, banco plano',
        esBasico: false,
        notas: 'Mayor énfasis en tríceps. Excelente para lockout.'
    },
    {
        id: 'dl_convencional',
        nombre: 'Peso Muerto Convencional',
        categoria: 'deadlift',
        musculosPrincipales: ['erectores espinales', 'glúteos', 'isquiotibiales'],
        musculosSecundarios: ['cuádriceps', 'trapecios', 'antebrazos', 'core'],
        equipamiento: 'barra',
        esBasico: true,
        notas: 'Pies a la anchura de los hombros, manos por fuera.'
    },
    {
        id: 'dl_sumo',
        nombre: 'Peso Muerto Sumo',
        categoria: 'deadlift',
        musculosPrincipales: ['glúteos', 'cuádriceps', 'aductores'],
        musculosSecundarios: ['isquiotibiales', 'erectores espinales', 'trapecios'],
        equipamiento: 'barra',
        esBasico: true,
        notas: 'Piernas muy abiertas, manos entre las rodillas. Muy usado en competición.'
    },
    {
        id: 'dl_rdl',
        nombre: 'Peso Muerto Rumano (RDL)',
        categoria: 'deadlift',
        musculosPrincipales: ['isquiotibiales', 'glúteos'],
        musculosSecundarios: ['erectores espinales', 'core'],
        equipamiento: 'barra',
        esBasico: false,
        notas: 'Se baja la barra con piernas casi extendidas mediante hip hinge.'
    },
    {
        id: 'acc_prensa',
        nombre: 'Prensa de Piernas (Leg Press)',
        categoria: 'accesorio_pierna',
        musculosPrincipales: ['cuádriceps', 'glúteos'],
        musculosSecundarios: ['isquiotibiales'],
        equipamiento: 'máquina prensa',
        esBasico: false,
        notas: 'Excelente para acumular volumen de piernas sin estrés axial.'
    },
    {
        id: 'acc_dominadas',
        nombre: 'Dominadas (Pull-Ups)',
        categoria: 'accesorio_espalda',
        musculosPrincipales: ['dorsal ancho', 'redondo mayor'],
        musculosSecundarios: ['bíceps', 'romboides', 'core'],
        equipamiento: 'barra de dominadas',
        esBasico: false,
        notas: 'Ejercicio rey de espalda con peso corporal.'
    },
    {
        id: 'acc_press_militar',
        nombre: 'Press Militar (OHP)',
        categoria: 'accesorio_hombro',
        musculosPrincipales: ['deltoides anterior', 'deltoides medial'],
        musculosSecundarios: ['tríceps', 'trapecios', 'core'],
        equipamiento: 'barra',
        esBasico: false,
        notas: 'Press estricto de pie con barra sobre la cabeza.'
    }
];

export const CATEGORIAS_FALLBACK = [
    { id: 'squat', nombre: 'Sentadilla (Squat)', icono: 'SQ' },
    { id: 'bench', nombre: 'Press de Banca (Bench Press)', icono: 'BP' },
    { id: 'deadlift', nombre: 'Peso Muerto (Deadlift)', icono: 'DL' },
    { id: 'accesorio_pierna', nombre: 'Accesorios - Pierna', icono: 'LEG' },
    { id: 'accesorio_espalda', nombre: 'Accesorios - Espalda', icono: 'BACK' },
    { id: 'accesorio_pecho', nombre: 'Accesorios - Pecho', icono: 'CHEST' },
    { id: 'accesorio_hombro', nombre: 'Accesorios - Hombro', icono: 'SHLD' },
    { id: 'accesorio_brazo', nombre: 'Accesorios - Brazo', icono: 'ARM' },
    { id: 'accesorio_core', nombre: 'Accesorios - Core', icono: 'CORE' },
    { id: 'accesorio_gluteo', nombre: 'Accesorios - Glúteo', icono: 'GLUTE' }
];

/**
 * Carga el catálogo de ejercicios desde el JSON externo.
 * Si falla, usa el fallback mínimo.
 * Combina los ejercicios del JSON con los personalizados del usuario.
 */
export async function cargarCatalogoEjercicios() {
    let datosJSON = null;

    try {
        const respuesta = await fetch('data/ejercicios.json');
        if (!respuesta.ok) {
            throw new Error(`HTTP ${respuesta.status}`);
        }
        datosJSON = await respuesta.json();
        console.log(`[OK] Catálogo cargado: ${datosJSON.ejercicios.length} ejercicios`);
    } catch (error) {
        console.warn('[WARN] No se pudo cargar ejercicios.json, usando fallback:', error.message);
        datosJSON = {
            categorias: CATEGORIAS_FALLBACK,
            ejercicios: EJERCICIOS_FALLBACK
        };
    }

    // Guardar categorías
    APP.catalogoCategorias = datosJSON.categorias || CATEGORIAS_FALLBACK;

    // Combinar ejercicios del JSON con los personalizados del usuario
    const ejerciciosCustom = obtenerEjerciciosCustom();
    APP.catalogoEjercicios = [...datosJSON.ejercicios, ...ejerciciosCustom];

    console.log(`[DATA] Total ejercicios disponibles: ${APP.catalogoEjercicios.length} (${ejerciciosCustom.length} personalizados)`);
}

/**
 * Busca un ejercicio por su ID en el catálogo completo.
 * @param {string} id - ID del ejercicio
 * @returns {Object|null} Ejercicio encontrado o null
 */
export function buscarEjercicioPorId(id) {
    return APP.catalogoEjercicios.find(ej => ej.id === id) || null;
}

/**
 * Obtiene el icono de una categoría por su ID.
 * @param {string} categoriaId
 * @returns {string} Emoji icono
 */
export function obtenerIconoCategoria(categoriaId) {
    const cat = APP.catalogoCategorias.find(c => c.id === categoriaId);
    return cat ? cat.icono : 'ACC';
}

/**
 * Obtiene el nombre de una categoría por su ID.
 * @param {string} categoriaId
 * @returns {string}
 */
export function obtenerNombreCategoria(categoriaId) {
    const cat = APP.catalogoCategorias.find(c => c.id === categoriaId);
    return cat ? cat.nombre : categoriaId;
}
