import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

function extraerAssetsSW() {
    const contenido = fs.readFileSync('sw.js', 'utf8');
    const match = contenido.match(/const\s+ASSETS\s*=\s*\[([\s\S]*?)\];/);
    assert.ok(match, 'No se encontró el array ASSETS en sw.js');
    const rutas = [];
    const reCadena = /['"]([^'"]+)['"]/g;
    let m;
    while ((m = reCadena.exec(match[1])) !== null) {
        rutas.push(m[1]);
    }
    return rutas;
}

function listarModulosJS() {
    return fs
        .readdirSync('js', { recursive: true, withFileTypes: true })
        .filter((e) => e.isFile() && e.name.endsWith('.js'))
        .map((e) => {
            const rel = path.relative('js', path.join(e.parentPath || 'js', e.name)).replace(/\\/g, '/');
            return `./js/${rel}`;
        })
        .sort();
}

test('sw.js ASSETS incluye todos los módulos en js/ y no incluye ./js/app.js', () => {
    const assets = extraerAssetsSW();
    const modulos = listarModulosJS();

    assert.ok(!assets.includes('./js/app.js'), 'ASSETS no debe contener ./js/app.js');

    for (const mod of modulos) {
        assert.ok(assets.includes(mod), `Falta ${mod} en ASSETS de sw.js`);
    }
});
