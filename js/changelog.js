export const APP_VERSION = '1.9.0';
export const STORAGE_VERSION_LEIDA = 'ultimaVersionLeida';

export const NOTAS_DE_PARCHE = [
    {
        version: 'v1.9.0',
        fecha: '04/12/2026',
        titulo: 'Mantenimiento interno y corrección de métricas en directo',
        cambios: [
            'Reorganización interna de la aplicación en módulos independientes para facilitar mejoras y mantenimiento, sin cambios visibles en la interfaz.',
            'El pie de cada ejercicio durante el entrenamiento activo (1RME y Tonelaje) ahora se actualiza al instante al marcar o desmarcar cada serie.',
            'El cálculo de 1RME en directo usa ahora la misma fórmula que la Tabla 1RM y la gráfica de evolución.'
        ]
    },
    {
        version: 'v1.8.1',
        fecha: '01/12/2026',
        titulo: 'Carga más rápida con mala cobertura e icono nativo en iOS',
        cambios: [
            'La app ya no se queda esperando a la red con poca cobertura: tras 3 segundos se abre la versión guardada y se actualiza en segundo plano.',
            'Hojas de estilo, scripts, catálogo de ejercicios e iconos se cargan al instante desde caché y se renuevan solos.',
            'Las actualizaciones descargan siempre la versión más reciente, sin copias antiguas del navegador.',
            'Nuevo icono PNG para la pantalla de inicio en iPhone. Si ya tenías la app instalada, elimínala y vuelve a añadirla para verlo.',
            'Iconos optimizados para Android, con versión adaptable que no recorta el disco.'
        ]
    },
    {
        version: 'v1.8.0',
        fecha: '01/12/2026',
        titulo: 'Copia de seguridad: exportar e importar datos',
        cambios: [
            'Nueva sección "Copia de seguridad" al final de la pestaña Historial.',
            'Exportar genera un archivo JSON con tus plantillas, historial, marcas 1RM, ejercicios personalizados, competición y ajustes.',
            'En el móvil se abre la hoja de compartir nativa para guardar la copia en Archivos, Drive o enviarla donde quieras.',
            'Importar valida el archivo y muestra la fecha y el número de plantillas y sesiones antes de reemplazar tus datos.',
            'Si la importación falla a mitad, tus datos anteriores se restauran automáticamente.',
            'Mejora de seguridad: los nombres de rutinas, ejercicios y las notas técnicas se muestran escapados para evitar que un texto malicioso se ejecute como código.'
        ]
    },
    {
        version: 'v1.7.0',
        fecha: '23/10/2026',
        titulo: 'Historial de cargas desde el entrenamiento activo',
        cambios: [
            'Pulsa el nombre de un ejercicio durante el entrenamiento para ver todas las cargas que has movido antes.',
            'Se muestran fecha, rutina y cargas completadas por tipo: Top Set, Back-off, Plana y Warm-up.',
            'Lista ordenada de más reciente a menos reciente para ver primero lo último que entrenaste.',
            'Se elimina la información duplicada "Ghost Sets" del entrenamiento activo.'
        ]
    },
    {
        version: 'v1.6.0',
        fecha: '21/10/2026',
        titulo: 'Modo Powerlifting / Gimnasio',
        cambios: [
            'Nuevo botón en la cabecera para cambiar entre Modo Powerlifting y Modo Gimnasio.',
            'En Modo Gimnasio se oculta la columna RPE y la métrica de 1RME para simplificar la vista.',
            'El diseño de la tabla de series se adapta automáticamente a cada modo.',
            'La preferencia se guarda y se restaura al abrir la app.'
        ]
    },
    {
        version: 'v1.5.1',
        fecha: '20/10/2026',
        titulo: 'Peso Fijo Opcional por Serie en Constructor de Rutinas',
        cambios: [
            'Soporte para definir cargas objetivo fijas (ej. 195 kg) en Top Sets, Back-offs y Series Planas durante la configuración de la rutina.',
            'Nuevos campos opcionales "Peso Fijo" en el modal de configuración de series (Top Set + Back-off y Series Planas).',
            'Si se define peso fijo: la columna OBJETIVO muestra el peso exacto (ej. "195 x 3") y el input PESO se pre-rellena con dicho valor.',
            'Si se deja vacío: el sistema calcula dinámicamente la sugerencia desde el 1RM de sesión o muestra guión (−) si no hay marcas registradas.',
            'El auto-cálculo de Back-offs respeta los pesos fijos definidos y no los sobrescribe al recalcular desde el Top Set.',
            'Persistencia completa en localStorage: pesos fijos se guardan en la rutina y se restauran al editar.'
        ]
    },
    {
        version: 'v1.5.0',
        fecha: '20/10/2026',
        titulo: 'Rediseño Condensado de Series en Tabla Industrial',
        cambios: [
            'Vista de series reemplazada en `iniciarEntrenamiento` con tabla condensada de 5 columnas (OBJETIVO, PESO, REPS, RPE, CHECK) optimizada para 393px (iPhone 16).',
            'Inputs numéricos minimalistas con placeholder `−` y `tabular-nums` para valores numéricos, sin steppers visibles.',
            'Botón de completado circular con solo SVG (sin texto), estado checked verde automático.',
            'Cálculo dinámico de 1RME y Tonelaje por ejercicio en footer: 1RME = e1RM máximo (fórmula Epley ajustada por RPE), Tonelaje = Σ (peso × reps).',
            'Distinción visual por tipo de serie: Top Set (borde y fondo carmesí #E50914), Warm-up (gris oscuro), Back-off (amarillo #EAB308), Plana (gris medio).',
            'Back-offs automáticos recalculados desde el Top Set al marcar completado o cambiar peso.'
        ]
    },
    {
        version: 'v1.4.1',
        fecha: '14/10/2026',
        titulo: 'Soporte de Instalación PWA en iOS y Detección Standalone',
        cambios: [
            'Instalador PWA interactivo para iPhone y iPad (Apple Safari) con detección automática de dispositivo táctil y modal guiado paso a paso.',
            'Detección inteligente de modo standalone (pantalla de inicio) mediante CSS media queries y WebKit navigator para ocultar automáticamente el botón si ya está instalada.',
            'Modal explicativo técnico Industrial Dark con diagramas vectoriales SVG limpios de los pasos "Compartir" y "Añadir a la pantalla de inicio".',
            'Convivencia segura y sin colisiones entre el evento nativo beforeinstallprompt de Android y el flujo guiado de iOS Safari.',
            'Actualización de la documentación técnica y del Service Worker (v1.4.1) con purga automática de cachés obsoletas.'
        ]
    },
    {
        version: 'v1.4.0',
        fecha: '14/10/2026',
        titulo: 'Tarima de Competición, Gráficas de Tendencia SVG y Autorregulación Back-Off',
        cambios: [
            'Planificador interactivo de intentos de competición (Meet Day) con simulación reglamentaria de 3 luces arbitrales IPF (blancas y rojas).',
            'Cálculo en tiempo real del Total Oficial de tarima y proyección instantánea de Puntos IPF GL y DOTS según peso y sexo del atleta.',
            'Botón de predicción de intentos con precarga inteligente al 91%, 96% y 100% a partir de los 1RMs registrados.',
            'Autorregulación de series Back-off respecto al Top Set con cálculo e inyección automática de kilos redondeados a 2.5 kg.',
            'Selector directo de porcentaje de caída (-5%, -10%, -15%, -20% o Manual) tanto en el constructor de plantillas como en el entrenamiento activo.',
            'Gráficas vectoriales nativas de tendencia de fuerza (Sparklines SVG) sin librerías externas para Sentadilla, Banca y Peso Muerto, con resalte visual del PR histórico.'
        ]
    },
    {
        version: 'v1.3.0',
        fecha: '07/10/2026',
        titulo: 'Pantalla Encendida (Wake Lock), Alertas Acústicas y Micro-Notas Técnicas',
        cambios: [
            'Integración de Screen Wake Lock API para mantener la pantalla encendida durante el entrenamiento activo y reenganche automático al volver a la app.',
            'Alertas acústicas sintetizadas en tiempo real con Web Audio API al llegar el descanso a 00:00 (secuencia deportiva de 3 beeps a 880 Hz y tono final a 1046.5 Hz).',
            'Control de silencio y activación sonora con persistencia local en la barra flotante del cronómetro.',
            'Registro de micro-notas y etiquetas técnicas rápidas por serie (Pausa limpia, Sticking point, Pérdida de línea, Grip al límite, Sin cinto, Muñequeras/Rodilleras).',
            'Visualización de etiquetas e insignias técnicas en el historial de sesiones y soporte completo para editarlas en el editor retrospectivo.'
        ]
    },
    {
        version: 'v1.2.0',
        fecha: '06/10/2026',
        titulo: 'Edición de Historial, Competición IPF y Modo Offline Blindado',
        cambios: [
            'Soporte completo para editar y corregir sesiones pasadas en el Historial con recálculo automático de marcas 1RM y e1RM.',
            'Expansión de la base de datos técnica a más de 250 variantes de sentadilla, banca, peso muerto y accesorios de hipertrofia.',
            'Calculadora visual de carga de barra por lado con especificaciones oficiales IPF (discos de 25 kg a 0.25 kg y collarines calibrados).',
            'Cálculo automático de coeficientes de competición IPF GL Points (Classic 3-Lift) y Puntos DOTS según peso corporal y sexo.',
            'Clonación rápida de plantillas de entrenamiento con avance automático de semanas y microciclos.',
            'Cronómetro de descanso manual flotante accesible desde la cabecera con temporizadores preconfigurados.',
            'Instalador PWA nativo y Service Worker con estrategia Network-First para entrenamiento 100% offline sin cobertura.'
        ]
    },
    {
        version: 'v1.1.0',
        fecha: '04/10/2026',
        titulo: 'Sistema Dinámico 1RM y Rediseño Industrial Dark',
        cambios: [
            'Automatización de marcas personales (PR Real) y 1RM estimado (e1RM mediante fórmula de Epley ajustada por RIR/RPE) comenzando desde 0 kg.',
            'Rediseño visual completo hacia estética técnica "Industrial Dark" en negro puro (#000000) y acentos carmesí (#E50914).',
            'Iconografía vectorial SVG técnica en todos los controles y eliminación de emojis.',
            'Optimización responsive adaptada a zonas seguras (safe-area) y pantalla táctil de 393px (iPhone 16).'
        ]
    },
    {
        version: 'v1.0.0',
        fecha: '01/10/2026',
        titulo: 'Lanzamiento Inicial de PowerLifting Tracker',
        cambios: [
            'Constructor de protocolos con esquemas Top Set + Back-off y Series Planas.',
            'Registro de sesiones en vivo con controles táctiles Stepper (+/-) para peso, repeticiones y RPE.',
            'Cálculo de porcentaje de carga en tiempo real sobre 1RM.',
            'Persistencia local íntegra mediante localStorage sin dependencias externas ni conexión requerida.'
        ]
    }
];

/**
 * Renderiza el historial de versiones en el modal de Notas de Parche.
 */
export function renderizarNotasParche() {
    const contenedor = document.getElementById('contenido-changelog');
    if (!contenedor) return;

    contenedor.innerHTML = NOTAS_DE_PARCHE.map((n, idx) => {
        const esActual = idx === 0 || n.version === `v${APP_VERSION}`;
        return `
            <article class="changelog-version-card ${esActual ? 'version-actual' : ''}">
                <header class="changelog-version-header">
                    <div class="changelog-badge-grupo">
                        <span class="changelog-badge-version">${n.version}</span>
                        ${esActual ? '<span class="changelog-badge-actual">ACTUAL</span>' : ''}
                    </div>
                    <time class="changelog-fecha">${n.fecha}</time>
                </header>
                <h3 class="changelog-version-titulo">${n.titulo}</h3>
                <ul class="changelog-lista-cambios">
                    ${n.cambios.map(c => `
                        <li class="changelog-item-cambio">
                            <span class="changelog-item-bullet" aria-hidden="true"></span>
                            <span class="changelog-item-texto">${c}</span>
                        </li>
                    `).join('')}
                </ul>
            </article>
        `;
    }).join('');
}

/**
 * Comprueba si hay una nueva versión no leída por el usuario
 * y muestra u oculta el punto rojo en el botón de la cabecera.
 */
export function verificarNuevasVersionesChangelog() {
    const punto = document.getElementById('punto-version-nueva');
    const badge = document.querySelector('.num-version-badge');
    if (badge) {
        badge.textContent = `v${APP_VERSION}`;
    }
    if (!punto) return;

    const versionLeida = localStorage.getItem(STORAGE_VERSION_LEIDA);
    if (versionLeida !== APP_VERSION) {
        punto.classList.remove('oculto');
    } else {
        punto.classList.add('oculto');
    }
}

/**
 * Abre el modal de notas de parche, renderiza los cambios y marca
 * la versión actual como leída en localStorage.
 */
export function abrirModalChangelog() {
    const modal = document.getElementById('modal-changelog');
    const punto = document.getElementById('punto-version-nueva');
    if (!modal) return;

    renderizarNotasParche();

    // Guardar versión actual como leída y apagar indicador rojo
    try {
        localStorage.setItem(STORAGE_VERSION_LEIDA, APP_VERSION);
    } catch (e) {
        console.warn('No se pudo guardar la versión leída en localStorage:', e);
    }

    if (punto) {
        punto.classList.add('oculto');
    }

    modal.classList.add('activo');
}

/**
 * Cierra el modal de notas de parche.
 */
export function cerrarModalChangelog() {
    const modal = document.getElementById('modal-changelog');
    if (modal) {
        modal.classList.remove('activo');
    }
}

/**
 * Inicializa los eventos del botón y modal del Changelog.
 */
let _changelogInicializado = false;
export function inicializarChangelog() {
    if (_changelogInicializado) return;
    _changelogInicializado = true;

    const btnAbrir = document.getElementById('btn-notas-parche');
    const btnCerrarHeader = document.getElementById('btn-cerrar-modal-changelog');
    const btnCerrarFooter = document.getElementById('btn-cerrar-changelog');

    if (btnAbrir) {
        btnAbrir.addEventListener('click', abrirModalChangelog);
    }

    if (btnCerrarHeader) {
        btnCerrarHeader.addEventListener('click', cerrarModalChangelog);
    }

    if (btnCerrarFooter) {
        btnCerrarFooter.addEventListener('click', cerrarModalChangelog);
    }

    // Verificar indicador rojo en el arranque
    verificarNuevasVersionesChangelog();
}
