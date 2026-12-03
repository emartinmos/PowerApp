import { APP } from '../state.js';

/**
 * Muestra el modal de confirmación con un texto y un callback.
 * @param {string} texto - Pregunta a mostrar
 * @param {Function} onConfirmar - Función a ejecutar si el usuario acepta
 * @param {string} textoBoton - Texto del botón de acción (por defecto "Eliminar")
 * @param {string} claseBoton - Clase de estilo para el botón (por defecto "btn-danger")
 */
export function mostrarConfirmacion(texto, onConfirmar, textoBoton = 'Eliminar', claseBoton = 'btn-danger') {
    const modal = document.getElementById('modal-confirmar');
    const textoEl = document.getElementById('texto-confirmar');
    const btnAceptar = document.getElementById('btn-aceptar-confirmar');

    if (!modal || !textoEl || !btnAceptar) return;

    textoEl.textContent = texto;
    btnAceptar.textContent = textoBoton;
    btnAceptar.className = `btn ${claseBoton}`;
    APP.confirmarCallback = onConfirmar;
    modal.classList.add('activo');
}

/**
 * Inicializa los botones del modal de confirmación.
 */
let _modalConfirmarInicializado = false;
export function inicializarModalConfirmar() {
    if (_modalConfirmarInicializado) return;
    _modalConfirmarInicializado = true;

    const btnCancelar = document.getElementById('btn-cancelar-confirmar');
    const btnAceptar = document.getElementById('btn-aceptar-confirmar');
    const modal = document.getElementById('modal-confirmar');

    if (btnCancelar) {
        btnCancelar.addEventListener('click', () => {
            if (modal) modal.classList.remove('activo');
            APP.confirmarCallback = null;
        });
    }

    if (btnAceptar) {
        btnAceptar.addEventListener('click', () => {
            if (typeof APP.confirmarCallback === 'function') {
                APP.confirmarCallback();
            }
            if (modal) modal.classList.remove('activo');
            APP.confirmarCallback = null;
        });
    }
}
