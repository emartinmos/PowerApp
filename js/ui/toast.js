let toastTimeout = null;

/**
 * Muestra un toast/notificación temporal.
 * @param {string} mensaje - Texto a mostrar
 * @param {number} duracion - Milisegundos (por defecto 2500)
 */
export function mostrarToast(mensaje, duracion = 2500) {
    const toast = document.getElementById('toast');
    const toastMensaje = document.getElementById('toast-mensaje');
    if (!toast || !toastMensaje) return;

    // Limpiar toast anterior
    if (toastTimeout) {
        clearTimeout(toastTimeout);
        toast.classList.remove('saliendo');
    }

    toastMensaje.textContent = mensaje;
    toast.classList.remove('oculto', 'saliendo');

    toastTimeout = setTimeout(() => {
        toast.classList.add('saliendo');
        setTimeout(() => {
            toast.classList.add('oculto');
            toast.classList.remove('saliendo');
        }, 250); // Duración de la animación toastOut
    }, duracion);
}
