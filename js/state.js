export const APP = {
    // Catálogo de ejercicios cargado desde JSON + personalizados
    catalogoEjercicios: [],
    catalogoCategorias: [],

    // Estado del editor de rutina actual
    editorRutina: {
        id: null,           // null = nueva rutina, string = editando existente
        ejercicios: []      // ejercicios añadidos temporalmente al editor
    },

    // Estado del entrenamiento activo
    entrenamientoActivo: {
        rutinaId: null,
        rutinaNombre: '',
        fechaInicio: null,
        ejercicios: []      // con datos reales de cada serie
    },

    // Cronómetro de descanso
    cronometro: {
        intervalo: null,
        segundosRestantes: 0,
        segundosTotales: 300,   // 5 min por defecto
        activo: false,
        pausado: false
    },

    // Modal de confirmación - callback
    confirmarCallback: null,

    // Sesión seleccionada en historial para detalle/eliminar
    sesionSeleccionadaId: null,

    // Sesión cargada en modo edición
    sesionEnEdicion: null
};

// Etiquetas técnicas rápidas disponibles para micro-notas por serie
export const CHIPS_TECNICOS_DISPONIBLES = [
    'Pausa limpia',
    'Sticking point',
    'Pérdida de línea',
    'Grip al límite',
    'Sin cinto',
    'Muñequeras/Rodilleras'
];
