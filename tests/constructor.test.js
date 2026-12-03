import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generarNombreDuplicado } from '../js/constructor.js';

test('generarNombreDuplicado avanza semanas, copias numeradas y maneja vacío', () => {
    assert.equal(generarNombreDuplicado('Bloque A - Semana 1'), 'Bloque A - Semana 2');
    assert.equal(generarNombreDuplicado('Fuerza (Copia 2)'), 'Fuerza (Copia 3)');
    assert.equal(generarNombreDuplicado('Fuerza'), 'Fuerza (Copia)');
    assert.equal(generarNombreDuplicado(''), 'Plantilla (Copia)');
});
