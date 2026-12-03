import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
    generarId,
    escaparHTML,
    normalizarTexto,
    formatearFecha,
    fechaHoy,
    formatearMinutosSegundos,
} from '../js/utils.js';

test('escaparHTML escapa caracteres especiales y acepta null', () => {
    assert.equal(escaparHTML(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
    assert.equal(escaparHTML(null), '');
});

test('normalizarTexto elimina acentos y pasa a minúsculas', () => {
    assert.equal(normalizarTexto('Sentadilla Búlgara'), 'sentadilla bulgara');
});

test('generarId genera un identificador alfanumérico suficientemente largo', () => {
    assert.match(generarId(), /^[a-z0-9]{10,}$/);
});

test('formatearFecha, fechaHoy y formatearMinutosSegundos están exportados', () => {
    assert.equal(typeof formatearFecha, 'function');
    assert.equal(typeof fechaHoy, 'function');
    assert.equal(typeof formatearMinutosSegundos, 'function');
});
