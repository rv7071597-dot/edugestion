import { Router } from 'express';
import { pool } from '../../config/db.js';
import { permitirRoles } from '../../middlewares/auth.middleware.js';
import { alumnoLlevaCurso, verificarAccesoCurso } from '../../shared/acceso.js';
import { BaseRepository } from '../../shared/base.repository.js';
import { PLAN_EVALUACION, buscarEvaluacion } from '../../shared/plan-evaluacion.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { NoEncontradoError, ReglaNegocioError } from '../../utils/errores.js';
import { promedioPonderado } from '../../utils/mapeo.js';
import { idParam, validarCuerpo } from '../../utils/validador.js';
import { alumnoRepository } from '../alumnos/alumnos.module.js';

/** Regla del modelo: un alumno tiene como máximo 3 evaluaciones por curso. */
export const MAX_NOTAS_POR_CURSO = 3;

export class NotaRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'nota_curso',
      id: 'id_nota',
      nombre: 'La nota',
      campos: {
        idCurso: 'id_curso',
        idAlumno: 'id_alumno',
        nombreEvaluacion: 'nombre_evaluacion',
        calificacion: 'calificacion',
        ponderacion: 'ponderacion'
      }
    });
  }

  consultaListado() {
    return `SELECT t.*, c.nombre AS curso, CONCAT(u.nombre, ' ', u.apellido) AS alumno
            FROM nota_curso t
            JOIN curso c   ON c.id_curso = t.id_curso
            JOIN alumno a  ON a.id_alumno = t.id_alumno
            JOIN usuario u ON u.id_usuario = a.id_usuario`;
  }

  ordenListado() {
    return 'c.nombre, u.apellido, t.fecha_registro, t.id_nota';
  }

  /** ¿El alumno ya tiene nota en esa evaluación del curso? */
  async evaluacionRegistrada(idAlumno, idCurso, nombreEvaluacion, excluirIdNota = 0) {
    const [[fila]] = await pool.query(
      `SELECT COUNT(*) AS total FROM nota_curso
        WHERE id_alumno = ? AND id_curso = ? AND LOWER(TRIM(nombre_evaluacion)) = LOWER(TRIM(?)) AND id_nota <> ?`,
      [idAlumno, idCurso, nombreEvaluacion, excluirIdNota]
    );
    return Number(fila.total) > 0;
  }

  async resumenAlumnoCurso(idAlumno, idCurso, excluirIdNota = 0) {
    const [[fila]] = await pool.query(
      `SELECT COUNT(*) AS total, COALESCE(SUM(ponderacion), 0) AS pesos
         FROM nota_curso WHERE id_alumno = ? AND id_curso = ? AND id_nota <> ?`,
      [idAlumno, idCurso, excluirIdNota]
    );
    return { total: Number(fila.total), pesos: Number(fila.pesos) };
  }
}

export const notaRepository = new NotaRepository();

const esquemaNota = {
  idCurso: { requerido: true, tipo: 'entero', min: 1, etiqueta: 'El curso' },
  idAlumno: { requerido: true, tipo: 'entero', min: 1, etiqueta: 'El alumno' },
  nombreEvaluacion: { requerido: true, tipo: 'texto', longitudMin: 3, longitudMax: 100, etiqueta: 'El nombre de la evaluación' },
  calificacion: { requerido: true, tipo: 'numero', min: 0, max: 20, etiqueta: 'La calificación' },
  // Opcional: la ponderación la fija el plan de evaluación
  ponderacion: { tipo: 'numero', min: 1, max: 100, etiqueta: 'La ponderación' }
};

/**
 * La evaluación debe ser una del plan; su nombre y ponderación se toman del plan.
 * Devuelve los datos normalizados que se guardarán.
 */
function aplicarPlan(datos) {
  const evaluacion = buscarEvaluacion(datos.nombreEvaluacion);
  if (!evaluacion) {
    const nombres = PLAN_EVALUACION.map(e => `${e.nombre} (${e.ponderacion} %)`).join(', ');
    throw new ReglaNegocioError(`La evaluación debe ser una del plan del curso: ${nombres}.`);
  }
  return { ...datos, nombreEvaluacion: evaluacion.nombre, ponderacion: evaluacion.ponderacion };
}

/** Reglas al registrar o editar una nota. */
async function validarReglasNota(usuario, { idCurso, idAlumno, ponderacion, nombreEvaluacion }, idNota = 0) {
  await verificarAccesoCurso(usuario, idCurso);

  if (!(await alumnoLlevaCurso(idAlumno, idCurso))) {
    throw new ReglaNegocioError('El alumno no está matriculado en la sección de este curso.');
  }

  if (await notaRepository.evaluacionRegistrada(idAlumno, idCurso, nombreEvaluacion, idNota)) {
    throw new ReglaNegocioError(`"${nombreEvaluacion}" ya está calificada para este alumno. Edita la nota existente.`);
  }

  const { total, pesos } = await notaRepository.resumenAlumnoCurso(idAlumno, idCurso, idNota);
  if (!idNota && total >= MAX_NOTAS_POR_CURSO) {
    throw new ReglaNegocioError(`El alumno ya tiene ${MAX_NOTAS_POR_CURSO} notas en este curso (máximo permitido).`);
  }
  if (pesos + Number(ponderacion) > 100) {
    throw new ReglaNegocioError(`La suma de ponderaciones no puede superar 100 %. Disponible: ${100 - pesos} %.`);
  }
}

export const notasRouter = Router();

// GET /api/notas/plan → evaluaciones que tiene todo curso (nombre y ponderación)
notasRouter.get('/plan', (_req, res) => res.json(PLAN_EVALUACION));

// GET /api/notas/mis-notas → ALUMNO: sus cursos con notas, promedio por curso y promedio general
notasRouter.get('/mis-notas', permitirRoles('ALUMNO'), asyncHandler(async (req, res) => {
  const cursos = await alumnoRepository.cursosConNotas(req.usuario.idAlumno);
  const promedios = cursos.map(c => c.promedio).filter(p => p !== null);
  const promedioGeneral = promedios.length
    ? Math.round((promedios.reduce((a, b) => a + b, 0) / promedios.length) * 100) / 100
    : null;
  res.json({ cursos, promedioGeneral });
}));

// GET /api/notas?idCurso=1&idAlumno=2
notasRouter.get('/', asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  const { rol, idAlumno, idDocente } = req.usuario;

  if (req.query.idCurso) {
    const idCurso = Number(req.query.idCurso);
    await verificarAccesoCurso(req.usuario, idCurso);
    where.push('t.id_curso = ?');
    params.push(idCurso);
  }
  if (rol === 'ALUMNO') {
    where.push('t.id_alumno = ?');
    params.push(idAlumno);
  } else if (req.query.idAlumno) {
    where.push('t.id_alumno = ?');
    params.push(Number(req.query.idAlumno));
  }
  if (rol === 'DOCENTE') {
    where.push('t.id_curso IN (SELECT id_curso FROM asignacion_curso WHERE id_docente = ? AND estado = 1)');
    params.push(idDocente);
  }

  const notas = await notaRepository.listar({ where, params });
  res.json(notas);
}));

notasRouter.get('/:id', asyncHandler(async (req, res) => {
  const nota = await notaRepository.obtener(idParam(req));
  if (!nota) throw new NoEncontradoError('La nota');
  await verificarAccesoCurso(req.usuario, nota.idCurso);
  if (req.usuario.rol === 'ALUMNO' && nota.idAlumno !== req.usuario.idAlumno) {
    throw new NoEncontradoError('La nota');
  }
  res.json(nota);
}));

// POST /api/notas (DOCENTE del curso o ADMIN)
notasRouter.post('/', permitirRoles('ADMIN', 'DOCENTE'), validarCuerpo(esquemaNota, { parcial: false }), asyncHandler(async (req, res) => {
  const datos = aplicarPlan({ ...req.body, idCurso: Number(req.body.idCurso), idAlumno: Number(req.body.idAlumno) });
  await validarReglasNota(req.usuario, datos);
  const id = await notaRepository.crear(datos);
  res.status(201).json(await notaRepository.obtener(id));
}));

// PUT /api/notas/:id → solo se editan nombre, calificación y ponderación
notasRouter.put('/:id', permitirRoles('ADMIN', 'DOCENTE'), validarCuerpo(esquemaNota, { parcial: true }), asyncHandler(async (req, res) => {
  const id = idParam(req);
  const actual = await notaRepository.obtener(id);
  if (!actual) throw new NoEncontradoError('La nota');

  // La evaluación (y por lo tanto su ponderación) sale del plan; normalmente solo cambia la calificación
  const plan = aplicarPlan({ nombreEvaluacion: req.body.nombreEvaluacion ?? actual.nombreEvaluacion });
  const cambios = {
    nombreEvaluacion: plan.nombreEvaluacion,
    calificacion: req.body.calificacion,
    ponderacion: plan.ponderacion
  };
  await validarReglasNota(req.usuario, {
    idCurso: actual.idCurso,
    idAlumno: actual.idAlumno,
    nombreEvaluacion: cambios.nombreEvaluacion,
    ponderacion: cambios.ponderacion
  }, id);

  await notaRepository.actualizar(id, cambios);
  res.json(await notaRepository.obtener(id));
}));

notasRouter.delete('/:id', permitirRoles('ADMIN', 'DOCENTE'), asyncHandler(async (req, res) => {
  const id = idParam(req);
  const actual = await notaRepository.obtener(id);
  if (!actual) throw new NoEncontradoError('La nota');
  await verificarAccesoCurso(req.usuario, actual.idCurso);
  await notaRepository.eliminar(id);
  res.status(204).send();
}));

export { promedioPonderado };
