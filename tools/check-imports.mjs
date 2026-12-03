import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const PALABRAS_PRE_REGEX = new Set([
    'return', 'case', 'throw', 'in', 'of', 'typeof', 'void', 'delete', 'await', 'else', 'do', 'yield',
]);

function esInicioRegex(codigo, i) {
    let j = i - 1;
    while (j >= 0 && /\s/.test(codigo[j])) j--;
    if (j < 0) return true;
    const prev = codigo[j];
    if ('([,;=!&|?:~+-*%^<>{}'.includes(prev)) return true;
    if (/[A-Za-z0-9_$]/.test(prev)) {
        let k = j;
        while (k >= 0 && /[A-Za-z0-9_$]/.test(codigo[k])) k--;
        const palabra = codigo.slice(k + 1, j + 1);
        return PALABRAS_PRE_REGEX.has(palabra);
    }
    return false;
}

// Preserva los saltos de linea para que los numeros de linea no se desplacen.
function escanearCodigo(src, enmascararStrings) {
    let out = '';
    const n = src.length;
    let i = 0;
    const pilaTemplates = [];

    const espacio = (ch) => (ch === '\n' ? '\n' : ' ');

    while (i < n) {
        const ch = src[i];
        const next = src[i + 1];

        if (ch === '/' && next === '/') {
            while (i < n && src[i] !== '\n') {
                out += ' ';
                i++;
            }
            continue;
        }

        if (ch === '/' && next === '*') {
            out += '  ';
            i += 2;
            while (i < n && !(src[i] === '*' && src[i + 1] === '/')) {
                out += espacio(src[i]);
                i++;
            }
            if (i < n) {
                out += '  ';
                i += 2;
            }
            continue;
        }

        if (ch === "'" || ch === '"') {
            const quote = ch;
            out += enmascararStrings ? quote : quote;
            i++;
            while (i < n && src[i] !== quote) {
                if (src[i] === '\\' && i + 1 < n) {
                    out += enmascararStrings ? ' ' + espacio(src[i + 1]) : src[i] + src[i + 1];
                    i += 2;
                } else {
                    out += enmascararStrings ? espacio(src[i]) : src[i];
                    i++;
                }
            }
            if (i < n) {
                out += quote;
                i++;
            }
            continue;
        }

        if (ch === '`') {
            out += '`';
            i++;
            pilaTemplates.push(0);
            while (i < n && pilaTemplates.length > 0) {
                const c = src[i];
                if (c === '\\' && i + 1 < n) {
                    out += enmascararStrings ? ' ' + espacio(src[i + 1]) : c + src[i + 1];
                    i += 2;
                } else if (c === '`') {
                    out += '`';
                    i++;
                    pilaTemplates.pop();
                    break;
                } else if (c === '$' && src[i + 1] === '{') {
                    out += '${';
                    i += 2;
                    pilaTemplates[pilaTemplates.length - 1] = 1;
                    break;
                } else {
                    out += enmascararStrings ? espacio(c) : c;
                    i++;
                }
            }
            continue;
        }

        if (pilaTemplates.length > 0 && pilaTemplates[pilaTemplates.length - 1] > 0) {
            if (ch === '{') {
                pilaTemplates[pilaTemplates.length - 1]++;
                out += ch;
                i++;
                continue;
            }
            if (ch === '}') {
                pilaTemplates[pilaTemplates.length - 1]--;
                out += ch;
                i++;
                if (pilaTemplates[pilaTemplates.length - 1] === 0) {
                    while (i < n) {
                        const c = src[i];
                        if (c === '\\' && i + 1 < n) {
                            out += enmascararStrings ? ' ' + espacio(src[i + 1]) : c + src[i + 1];
                            i += 2;
                        } else if (c === '`') {
                            out += '`';
                            i++;
                            pilaTemplates.pop();
                            break;
                        } else if (c === '$' && src[i + 1] === '{') {
                            out += '${';
                            i += 2;
                            pilaTemplates[pilaTemplates.length - 1] = 1;
                            break;
                        } else {
                            out += enmascararStrings ? espacio(c) : c;
                            i++;
                        }
                    }
                }
                continue;
            }
        }

        if (ch === '/' && esInicioRegex(src, i)) {
            out += '/';
            i++;
            let enClase = false;
            while (i < n && src[i] !== '\n') {
                const c = src[i];
                if (c === '\\' && i + 1 < n) {
                    out += enmascararStrings ? '  ' : c + src[i + 1];
                    i += 2;
                } else if (c === '[') {
                    enClase = true;
                    out += enmascararStrings ? ' ' : c;
                    i++;
                } else if (c === ']') {
                    enClase = false;
                    out += enmascararStrings ? ' ' : c;
                    i++;
                } else if (c === '/' && !enClase) {
                    out += '/';
                    i++;
                    break;
                } else {
                    out += enmascararStrings ? ' ' : c;
                    i++;
                }
            }
            continue;
        }

        out += ch;
        i++;
    }

    return out;
}

function listarArchivosJS(dirAbs) {
    const entradas = fs.readdirSync(dirAbs, { recursive: true, withFileTypes: true });
    return entradas
        .filter((e) => e.isFile() && e.name.endsWith('.js'))
        .map((e) => path.join(e.parentPath || dirAbs, e.name))
        .sort();
}

function numeroDeLinea(texto, indice) {
    let linea = 1;
    for (let i = 0; i < indice; i++) {
        if (texto[i] === '\n') linea++;
    }
    return linea;
}

function extraerImports(sinComentarios) {
    const imports = [];
    const re = /^import\s*\{([\s\S]*?)\}\s*from\s*['"]([^'"]+)['"]\s*;?/gm;
    let m;
    while ((m = re.exec(sinComentarios)) !== null) {
        const linea = numeroDeLinea(sinComentarios, m.index);
        const destino = m[2];
        const nombres = m[1]
            .split(',')
            .map((parte) => parte.trim())
            .filter(Boolean)
            .map((parte) => {
                const partesAs = parte.split(/\s+as\s+/);
                const exportado = partesAs[0].trim();
                const local = (partesAs[1] || partesAs[0]).trim();
                return { exportado, local };
            });
        imports.push({
            linea,
            destino,
            nombres,
            inicio: m.index,
            fin: m.index + m[0].length,
        });
    }
    return imports;
}

function parsearArchivo(rutaAbs, dirAbs) {
    const raw = fs.readFileSync(rutaAbs, 'utf8').replace(/\r\n/g, '\n');
    const sinComentarios = escanearCodigo(raw, false);
    const enmascarado = escanearCodigo(raw, true);
    const lineasSinCom = sinComentarios.split('\n');
    const lineasEnmasc = enmascarado.split('\n');
    const archivo = path.relative(dirAbs, rutaAbs).replace(/\\/g, '/');

    const declaraciones = new Set();
    const exportsSet = new Set();
    const reDecl = /^(export\s+)?(?:(?:async\s+)?function\s+([A-Za-z_$][\w$]*)|(?:const|let|var|class)\s+([A-Za-z_$][\w$]*))/;

    let profundidad = 0;
    for (let idx = 0; idx < lineasEnmasc.length; idx++) {
        const linea = lineasEnmasc[idx];
        if (profundidad === 0) {
            const m = reDecl.exec(linea);
            if (m) {
                const nombre = m[2] || m[3];
                declaraciones.add(nombre);
                if (m[1]) exportsSet.add(nombre);
            }
        }
        for (const ch of linea) {
            if (ch === '{' || ch === '(' || ch === '[') profundidad++;
            else if (ch === '}' || ch === ')' || ch === ']') profundidad = Math.max(0, profundidad - 1);
        }
    }

    const reExportLista = /^export\s*\{([^}]+)\}/gm;
    let mx;
    while ((mx = reExportLista.exec(sinComentarios)) !== null) {
        for (const parte of mx[1].split(',').map((s) => s.trim()).filter(Boolean)) {
            const partesAs = parte.split(/\s+as\s+/);
            exportsSet.add((partesAs[1] || partesAs[0]).trim());
        }
    }

    const imports = extraerImports(sinComentarios);
    const importadosLocales = new Set();
    for (const imp of imports) {
        for (const { local } of imp.nombres) {
            importadosLocales.add(local);
        }
    }

    return {
        rutaAbs,
        archivo,
        sinComentarios,
        enmascarado,
        lineasSinCom,
        lineasEnmasc,
        declaraciones,
        exports: exportsSet,
        imports,
        importadosLocales,
    };
}

function esClaveObjeto(linea, inicio, fin) {
    const despues = linea.slice(fin).match(/^\s*:(?!:)/);
    if (!despues) return false;
    const antes = linea.slice(0, inicio);
    if (/\?[^:]*$/.test(antes)) return false;
    return /(?:^|[{,]\s*)$/.test(antes);
}

export function analizar(dir) {
    const dirAbs = path.resolve(dir);
    const rutas = listarArchivosJS(dirAbs);
    const modulos = rutas.map((r) => parsearArchivo(r, dirAbs));
    const porRuta = new Map(modulos.map((m) => [m.rutaAbs, m]));

    const simbolosGlobales = new Map();
    for (const mod of modulos) {
        for (const nombre of mod.declaraciones) {
            if (!simbolosGlobales.has(nombre)) simbolosGlobales.set(nombre, new Set());
            simbolosGlobales.get(nombre).add(mod.rutaAbs);
        }
    }

    const hallazgos = [];

    for (const mod of modulos) {
        const lineasImport = new Set();
        for (const imp of mod.imports) {
            const lineaFin = numeroDeLinea(mod.sinComentarios, imp.fin - 1);
            for (let l = imp.linea; l <= lineaFin; l++) lineasImport.add(l);

            const destinoAbs = path.resolve(path.dirname(mod.rutaAbs), imp.destino);
            if (path.basename(destinoAbs) === 'app.js') {
                hallazgos.push({
                    nivel: 'WARN',
                    regla: 'deuda',
                    archivo: mod.archivo,
                    linea: imp.linea,
                    nombre: imp.destino,
                });
            }

            const destinoMod = porRuta.get(destinoAbs);
            for (const { exportado } of imp.nombres) {
                if (!destinoMod || !destinoMod.exports.has(exportado)) {
                    hallazgos.push({
                        nivel: 'ERROR',
                        regla: 'import-inexistente',
                        archivo: mod.archivo,
                        linea: imp.linea,
                        nombre: exportado,
                    });
                }
            }
        }

        const faltantesReportados = new Set();
        const reIdent = /\b[A-Za-z_$][\w$]*\b/g;

        for (let idx = 0; idx < mod.lineasEnmasc.length; idx++) {
            const numLinea = idx + 1;
            if (lineasImport.has(numLinea)) continue;
            const linea = mod.lineasEnmasc[idx];

            reIdent.lastIndex = 0;
            let m;
            while ((m = reIdent.exec(linea)) !== null) {
                const nombre = m[0];
                const inicio = m.index;
                const fin = inicio + nombre.length;
                if (inicio > 0 && linea[inicio - 1] === '.') continue;
                if (esClaveObjeto(linea, inicio, fin)) continue;

                const duenos = simbolosGlobales.get(nombre);
                if (!duenos) continue;
                if (mod.declaraciones.has(nombre) || mod.importadosLocales.has(nombre)) continue;
                if (faltantesReportados.has(nombre)) continue;

                faltantesReportados.add(nombre);
                hallazgos.push({
                    nivel: 'ERROR',
                    regla: 'sin-importar',
                    archivo: mod.archivo,
                    linea: numLinea,
                    nombre,
                });
            }

            for (const nombre of mod.importadosLocales) {
                const esc = nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                const rePost = new RegExp(
                    `(?<![.\\w$])${esc}\\s*(?:\\+\\+|--|(?:[+\\-*/%&|^]|\\*\\*|\\?\\?|\\|\\||&&)?=(?![=>]))`
                );
                const rePre = new RegExp(`(?:\\+\\+|--)\\s*${esc}(?![\\w$])`);
                if (rePost.test(linea) || rePre.test(linea)) {
                    hallazgos.push({
                        nivel: 'ERROR',
                        regla: 'reasigna-import',
                        archivo: mod.archivo,
                        linea: numLinea,
                        nombre,
                    });
                }
            }
        }

        if (path.basename(mod.archivo) !== 'main.js') {
            let profundidad = 0;
            const rePermitidoTopLevel =
                /^(?:(?:export\s+)?(?:async\s+)?function\b|(?:export\s+)?(?:const|let|var|class)\b|import\b|export\b|[}\])][;,]?\s*$|\}\s*from\b)/;

            for (let idx = 0; idx < mod.lineasEnmasc.length; idx++) {
                const numLinea = idx + 1;
                const linea = mod.lineasEnmasc[idx];
                const esCol0 = linea.length > 0 && !/^\s/.test(linea);

                if (profundidad === 0 && esCol0 && !lineasImport.has(numLinea)) {
                    const lineaCruda = mod.lineasSinCom[idx];
                    if (!rePermitidoTopLevel.test(linea) && !/^['"]use strict['"];?\s*$/.test(lineaCruda)) {
                        const token = linea.match(/^([A-Za-z_$][\w$]*)/)?.[1] || linea.trim().slice(0, 30);
                        hallazgos.push({
                            nivel: 'WARN',
                            regla: 'top-level',
                            archivo: mod.archivo,
                            linea: numLinea,
                            nombre: token,
                        });
                    }
                }

                for (const ch of linea) {
                    if (ch === '{' || ch === '(' || ch === '[') profundidad++;
                    else if (ch === '}' || ch === ')' || ch === ']') profundidad = Math.max(0, profundidad - 1);
                }
            }
        }
    }

    return hallazgos;
}

const esEjecucionDirecta =
    process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (esEjecucionDirecta) {
    const dir = process.argv[2] || 'js';
    const hallazgos = analizar(dir);
    for (const h of hallazgos) {
        console.log(`${h.nivel} ${h.regla} ${h.archivo}:${h.linea} ${h.nombre}`);
    }
    if (hallazgos.some((h) => h.nivel === 'ERROR')) {
        process.exit(1);
    }
}
