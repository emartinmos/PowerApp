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

const { validarBackup } = await import('../js/backup.js');

test('validarBackup acepta copias válidas y rechaza formatos o datos inválidos', () => {
    const ok = { formato: 'powerapp-backup', version: 1, datos: { pl_rutinas: '[]' } };
    assert.equal(validarBackup(ok), null);
    assert.equal(validarBackup({ ...ok, formato: 'x' }), 'El archivo no es una copia de seguridad válida');
    assert.equal(validarBackup({ ...ok, version: 2 }), 'Copia creada con una versión más reciente de la app');
    assert.equal(validarBackup({ ...ok, datos: { evil: '1' } }), 'La copia de seguridad contiene datos no reconocidos');
    assert.equal(validarBackup({ ...ok, datos: { pl_historial: '{}' } }), 'La copia de seguridad está dañada');
    assert.equal(validarBackup({ ...ok, datos: { pl_rutinas: '{roto' } }), 'La copia de seguridad está dañada');
});
