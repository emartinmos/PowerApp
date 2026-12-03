import { sumar } from './a.js';

export function inicializar() {
    const obj = { sumar: 1 };
    document.addEventListener('click', () => {
        sumar(obj.sumar, 2);
    });
}
