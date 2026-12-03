import { obtenerHistorial } from './storage.js';
import { buscarEjercicioPorId } from './catalogo.js';
import { calcularE1RM } from './formulas.js';
import { formatearFecha } from './utils.js';
import { obtenerTipo1RM } from './marcas.js';

let movimientoGraficaActivo = 'squat';

export function renderizarGraficaEvolucion(movimiento = null) {
    if (movimiento) {
        movimientoGraficaActivo = movimiento;
    }
    const mov = movimientoGraficaActivo;
    const contenedor = document.getElementById('svg-sparkline-contenedor');
    if (!contenedor) return;

    const historial = obtenerHistorial();
    // Ordenar cronológicamente
    const historialCronologico = [...historial].sort((a, b) => new Date(a.fecha) - new Date(b.fecha));

    // Extraer puntos (fecha, e1rm máximo de la sesión en el movimiento)
    const puntos = [];

    historialCronologico.forEach(sesion => {
        const fecha = sesion.fecha || new Date().toISOString();
        let maxE1RMEnSesion = 0;

        (sesion.ejercicios || []).forEach(ej => {
            let tipo = obtenerTipo1RM(ej.categoria);
            if (!tipo && ej.ejercicioId) {
                const info = buscarEjercicioPorId(ej.ejercicioId);
                if (info) tipo = obtenerTipo1RM(info.categoria);
            }
            if (tipo !== mov) return;

            (ej.series || []).forEach(serie => {
                if (!serie.completada) return;
                const p = parseFloat(serie.peso) || 0;
                const r = parseInt(serie.reps, 10) || 0;
                const rpe = parseFloat(serie.rpe) || 10;
                if (p > 0 && r > 0) {
                    const e1rm = calcularE1RM(p, r, rpe);
                    if (e1rm > maxE1RMEnSesion) maxE1RMEnSesion = e1rm;
                }
            });
        });

        if (maxE1RMEnSesion > 0) {
            const fechaObj = formatearFecha(fecha);
            puntos.push({
                fecha: fecha,
                fechaCorta: `${fechaObj.dia} ${fechaObj.mes}`,
                e1rm: maxE1RMEnSesion
            });
        }
    });

    if (puntos.length === 0) {
        contenedor.innerHTML = `
            <div class="empty-state-mini">
                <p>SIN SESIONES REGISTRADAS PARA ESTE BÁSICO</p>
            </div>
        `;
        return;
    }

    // Geometría del SVG
    const W = 360;
    const H = 170;
    const padLeft = 46;
    const padRight = 20;
    const padTop = 32;
    const padBottom = 28;

    const plotW = W - padLeft - padRight;
    const plotH = H - padTop - padBottom;

    const valores = puntos.map(p => p.e1rm);
    let minVal = Math.min(...valores);
    let maxVal = Math.max(...valores);

    if (minVal === maxVal) {
        minVal = Math.max(0, minVal - 10);
        maxVal = maxVal + 10;
    } else {
        const delta = maxVal - minVal;
        minVal = Math.max(0, Math.floor(minVal - delta * 0.1));
        maxVal = Math.ceil(maxVal + delta * 0.15);
    }

    // Mapeo de coordenadas
    const coords = puntos.map((p, idx) => {
        const x = puntos.length === 1
            ? padLeft + plotW / 2
            : padLeft + (idx / (puntos.length - 1)) * plotW;
        const ratio = (p.e1rm - minVal) / (maxVal - minVal);
        const y = padTop + plotH - (ratio * plotH);
        return { x: Math.round(x * 10) / 10, y: Math.round(y * 10) / 10, ...p };
    });

    // Encontrar índice del récord máximo histórico
    let maxIdx = 0;
    let maxE1RMVal = coords[0].e1rm;
    coords.forEach((c, idx) => {
        if (c.e1rm > maxE1RMVal) {
            maxE1RMVal = c.e1rm;
            maxIdx = idx;
        }
    });
    const prPoint = coords[maxIdx];

    // Líneas de referencia horizontal (Grid)
    const midVal = Math.round((minVal + maxVal) / 2);
    const yGridMax = padTop;
    const yGridMid = padTop + plotH / 2;
    const yGridMin = padTop + plotH;

    // Polyline de la curva
    const puntosStr = coords.map(c => `${c.x},${c.y}`).join(' ');

    // Área cerrada con gradiente
    const firstX = coords[0].x;
    const lastX = coords[coords.length - 1].x;
    const areaPoints = `${firstX},${yGridMin} ${puntosStr} ${lastX},${yGridMin}`;

    // Círculos de datos
    const puntosCirculosHtml = coords.map(c => `
        <circle cx="${c.x}" cy="${c.y}" r="3.5" fill="#111111" stroke="#E50914" stroke-width="2"/>
    `).join('');

    // Highlight del PR Máximo
    const prHighlightHtml = `
        <circle cx="${prPoint.x}" cy="${prPoint.y}" r="7" fill="#E50914" fill-opacity="0.35" stroke="#E50914" stroke-width="1.5"/>
        <circle cx="${prPoint.x}" cy="${prPoint.y}" r="3.5" fill="#FFFFFF"/>
        <g transform="translate(${Math.max(38, Math.min(W - 40, prPoint.x))}, ${Math.max(14, prPoint.y - 12)})">
            <rect x="-30" y="-12" width="60" height="15" rx="2" fill="#0D0D0D" stroke="#E50914" stroke-width="1"/>
            <text x="0" y="-1" fill="#FFFFFF" font-size="8.5" font-family="'JetBrains Mono', monospace" font-weight="900" text-anchor="middle">PR ${prPoint.e1rm} KG</text>
        </g>
    `;

    // Fechas en el eje X
    const fechaInicio = coords[0].fechaCorta;
    const fechaFin = coords[coords.length - 1].fechaCorta;

    contenedor.innerHTML = `
        <svg viewBox="0 0 ${W} ${H}" class="svg-sparkline" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Evolución temporal de e1RM en ${mov}">
            <defs>
                <linearGradient id="areaGradienteEvolucion" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#E50914" stop-opacity="0.32"/>
                    <stop offset="100%" stop-color="#E50914" stop-opacity="0.0"/>
                </linearGradient>
            </defs>

            <!-- Líneas de rejilla Y y etiquetas de carga -->
            <line x1="${padLeft}" y1="${yGridMax}" x2="${W - padRight}" y2="${yGridMax}" stroke="#262626" stroke-width="1" stroke-dasharray="2,2"/>
            <text x="${padLeft - 6}" y="${yGridMax + 3}" fill="#737373" font-size="8.5" font-family="'JetBrains Mono', monospace" text-anchor="end">${maxVal}</text>

            <line x1="${padLeft}" y1="${yGridMid}" x2="${W - padRight}" y2="${yGridMid}" stroke="#262626" stroke-width="1" stroke-dasharray="2,2"/>
            <text x="${padLeft - 6}" y="${yGridMid + 3}" fill="#737373" font-size="8.5" font-family="'JetBrains Mono', monospace" text-anchor="end">${midVal}</text>

            <line x1="${padLeft}" y1="${yGridMin}" x2="${W - padRight}" y2="${yGridMin}" stroke="#404040" stroke-width="1"/>
            <text x="${padLeft - 6}" y="${yGridMin + 3}" fill="#737373" font-size="8.5" font-family="'JetBrains Mono', monospace" text-anchor="end">${minVal}</text>

            <!-- Área sombreada bajo la curva -->
            <polygon points="${areaPoints}" fill="url(#areaGradienteEvolucion)"/>

            <!-- Curva de tendencia -->
            <polyline points="${puntosStr}" fill="none" stroke="#E50914" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/>

            <!-- Puntos de datos -->
            ${puntosCirculosHtml}

            <!-- Punto destacado del PR -->
            ${prHighlightHtml}

            <!-- Eje X: Etiquetas de fechas -->
            <text x="${padLeft}" y="${H - 10}" fill="#737373" font-size="8.5" font-family="'JetBrains Mono', monospace">${fechaInicio}</text>
            ${coords.length > 1 ? `<text x="${W - padRight}" y="${H - 10}" fill="#737373" font-size="8.5" font-family="'JetBrains Mono', monospace" text-anchor="end">${fechaFin}</text>` : ''}
        </svg>
    `;
}

let _evolucionInicializada = false;
export function inicializarModuloEvolucion() {
    if (_evolucionInicializada) return;
    _evolucionInicializada = true;

    // Toggle colapsable
    const headerToggle = document.getElementById('btn-toggle-evolucion');
    const seccionEvolucion = document.querySelector('.seccion-evolucion');
    if (headerToggle && seccionEvolucion) {
        headerToggle.addEventListener('click', () => {
            seccionEvolucion.classList.toggle('colapsada');
            if (!seccionEvolucion.classList.contains('colapsada')) {
                renderizarGraficaEvolucion();
            }
        });
    }

    // Filtros de movimiento
    const contenedorFiltros = document.getElementById('selector-movimiento-grafica');
    if (contenedorFiltros) {
        contenedorFiltros.addEventListener('click', (e) => {
            const btn = e.target.closest('.btn-filtro-grafica');
            if (btn && btn.dataset.mov) {
                contenedorFiltros.querySelectorAll('.btn-filtro-grafica').forEach(b => b.classList.remove('activo'));
                btn.classList.add('activo');
                renderizarGraficaEvolucion(btn.dataset.mov);
            }
        });
    }

    renderizarGraficaEvolucion();
}
