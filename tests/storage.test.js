import { test } from 'node:test';
import assert from 'node:assert/strict';

class FakeStorage {
    constructor() {
        this._datos = new Map();
    }
    get length() {
        return this._datos.size;
    }
    getItem(k) {
        return this._datos.has(k) ? this._datos.get(k) : null;
    }
    setItem(k, v) {
        this._datos.set(String(k), String(v));
    }
    removeItem(k) {
        this._datos.delete(k);
    }
    key(i) {
        return Array.from(this._datos.keys())[i] ?? null;
    }
    clear() {
        this._datos.clear();
    }
}

globalThis.localStorage = new FakeStorage();
// Stub mínimo mientras storage.js importa mostrarToast desde app.js (se salda en Task 5).
if (typeof globalThis.document === 'undefined') {
    globalThis.document = { readyState: 'loading', addEventListener() {} };
}
if (typeof globalThis.window === 'undefined') {
    globalThis.window = { addEventListener() {} };
}

const {
    LS_KEYS,
    guardarRutinas,
    obtenerRutinas,
    obtenerHistorial,
    obtenerSexoAtleta,
} = await import('../js/storage.js');

test('storage guarda y recupera rutinas, tolera JSON roto y expone defaults', () => {
    guardarRutinas([{ id: 'r1', nombre: 'A' }]);
    assert.deepEqual(obtenerRutinas(), [{ id: 'r1', nombre: 'A' }]);
    localStorage.setItem(LS_KEYS.HISTORIAL, '{roto');
    assert.deepEqual(obtenerHistorial(), []);
    assert.equal(LS_KEYS.RUTINAS, 'pl_rutinas');
    assert.equal(obtenerSexoAtleta(), 'M');
});
