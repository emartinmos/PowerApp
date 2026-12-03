import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    calcularE1RM,
    calcularPorcentaje1RM,
    calcularPuntosIPFGL,
    calcularPuntosDOTS,
    DISCOS_COMPETICION,
    calcularCargaDiscos,
} from '../js/formulas.js';

test('calcularE1RM coincide con la caracterización actual', () => {
    assert.equal(calcularE1RM(100, 5, 8), 123.5);
    assert.equal(calcularE1RM(200, 1, 10), 200);
    assert.equal(calcularE1RM(140, 3, 9.5), 156.5);
    assert.equal(calcularE1RM(0, 5, 8), 0);
    assert.equal(calcularE1RM(100, 5, undefined), 116.5);
});

test('calcularPuntosIPFGL coincide con la caracterización actual', () => {
    assert.ok(Math.abs(calcularPuntosIPFGL(600, 83, 'M') - 83.05595) < 1e-4);
    assert.ok(Math.abs(calcularPuntosIPFGL(400, 63, 'F') - 87.51327) < 1e-4);
    assert.equal(calcularPuntosIPFGL(0, 83, 'M'), 0);
});

test('calcularPuntosDOTS coincide con la caracterización actual', () => {
    assert.ok(Math.abs(calcularPuntosDOTS(600, 83, 'M') - 405.05243) < 1e-4);
    assert.ok(Math.abs(calcularPuntosDOTS(400, 63, 'F') - 430.20598) < 1e-4);
});

test('calcularPorcentaje1RM coincide con la caracterización actual', () => {
    assert.equal(calcularPorcentaje1RM(150, 200), 75);
    assert.equal(calcularPorcentaje1RM(100, 0), 0);
});

test('calcularCargaDiscos y DISCOS_COMPETICION coinciden con la caracterización actual', () => {
    assert.ok(Array.isArray(DISCOS_COMPETICION));
    const c = calcularCargaDiscos(142.5);
    assert.equal(c.porLado, 58.75);
    assert.deepEqual(c.discosPorLado.map(d => [d.peso, d.cantidad]), [[25, 2], [5, 1], [2.5, 1], [1.25, 1]]);
    assert.equal(calcularCargaDiscos(20).pesoTotalEfectivo, 25);
});
