/**
 * Genera un ID único basado en timestamp + random.
 */
export function generarId() {
    return Date.now().toString(36) + Math.random().toString(36).substring(2, 8);
}

/**
 * Escapa texto para interpolarlo de forma segura en plantillas HTML
 * (contenido y atributos entre comillas). Obligatorio para cualquier
 * dato introducido por el usuario o procedente de una importación.
 * @param {*} valor
 * @returns {string}
 */
export function escaparHTML(valor) {
    if (valor === null || valor === undefined) return '';
    return String(valor)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

/**
 * Normaliza cadenas para búsqueda insensible a acentos y mayúsculas.
 */
export function normalizarTexto(texto) {
    return (texto || '')
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
}

/**
 * Formatea una fecha ISO a un formato legible en español.
 * @param {string} fechaISO - Fecha en formato ISO
 * @returns {Object} { dia, mes, diaSemana, completa }
 */
export function formatearFecha(fechaISO) {
    const fecha = new Date(fechaISO);
    const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
    const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];
    const mesesLargo = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];

    return {
        dia: fecha.getDate(),
        mes: meses[fecha.getMonth()],
        mesLargo: mesesLargo[fecha.getMonth()],
        diaSemana: dias[fecha.getDay()],
        anio: fecha.getFullYear(),
        completa: `${dias[fecha.getDay()]} ${fecha.getDate()} de ${mesesLargo[fecha.getMonth()]} ${fecha.getFullYear()}`,
        corta: `${fecha.getDate()} ${meses[fecha.getMonth()]} ${fecha.getFullYear()}`
    };
}

/**
 * Obtiene la fecha actual formateada.
 * @returns {string} Fecha legible
 */
export function fechaHoy() {
    return formatearFecha(new Date().toISOString()).completa;
}

/**
 * Formatea segundos a formato MM:SS.
 */
export function formatearMinutosSegundos(totalSegundos) {
    const minutos = Math.floor(totalSegundos / 60);
    const segundos = totalSegundos % 60;
    return `${minutos}:${segundos < 10 ? '0' : ''}${segundos}`;
}
