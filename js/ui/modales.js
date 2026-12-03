import { APP } from '../state.js';

/**
 * Cierra cualquier modal al pulsar en el fondo oscuro exterior.
 */
export function inicializarCierreModalesBackdrop() {
    document.querySelectorAll('.modal').forEach(modal => {
        modal.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.classList.remove('activo');
                if (modal.id === 'modal-confirmar') {
                    APP.confirmarCallback = null;
                }
                if (modal.id === 'modal-detalle-sesion') {
                    APP.sesionSeleccionadaId = null;
                }
                if (modal.id === 'modal-editar-sesion') {
                    APP.sesionEnEdicion = null;
                }
            }
        });
    });
}
