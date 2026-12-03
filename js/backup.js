import { APP_VERSION } from './changelog.js';
import { LS_KEYS } from './storage.js';
import { formatearFecha } from './utils.js';
import { mostrarToast } from './ui/toast.js';
import { mostrarConfirmacion } from './ui/confirmar.js';

const BACKUP_FORMATO = 'powerapp-backup';
const BACKUP_VERSION = 1;
const BACKUP_PREFIJO_CLAVES = 'pl_';
const BACKUP_TAMANO_MAX = 10 * 1024 * 1024; // 10 MB
const BACKUP_CLAVES_ARRAY = [LS_KEYS.RUTINAS, LS_KEYS.HISTORIAL, LS_KEYS.EJERCICIOS_CUSTOM];

/**
 * Devuelve todas las claves de localStorage que pertenecen a la app.
 */
function obtenerClavesBackup() {
    const claves = [];
    for (let i = 0; i < localStorage.length; i++) {
        const clave = localStorage.key(i);
        if (clave && clave.startsWith(BACKUP_PREFIJO_CLAVES)) claves.push(clave);
    }
    return claves;
}

/**
 * Genera un archivo JSON con todos los datos de la app y lo comparte
 * (Web Share API en móvil) o lo descarga directamente.
 */
export async function exportarDatos() {
    const datos = {};
    obtenerClavesBackup().forEach((clave) => {
        datos[clave] = localStorage.getItem(clave);
    });

    const backup = {
        formato: BACKUP_FORMATO,
        version: BACKUP_VERSION,
        appVersion: APP_VERSION,
        fecha: new Date().toISOString(),
        datos
    };

    const nombreArchivo = `powerapp-backup-${new Date().toISOString().slice(0, 10)}.json`;
    const contenido = JSON.stringify(backup, null, 2);

    // Móvil (iOS/Android): hoja de compartir nativa para guardar en Archivos, Drive, etc.
    try {
        const archivo = new File([contenido], nombreArchivo, { type: 'application/json' });
        if (navigator.canShare && navigator.canShare({ files: [archivo] })) {
            await navigator.share({ files: [archivo], title: 'Copia de seguridad PowerApp' });
            mostrarToast('Copia de seguridad exportada');
            return;
        }
    } catch (error) {
        if (error && error.name === 'AbortError') return; // El usuario canceló
        console.warn('Web Share no disponible, se usa descarga directa:', error);
    }

    const blob = new Blob([contenido], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const enlace = document.createElement('a');
    enlace.href = url;
    enlace.download = nombreArchivo;
    document.body.appendChild(enlace);
    enlace.click();
    enlace.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    mostrarToast('Copia de seguridad exportada');
}

/**
 * Valida la estructura de un objeto de copia de seguridad.
 * @returns {string|null} Mensaje de error o null si es válido
 */
export function validarBackup(backup) {
    if (!backup || typeof backup !== 'object' || backup.formato !== BACKUP_FORMATO) {
        return 'El archivo no es una copia de seguridad válida';
    }
    if (typeof backup.version !== 'number' || backup.version > BACKUP_VERSION) {
        return 'Copia creada con una versión más reciente de la app';
    }
    if (!backup.datos || typeof backup.datos !== 'object' || Array.isArray(backup.datos)) {
        return 'La copia de seguridad no contiene datos';
    }

    for (const [clave, valor] of Object.entries(backup.datos)) {
        if (!clave.startsWith(BACKUP_PREFIJO_CLAVES) || typeof valor !== 'string') {
            return 'La copia de seguridad contiene datos no reconocidos';
        }
        if (BACKUP_CLAVES_ARRAY.includes(clave)) {
            let parseado;
            try {
                parseado = JSON.parse(valor);
            } catch (e) {
                return 'La copia de seguridad está dañada';
            }
            if (!Array.isArray(parseado)) return 'La copia de seguridad está dañada';
        }
    }
    return null;
}

/**
 * Sustituye todos los datos de la app por los de la copia.
 * Si falla la escritura, restaura el estado anterior.
 */
function aplicarBackup(backup) {
    const clavesActuales = obtenerClavesBackup();
    const snapshot = {};
    clavesActuales.forEach((clave) => { snapshot[clave] = localStorage.getItem(clave); });

    try {
        clavesActuales.forEach((clave) => localStorage.removeItem(clave));
        Object.entries(backup.datos).forEach(([clave, valor]) => localStorage.setItem(clave, valor));
    } catch (error) {
        console.error('Error importando copia de seguridad, restaurando datos previos:', error);
        obtenerClavesBackup().forEach((clave) => localStorage.removeItem(clave));
        Object.entries(snapshot).forEach(([clave, valor]) => localStorage.setItem(clave, valor));
        mostrarToast('Error al importar: datos anteriores restaurados');
        return;
    }

    mostrarToast('Datos importados correctamente');
    setTimeout(() => window.location.reload(), 800);
}

/**
 * Lee el archivo seleccionado, lo valida y pide confirmación antes de importar.
 */
async function importarDatosDesdeArchivo(archivo) {
    if (!archivo) return;
    if (archivo.size > BACKUP_TAMANO_MAX) {
        mostrarToast('El archivo es demasiado grande');
        return;
    }

    let backup;
    try {
        backup = JSON.parse(await archivo.text());
    } catch (error) {
        mostrarToast('No se pudo leer el archivo');
        return;
    }

    const errorValidacion = validarBackup(backup);
    if (errorValidacion) {
        mostrarToast(errorValidacion);
        return;
    }

    const datos = backup.datos;
    const contar = (clave) => {
        try { return (JSON.parse(datos[clave] || '[]') || []).length; } catch (e) { return 0; }
    };
    const fecha = backup.fecha ? formatearFecha(backup.fecha) : 'fecha desconocida';
    const texto = `Se reemplazarán TODOS tus datos actuales por la copia del ${fecha} ` +
        `(${contar(LS_KEYS.RUTINAS)} plantillas, ${contar(LS_KEYS.HISTORIAL)} sesiones). Esta acción no se puede deshacer.`;

    mostrarConfirmacion(texto, () => aplicarBackup(backup), 'Importar', 'btn-primary');
}

export function inicializarBackup() {
    const btnExportar = document.getElementById('btn-exportar-datos');
    const btnImportar = document.getElementById('btn-importar-datos');
    const inputArchivo = document.getElementById('input-importar-datos');

    if (btnExportar) btnExportar.addEventListener('click', exportarDatos);
    if (btnImportar && inputArchivo) {
        btnImportar.addEventListener('click', () => inputArchivo.click());
        inputArchivo.addEventListener('change', () => {
            const archivo = inputArchivo.files && inputArchivo.files[0];
            inputArchivo.value = ''; // Permite volver a seleccionar el mismo archivo
            importarDatosDesdeArchivo(archivo);
        });
    }
}
