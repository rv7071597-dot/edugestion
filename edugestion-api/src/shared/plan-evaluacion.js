/**
 * Plan de evaluación de cada curso.
 * Todo alumno matriculado tiene estas 3 evaluaciones: las que aún no tienen
 * nota en nota_curso quedan PENDIENTES de calificar por el docente.
 * (No requiere tablas nuevas: el estado se calcula a partir de nota_curso.)
 */
export const PLAN_EVALUACION = Object.freeze([
  Object.freeze({ orden: 1, nombre: 'Evaluación parcial 1', ponderacion: 30 }),
  Object.freeze({ orden: 2, nombre: 'Evaluación parcial 2', ponderacion: 30 }),
  Object.freeze({ orden: 3, nombre: 'Evaluación final', ponderacion: 40 })
]);

const normalizar = texto => String(texto ?? '').trim().toLowerCase();

/** Devuelve la evaluación del plan con ese nombre (sin distinguir mayúsculas) o null. */
export function buscarEvaluacion(nombre) {
  return PLAN_EVALUACION.find(e => normalizar(e.nombre) === normalizar(nombre)) ?? null;
}

/** Une el plan con las notas registradas: cada evaluación queda CALIFICADA o PENDIENTE. */
export function evaluacionesConEstado(notas) {
  return PLAN_EVALUACION.map(evaluacion => {
    const nota = notas.find(n => normalizar(n.nombreEvaluacion) === normalizar(evaluacion.nombre));
    return {
      ...evaluacion,
      estado: nota ? 'CALIFICADA' : 'PENDIENTE',
      idNota: nota?.idNota ?? null,
      calificacion: nota ? Number(nota.calificacion) : null
    };
  });
}

/** Cantidad de evaluaciones del plan que aún no tienen nota. */
export function contarPendientes(notas) {
  return evaluacionesConEstado(notas).filter(e => e.estado === 'PENDIENTE').length;
}
