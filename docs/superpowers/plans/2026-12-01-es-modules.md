# Migración de `js/app.js` a ES Modules — Plan de implementación

> **Estado:** Completado e integrado en `main` (`v1.9.0`, commit `fcbcb0b`).

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Dividir el monolito `js/app.js` (~5.700 líneas, 140 funciones) en módulos ES nativos con una responsabilidad cada uno, sin cambiar el comportamiento de la app.

**Architecture:** Extracción incremental de abajo arriba. `app.js` pasa primero a cargarse como `type="module"` y después va soltando secciones a módulos nuevos, empezando por los que no tocan el DOM. Al final queda un `js/main.js` como único punto de entrada, que llama a los `inicializarX()` de cada módulo. Cada tarea deja la app funcionando.

**Tech Stack:** Vanilla JS (ES2020+, `import`/`export` nativos), Node 24 solo para herramientas de desarrollo (`node:test`, `node:http`, `node:child_process`), Chrome headless para el smoke test.

**Spec:** Conversación del 01/12/2026 y `PROPUESTAS_MEJORAS.md` §2.2.

## Global Constraints

- Sin dependencias externas: solo módulos integrados de Node; no se crea `package.json`.
- **Mover, no reescribir:** el cuerpo de las funciones se copia tal cual. Solo se añaden `export`/`import`. Cualquier cambio de comportamiento queda fuera de este plan.
- Los módulos no ejecutan nada al cargarse, salvo declarar `const`/`let`/`function`. Los listeners y el arranque se hacen en `inicializarX()`, llamadas desde `app.js` (más tarde `main.js`).
- Los módulos hoja (`utils`, `formulas`, `storage`, `catalogo`, `state`) nunca importan de módulos de interfaz.
- Imports relativos con extensión explícita: `import { x } from './utils.js';`.
- Todo el trabajo va en la rama `refactor/es-modules`. Nada se sube a `main` hasta la Task 9.
- `APP_VERSION`, `NOTAS_DE_PARCHE` y `CACHE_NAME` no se tocan hasta la Task 9, y solo con confirmación del usuario (CLAUDE.md §4).
- Ningún cambio visual: no se toca el CSS ni el marcado de la UI.
- Verificación de cada tarea: `node --test "tests/**/*.test.js"`, `node tools/check-imports.mjs js` y `node tools/smoke.mjs` en verde, más los puntos de la checklist manual que indique la tarea.

**Checklist manual** (Chrome a 393 px de ancho o el iPhone, contra `node tools/serve.mjs`):
- **M1:** crear, editar y duplicar una plantilla.
- **M2:** iniciar un entrenamiento, registrar series, usar el cronómetro (con sonido) y abrir el historial de cargas de un ejercicio.
- **M3:** finalizar el entrenamiento; la sesión aparece en el historial y se actualiza el 1RM.
- **M4:** abrir el detalle de la sesión, editarla (notas y tags) y eliminarla.
- **M5:** tabla 1RM, coeficientes IPF GL/DOTS, calculadora de porcentajes y calculadora de discos.
- **M6:** competición (intentos, precargar desde 1RM, resetear).
- **M7:** gráfica de evolución.
- **M8:** exportar e importar la copia de seguridad.
- **M9:** notas de parche, cambio de modo Powerlifting/Gimnasio e instalación PWA (modal de iOS).
- **M10:** recargar sin conexión (DevTools → Offline).

## Review Focus

1. **Una función que solo se usa en un handler y no se ha importado** solo da `ReferenceError` al pulsar el botón, no al cargar. Lo detecta `check-imports` (regla `sin-importar`). Test: fixture `falta-import` (Task 1).
2. **Reasignar un `let` importado** (p. ej. `toastTimeout`, `categoriaFiltroModal`) lanza `TypeError` al ejecutarse. Lo detecta la regla `reasigna-import` (Task 1). Si aparece, la variable se queda privada en su módulo o pasa a ser una propiedad de `APP`.
3. **Código que no funciona en modo estricto** (asignar una variable sin declarar, `this` suelto) se rompe al pasar a `type="module"`. Lo cubren la Task 2 (smoke + checklist completa) y el test de que se ha completado `initApp`.
4. **Sentencias de nivel superior** que `app.js` ejecutaba al cargar se pierden o cambian de orden. Lo detecta la regla `top-level` (aviso), que debe quedar a cero en todos los módulos salvo `main.js` (Task 1 y Task 8).
5. **Usuarios con el SW antiguo en caché** recibirían una mezcla de `app.js` viejo y módulos nuevos. `ASSETS` debe listar todos los archivos de `js/` (test `sw-assets`, Task 8) y `CACHE_NAME` debe cambiar en la release (Task 9).

---

## Estructura de archivos final

| Archivo | Contenido (por nombre, origen en `app.js` @ `de5bc70`) |
|---|---|
| `js/main.js` | `initApp`, registro del SW y arranque (`readyState`). Absorbe `inicializarParte3` |
| `js/changelog.js` | `APP_VERSION`, `STORAGE_VERSION_LEIDA`, `NOTAS_DE_PARCHE`, `renderizarNotasParche`, `verificarNuevasVersionesChangelog`, `abrirModalChangelog`, `cerrarModalChangelog`, `inicializarChangelog` |
| `js/state.js` | `APP`, `CHIPS_TECNICOS_DISPONIBLES` |
| `js/utils.js` | `generarId`, `escaparHTML`, `normalizarTexto`, `formatearFecha`, `fechaHoy`, `formatearMinutosSegundos` |
| `js/formulas.js` | `calcularE1RM`, `calcularPorcentaje1RM`, `calcularPuntosIPFGL`, `calcularPuntosDOTS`, `DISCOS_COMPETICION`, `calcularCargaDiscos` |
| `js/storage.js` | `LS_KEYS`, `leerLocalStorage`, `guardarLocalStorage`, `obtener/guardarRutinas`, `obtener/guardarHistorial`, `obtener/guardarEjerciciosCustom`, `normalizarMarcas1RM`, `obtener/guardarMarcas1RM`, `obtenerRMNumero`, `STORAGE_ATLETA_PESO`, `STORAGE_ATLETA_SEXO`, `obtener/guardarPesoAtleta`, `obtener/guardarSexoAtleta` |
| `js/catalogo.js` | `EJERCICIOS_FALLBACK`, `CATEGORIAS_FALLBACK`, `cargarCatalogoEjercicios`, `buscarEjercicioPorId`, `obtenerIconoCategoria`, `obtenerNombreCategoria` |
| `js/backup.js` | Sección 2b completa |
| `js/ui/toast.js` | `mostrarToast` (+ su `let toastTimeout` privado) |
| `js/ui/confirmar.js` | `mostrarConfirmacion`, `inicializarModalConfirmar` |
| `js/ui/navegacion.js` | `VISTAS_NAV`, `TODAS_LAS_VISTAS`, `navegarA`, `actualizarNavActivo`, `inicializarNavegacion`, `inicializarTabs` |
| `js/ui/steppers.js` | `inicializarSteppers` |
| `js/ui/modales.js` | `inicializarCierreModalesBackdrop` |
| `js/marcas.js` | `calcularYActualizar1RM`, `recalcularTodosLos1RM`, `renderizar1RM`, `obtenerTipo1RM`, `actualizarTabla1RM`, `actualizarCoeficientesCompeticion`, `inicializar1RM` |
| `js/calc-discos.js` | `actualizarVistaCalculadoraDiscos`, `abrir/cerrarModalCalculadoraDiscos`, `inicializarCalculadoraDiscos` |
| `js/competicion.js` | Sección 15 completa |
| `js/evolucion.js` | Sección 16 completa |
| `js/modo-app.js` | `toggleAppMode`, `applyAppMode`, `actualizarModoUI`, `inicializarModoApp` |
| `js/pwa.js` | Sección 17 salvo el registro del SW (`esDispositivoIOS` … `inicializarInstalacionPWA`) |
| `js/constructor.js` | `renderizarRutinasConstructor`, `generarNombreDuplicado`, `duplicarRutina`, `abrirEditorRutina`, toda la Parte 2 (con sus `let` de filtro), `inicializarConstructor`, `inicializarDelegacionRutinasConstructor` |
| `js/cronometro.js` | Audio (`obtenerAudioContext` … `emitirAlertaAcusticaFinDescanso`), Wake Lock, `actualizarVistaCronometro` … `inicializarCronometro` |
| `js/entrenamiento.js` | `renderizarRutinasEntrenar`, `iniciarEntrenamiento`, `actualizarBadgesResumenSerie`, `obtenerPesoInicialSugerido` … `guardarSesionEnHistorial`, `inicializarDelegacionRutinasEntrenar` |
| `js/historial.js` | `renderizarHistorial`, `abrirDetalleSesion`, `inicializarModalDetalleSesion` … `inicializarModalEditarSesion`, `inicializarDelegacionHistorial` |
| `tools/serve.mjs`, `tools/check-imports.mjs`, `tools/smoke.mjs` | Herramientas de desarrollo |
| `tests/*.test.js`, `tests/fixtures/` | Tests de `node:test` |
| `.vercelignore` | `tests/`, `tools/`, `docs/` |

**Imports temporales desde `app.js`:** si un módulo extraído necesita una función que aún vive en `app.js`, `app.js` la marca con `export` y el módulo la importa de `'../app.js'` o `'./app.js'`. `check-imports` lo muestra como `deuda`. Al terminar la Task 8 debe quedar a cero, porque `app.js` desaparece.

---

### Task 1: Herramientas de verificación

**Files:**
- Create: `tools/serve.mjs`, `tools/check-imports.mjs`, `tools/smoke.mjs`, `.vercelignore`
- Create: `tests/check-imports.test.js`, `tests/fixtures/check-imports/{ok,falta-import,reasigna,top-level}/*.js`
- Modify: `js/app.js` (final de `initApp`: añadir `document.documentElement.dataset.appListo = '1';`)

**Interfaces:**
- Produces: `node tools/serve.mjs [puerto=8080]` sirve la raíz del proyecto con los MIME correctos (`.js` → `text/javascript`).
- Produces: `node tools/check-imports.mjs <dir>`. Imprime una línea por hallazgo (`ERROR|WARN <regla> <archivo>:<línea> <nombre>`), sale con 1 si hay algún `ERROR` y exporta `analizar(dir) → Array<{nivel, regla, archivo, linea, nombre}>`.
- Produces: `node tools/smoke.mjs`. Levanta `serve` en un puerto libre y carga `/` en Chrome headless (`CHROME_PATH`, por defecto `C:/Program Files/Google/Chrome/Application/chrome.exe`) con `--headless=new --enable-logging=stderr --v=0 --virtual-time-budget=8000 --dump-dom`. Falla si en stderr aparece `Uncaught|SyntaxError|ReferenceError|TypeError` o si el DOM volcado no contiene `data-app-listo="1"`. Si todo va bien imprime `SMOKE OK`.

Reglas de `check-imports`. Antes de analizar se quitan los comentarios `//` y `/* */`. Las declaraciones de nivel superior se detectan con `^(export )?(async )?function N`, `^(export )?(const|let|class) N`; los imports, con `import { … } from '…'`.
- `sin-importar` (ERROR): un identificador `\bN\b` que no va precedido de `.`, está declarado arriba del todo en otro módulo y no está declarado ni importado en este.
- `import-inexistente` (ERROR): se importa un nombre que el módulo de destino no exporta.
- `reasigna-import` (ERROR): `N =` (sin `==`/`=>`), `N++`, `N--` o `N +=` sobre un nombre importado.
- `top-level` (WARN): una línea en la columna 0 que no es declaración, `import`/`export`, comentario, `}`/`];`/`};` ni línea vacía. Se ignora en `main.js`.
- `deuda` (WARN): un import cuyo destino es `app.js`.

- [x] **Step 1:** Crear la rama: `git checkout -b refactor/es-modules`.
- [x] **Step 2: Escribir el test que falla**, `tests/check-imports.test.js`:

```js
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analizar } from '../tools/check-imports.mjs';
const F = 'tests/fixtures/check-imports';
const reglas = (d) => analizar(`${F}/${d}`).map(h => `${h.regla}:${h.nombre}`);

test('ok: sin hallazgos', () => assert.deepEqual(reglas('ok'), []));
test('falta-import', () => assert.deepEqual(reglas('falta-import'), ['sin-importar:sumar']));
test('reasigna', () => assert.deepEqual(reglas('reasigna'), ['reasigna-import:contador']));
test('top-level', () => assert.deepEqual(reglas('top-level'), ['top-level:arrancar']));
```

Fixtures: `a.js` exporta `sumar` y `let contador`. En `ok/b.js`, `sumar` se importa y se usa dentro de un handler y `.sumar` aparece como propiedad. En `falta-import/b.js`, `sumar()` se llama dentro de un `addEventListener` sin importarla. En `reasigna/b.js`, se importa `contador` y se hace `contador = 1`. En `top-level/b.js` hay una línea `arrancar();` en la columna 0.
- [x] **Step 3:** Ejecutar `node --test "tests/**/*.test.js"` → FAIL (no existe el módulo `check-imports.mjs`).
- [x] **Step 4:** Implementar `tools/check-imports.mjs`, `tools/serve.mjs` y `tools/smoke.mjs` con las interfaces de arriba. Añadir la línea `dataset.appListo` a `initApp`. Crear `.vercelignore`.
- [x] **Step 5:** Ejecutar `node --test "tests/**/*.test.js"` → PASS (4 tests).
- [x] **Step 6:** Ejecutar `node tools/smoke.mjs` → `SMOKE OK`. Después añadir temporalmente `throw new Error('smoke')` al final de `initApp`, ejecutar de nuevo (→ FAIL que muestra la línea `Uncaught Error: smoke`) y quitarlo.
- [x] **Step 7:** Commit: `chore: herramientas de verificación para la migración a ES Modules`.

### Task 2: Cargar `app.js` como módulo

**Files:** Modify: `index.html` (`<script src="js/app.js">` → `<script type="module" src="js/app.js">`).

- [x] **Step 1:** Cambiar la etiqueta `<script>`.
- [x] **Step 2:** `node tools/smoke.mjs` → `SMOKE OK`. Si falla por modo estricto, corregir solo esa línea (declarar la variable) y anotarlo en el mensaje del commit.
- [x] **Step 3:** `node tools/check-imports.mjs js` → anotar los avisos `top-level` de `app.js`. Esa es la lista de sentencias que en la Task 8 deben acabar en `main.js`.
- [x] **Step 4:** Checklist manual M1–M10 completa (el modo estricto afecta a todo).
- [x] **Step 5:** Commit: `refactor: cargar app.js como ES module`.

### Task 3: Módulos puros (`utils.js`, `formulas.js`)

**Files:** Create: `js/utils.js`, `js/formulas.js`, `tests/utils.test.js`, `tests/formulas.test.js`. Modify: `js/app.js` (borrar las funciones movidas y añadir los `import`).

**Interfaces — Produces:** las exportaciones de la tabla, con firmas idénticas a las actuales (p. ej. `calcularCargaDiscos(pesoObjetivo, pesoBarra = 20, pesoCollarines = 5) → {pesoObjetivo, pesoBase, porLado, pesoTotalEfectivo, discosPorLado[]}`).

- [x] **Step 1: Tests de caracterización.** Los valores salen del código actual, medidos el 01/12/2026:

```js
// tests/formulas.test.js
assert.equal(calcularE1RM(100, 5, 8), 123.5);
assert.equal(calcularE1RM(200, 1, 10), 200);
assert.equal(calcularE1RM(140, 3, 9.5), 156.5);
assert.equal(calcularE1RM(0, 5, 8), 0);
assert.equal(calcularE1RM(100, 5, undefined), 116.5);
assert.ok(Math.abs(calcularPuntosIPFGL(600, 83, 'M') - 83.05595) < 1e-4);
assert.ok(Math.abs(calcularPuntosIPFGL(400, 63, 'F') - 87.51327) < 1e-4);
assert.equal(calcularPuntosIPFGL(0, 83, 'M'), 0);
assert.ok(Math.abs(calcularPuntosDOTS(600, 83, 'M') - 405.05243) < 1e-4);
assert.ok(Math.abs(calcularPuntosDOTS(400, 63, 'F') - 430.20598) < 1e-4);
assert.equal(calcularPorcentaje1RM(150, 200), 75);
assert.equal(calcularPorcentaje1RM(100, 0), 0);
const c = calcularCargaDiscos(142.5);
assert.equal(c.porLado, 58.75);
assert.deepEqual(c.discosPorLado.map(d => [d.peso, d.cantidad]), [[25, 2], [5, 1], [2.5, 1], [1.25, 1]]);
assert.equal(calcularCargaDiscos(20).pesoTotalEfectivo, 25);

// tests/utils.test.js
assert.equal(escaparHTML(`<a href="x">'&`), '&lt;a href=&quot;x&quot;&gt;&#39;&amp;');
assert.equal(escaparHTML(null), '');
assert.equal(normalizarTexto('Sentadilla Búlgara'), 'sentadilla bulgara');
assert.match(generarId(), /^[a-z0-9]{10,}$/);
```

- [x] **Step 2:** `node --test "tests/**/*.test.js"` → FAIL (los módulos no existen).
- [x] **Step 3:** Mover las funciones a `js/utils.js` y `js/formulas.js` con `export`, borrarlas de `app.js` y añadir allí el `import`.
- [x] **Step 4:** Tests en verde, `check-imports` sin `ERROR` y `smoke` en verde.
- [x] **Step 5:** Checklist manual M2, M5.
- [x] **Step 6:** Commit: `refactor: extraer utils.js y formulas.js`.

### Task 4: Capa de datos (`state.js`, `storage.js`, `catalogo.js`)

**Files:** Create: `js/state.js`, `js/storage.js`, `js/catalogo.js`, `tests/storage.test.js`. Modify: `js/app.js`.

**Interfaces — Consumes:** `utils.js`. **Produces:** las exportaciones de la tabla. `APP` sigue siendo un único objeto mutable compartido (`export const APP = {…}`).

- [x] **Step 1: Test.** Antes del import se instala un `localStorage` falso en `globalThis`: una clase con `getItem`/`setItem`/`removeItem`/`key`/`length` sobre un `Map`.

```js
guardarRutinas([{ id: 'r1', nombre: 'A' }]);
assert.deepEqual(obtenerRutinas(), [{ id: 'r1', nombre: 'A' }]);
localStorage.setItem(LS_KEYS.HISTORIAL, '{roto');
assert.deepEqual(obtenerHistorial(), []);
assert.equal(LS_KEYS.RUTINAS, 'pl_rutinas');
assert.equal(obtenerSexoAtleta(), 'M');
```

- [x] **Step 2:** Ejecutar → FAIL.
- [x] **Step 3:** Mover el código. `guardarLocalStorage` llama a `mostrarToast`, que aún vive en `app.js`: importarlo de `'./app.js'` (deuda temporal; se salda en la Task 5).
- [x] **Step 4:** Tests, `check-imports` y `smoke` en verde.
- [x] **Step 5:** Checklist manual M1, M3, M5.
- [x] **Step 6:** Commit: `refactor: extraer state.js, storage.js y catalogo.js`.

### Task 5: Base de interfaz, changelog y backup

**Files:** Create: `js/ui/toast.js`, `js/ui/confirmar.js`, `js/ui/navegacion.js`, `js/ui/steppers.js`, `js/ui/modales.js`, `js/changelog.js`, `js/backup.js`, `tests/backup.test.js`. Modify: `js/app.js`, `js/storage.js` (el import de `mostrarToast` pasa a `./ui/toast.js`).

**Interfaces — Produces:** las exportaciones de la tabla, más `validarBackup(backup) → string|null`, `exportarDatos()` e `inicializarBackup()`. `navegarA` probablemente llama a renders que siguen en `app.js`; se importan de allí como deuda temporal.

- [x] **Step 1: Test** con el `localStorage` falso de la Task 4:

```js
const ok = { formato: 'powerapp-backup', version: 1, datos: { pl_rutinas: '[]' } };
assert.equal(validarBackup(ok), null);
assert.equal(validarBackup({ ...ok, formato: 'x' }), 'El archivo no es una copia de seguridad válida');
assert.equal(validarBackup({ ...ok, version: 2 }), 'Copia creada con una versión más reciente de la app');
assert.equal(validarBackup({ ...ok, datos: { evil: '1' } }), 'La copia de seguridad contiene datos no reconocidos');
assert.equal(validarBackup({ ...ok, datos: { pl_historial: '{}' } }), 'La copia de seguridad está dañada');
assert.equal(validarBackup({ ...ok, datos: { pl_rutinas: '{roto' } }), 'La copia de seguridad está dañada');
```

- [x] **Step 2:** Ejecutar → FAIL.
- [x] **Step 3:** Mover el código. `toastTimeout` y los flags `_xInicializado` se quedan privados en su módulo.
- [x] **Step 4:** Tests, `check-imports` (la deuda de `storage.js` debe haber desaparecido) y `smoke` en verde.
- [x] **Step 5:** Checklist manual M8, M9 y navegación entre las 4 pestañas.
- [x] **Step 6:** Commit: `refactor: extraer módulos de UI base, changelog y backup`.

### Task 6: Funcionalidades independientes

**Files:** Create: `js/marcas.js`, `js/calc-discos.js`, `js/competicion.js`, `js/evolucion.js`, `js/modo-app.js`. Modify: `js/app.js`.

- [x] **Step 1:** Mover las secciones según la tabla, con sus `let _xInicializado`.
- [x] **Step 2:** `check-imports` sin `ERROR` y `smoke` en verde. Este refactor no lleva tests nuevos: es DOM puro y lo cubren el smoke y la checklist.
- [x] **Step 3:** Checklist manual M3, M5, M6, M7, M9 (cambio de modo).
- [x] **Step 4:** Commit: `refactor: extraer marcas, calculadora de discos, competición, evolución y modo app`.

### Task 7: Constructor, cronómetro, entrenamiento e historial

**Files:** Create: `js/constructor.js`, `js/cronometro.js`, `js/entrenamiento.js`, `js/historial.js`, `tests/constructor.test.js`. Modify: `js/app.js`.

Estos módulos se llaman entre sí, y los ciclos de import están permitidos porque ningún módulo ejecuta nada al cargarse. Los `let` de la Parte 2 (`categoriaFiltroModal`, `busquedaFiltroModal`, `ejercicioSeleccionadoParaConfig`, `indexEjercicioEnEdicion`) y de la Parte 3 (`audioCtxGlobal`, `wakeLockSentinel`) se quedan en su módulo. Si `reasigna-import` los señala, pasan a ser propiedades de `APP`.

- [x] **Step 1: Test:**

```js
assert.equal(generarNombreDuplicado('Bloque A - Semana 1'), 'Bloque A - Semana 2');
assert.equal(generarNombreDuplicado('Fuerza (Copia 2)'), 'Fuerza (Copia 3)');
assert.equal(generarNombreDuplicado('Fuerza'), 'Fuerza (Copia)');
assert.equal(generarNombreDuplicado(''), 'Plantilla (Copia)');
```

- [x] **Step 2:** Ejecutar → FAIL.
- [x] **Step 3:** Mover el código según la tabla. `inicializarParte3` se queda en `app.js` (en la Task 8 pasa a `main.js`).
- [x] **Step 4:** Tests, `check-imports` y `smoke` en verde.
- [x] **Step 5:** Checklist manual M1, M2, M3, M4 completa.
- [x] **Step 6:** Commit: `refactor: extraer constructor, cronómetro, entrenamiento e historial`.

### Task 8: `main.js`, PWA y Service Worker

**Files:** Create: `js/main.js`, `js/pwa.js`, `tests/sw-assets.test.js`. Delete: `js/app.js`. Modify: `index.html` (`<script type="module" src="js/main.js">`), `sw.js` (solo `ASSETS`), `CLAUDE.md` (las referencias a `js/app.js` pasan a `js/`; las constantes de versión viven en `js/changelog.js`).

- [x] **Step 1: Test:** `tests/sw-assets.test.js` lee `sw.js`, extrae el array `ASSETS` y comprueba que contiene `./js/<ruta>` para cada archivo `.js` bajo `js/` (recorrido recursivo con `fs.readdirSync(…, { recursive: true })`) y que no contiene `./js/app.js`.
- [x] **Step 2:** Ejecutar → FAIL.
- [x] **Step 3:** Crear `main.js` con `initApp`, `inicializarParte3`, el registro del SW y el arranque por `readyState`. Mover la sección 17 a `pwa.js`. Borrar `app.js`. Actualizar `ASSETS`, `index.html` y `CLAUDE.md`.
- [x] **Step 4:** Tests en verde. En `check-imports` no puede quedar ningún `ERROR`, `deuda` ni `top-level` fuera de `main.js`. `smoke` en verde.
- [x] **Step 5:** Checklist manual M1–M10 completa.
- [x] **Step 6:** Commit: `refactor: main.js como punto de entrada y eliminar app.js`.

### Task 9: Release

- [x] **Step 1: Pausa obligatoria (CLAUDE.md §4):** preguntar al usuario: "¿Quieres que redacte las nuevas features añadidas y las insertes en el apartado de Notas de Parche?". Propuesta: v1.9.0, nota de cara al usuario "mantenimiento interno, sin cambios visibles", nuevo `CACHE_NAME`.
- [x] **Step 2:** Con la confirmación, actualizar `APP_VERSION` y `NOTAS_DE_PARCHE` en `js/changelog.js`, `CACHE_NAME` en `sw.js` y el badge de `index.html`.
- [x] **Step 3:** `smoke` y tests en verde. Subir la rama y probar M1–M10 en la preview de Vercel desde el iPhone, incluido M10 y la actualización desde una instalación con v1.8.1.
- [x] **Step 4:** Merge a `main` y push (con el OK del usuario).
