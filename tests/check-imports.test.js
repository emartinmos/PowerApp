import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizar } from '../tools/check-imports.mjs';

const F = 'tests/fixtures/check-imports';
const reglas = (d) => analizar(`${F}/${d}`).map(h => `${h.regla}:${h.nombre}`);

test('ok: sin hallazgos', () => assert.deepEqual(reglas('ok'), []));
test('falta-import', () => assert.deepEqual(reglas('falta-import'), ['sin-importar:sumar']));
test('reasigna', () => assert.deepEqual(reglas('reasigna'), ['reasigna-import:contador']));
test('top-level', () => assert.deepEqual(reglas('top-level'), ['top-level:arrancar']));
