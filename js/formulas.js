/**
 * Calcula el 1RM estimado (e1RM) a partir de peso, repeticiones y RPE
 * utilizando la fórmula de Epley combinada con Reps en Recámara (RIR).
 * @param {number} peso - Peso movido en kg
 * @param {number} reps - Repeticiones completadas
 * @param {number} rpe - Índice de esfuerzo percibido (5-10)
 * @returns {number} e1RM redondeado al múltiplo más cercano de 0.5 kg
 */
export function calcularE1RM(peso, reps, rpe) {
    if (!peso || peso <= 0 || !reps || reps <= 0) return 0;
    const rpeVal = Math.min(10, Math.max(5, parseFloat(rpe) || 10));

    // Si es 1 repetición a RPE 10 exacto, el e1RM es la carga levantada
    if (reps === 1 && rpeVal === 10) return Math.round(peso * 2) / 2;

    const repsEnRecamara = Math.max(0, 10 - rpeVal);
    const repsTotalesPotenciales = reps + repsEnRecamara;
    const e1rm = peso * (1 + repsTotalesPotenciales / 30);
    return Math.round(e1rm * 2) / 2; // Múltiplo de 0.5 kg
}

/**
 * Calcula el porcentaje de un peso respecto al 1RM (evitando divisiones por cero).
 * @param {number} peso - Peso en kg
 * @param {number} rm - 1RM en kg
 * @returns {number} Porcentaje (0-100+)
 */
export function calcularPorcentaje1RM(peso, rm) {
    if (!rm || rm <= 0) return 0;
    return Math.round((peso / rm) * 1000) / 10;
}

/**
 * Calcula IPF GL Points (Fórmula oficial IPF Classic 3-Lift).
 * @param {number} total - Total de powerlifting en kg
 * @param {number} bw - Peso corporal en kg
 * @param {'M'|'F'} sexo - Sexo biológico del atleta
 * @returns {number} Puntos IPF GL
 */
export function calcularPuntosIPFGL(total, bw, sexo = 'M') {
    if (!total || total <= 0 || !bw || bw <= 0) return 0;
    const esMasculino = sexo === 'M';
    const a = esMasculino ? 1199.72839 : 610.32796;
    const b = esMasculino ? 1025.18162 : 1045.59282;
    const c = esMasculino ? 0.00921 : 0.03048;

    const denom = a - b * Math.exp(-c * bw);
    if (denom <= 0) return 0;
    return (total / denom) * 100;
}

/**
 * Calcula puntos de la fórmula DOTS.
 * @param {number} total - Total en kg
 * @param {number} bw - Peso corporal en kg
 * @param {'M'|'F'} sexo - Sexo biológico ('M' o 'F')
 * @returns {number} Puntos DOTS
 */
export function calcularPuntosDOTS(total, bw, sexo = 'M') {
    if (!total || total <= 0 || !bw || bw <= 0) return 0;
    const esMasculino = sexo === 'M';
    const a = esMasculino ? -0.0000010930 : -0.0000010706;
    const b = esMasculino ? 0.0007391293 : 0.0005158568;
    const c = esMasculino ? -0.1918759221 : -0.1126655495;
    const d = esMasculino ? 24.0900756 : 13.6175032;
    const e = esMasculino ? -307.75076 : -57.96288;

    const denom = a * Math.pow(bw, 4) + b * Math.pow(bw, 3) + c * Math.pow(bw, 2) + d * bw + e;
    if (denom <= 0) return 0;
    return total * (500 / denom);
}

export const DISCOS_COMPETICION = [
    { peso: 25, clase: 'd25', color: '#E50914', texto: '25' },
    { peso: 20, clase: 'd20', color: '#1D4ED8', texto: '20' },
    { peso: 15, clase: 'd15', color: '#EAB308', texto: '15' },
    { peso: 10, clase: 'd10', color: '#15803D', texto: '10' },
    { peso: 5, clase: 'd5', color: '#F5F5F5', texto: '5' },
    { peso: 2.5, clase: 'd2_5', color: '#212121', texto: '2.5' },
    { peso: 1.25, clase: 'd1_25', color: '#737373', texto: '1.25' },
    { peso: 0.5, clase: 'd0_5', color: '#525252', texto: '0.5' },
    { peso: 0.25, clase: 'd0_25', color: '#383838', texto: '0.25' }
];

/**
 * Calcula el desglose voraz de discos para UN LADO de la barra.
 * @param {number} pesoObjetivo
 * @param {number} pesoBarra
 * @param {number} pesoCollarines
 * @returns {Object} { porLado, pesoBase, pesoTotalEfectivo, discosPorLado: Array }
 */
export function calcularCargaDiscos(pesoObjetivo, pesoBarra = 20, pesoCollarines = 5) {
    const pesoBase = pesoBarra + pesoCollarines;
    const pesoExcedente = Math.max(0, pesoObjetivo - pesoBase);
    let porLado = pesoExcedente / 2;
    let resto = porLado;

    const discosPorLado = [];
    DISCOS_COMPETICION.forEach(d => {
        const count = Math.floor(resto / d.peso);
        if (count > 0) {
            discosPorLado.push({
                ...d,
                cantidad: count
            });
            resto = Math.round((resto - count * d.peso) * 1000) / 1000;
        }
    });

    const sumaDiscosPorLado = discosPorLado.reduce((acc, cur) => acc + (cur.peso * cur.cantidad), 0);
    const pesoTotalEfectivo = pesoBase + (sumaDiscosPorLado * 2);

    return {
        pesoObjetivo,
        pesoBase,
        porLado: Math.round(sumaDiscosPorLado * 100) / 100,
        pesoTotalEfectivo: Math.round(pesoTotalEfectivo * 100) / 100,
        discosPorLado
    };
}
