/**
 * Inicializa los controles stepper (botones +/-) globalmente
 * mediante delegación de eventos en el document.
 * Funciona tanto para steppers estáticos del HTML como los
 * generados dinámicamente por JS.
 */
let _steppersInicializados = false;
export function inicializarSteppers() {
    if (_steppersInicializados) return;
    _steppersInicializados = true;

    document.addEventListener('click', (e) => {
        const boton = e.target.closest('.stepper-btn');
        if (!boton) return;

        const step = parseFloat(boton.dataset.step);
        if (isNaN(step)) return;

        let input = null;

        // Si el botón tiene data-target, buscar el input por ID
        if (boton.dataset.target) {
            input = document.getElementById(boton.dataset.target);
        }

        // Si no, buscar el input hermano dentro del mismo stepper
        if (!input) {
            const stepper = boton.closest('.stepper');
            if (stepper) {
                input = stepper.querySelector('input');
            }
        }

        if (!input) return;

        const valorActual = parseFloat(input.value) || 0;
        const min = parseFloat(input.min);
        const max = parseFloat(input.max);
        let nuevoValor = valorActual + step;

        // Respetar min/max si están definidos
        if (!isNaN(min) && nuevoValor < min) nuevoValor = min;
        if (!isNaN(max) && nuevoValor > max) nuevoValor = max;

        // Redondear para evitar errores de punto flotante
        nuevoValor = Math.round(nuevoValor * 100) / 100;

        input.value = nuevoValor;

        // Disparar evento 'input' para que otros listeners lo detecten
        input.dispatchEvent(new Event('input', { bubbles: true }));
    });
}
