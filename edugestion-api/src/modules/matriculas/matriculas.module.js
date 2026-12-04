import { pool } from '../../config/db.js';
import { BaseRepository } from '../../shared/base.repository.js';
import { crearRouterCrud } from '../../shared/crud.router.js';
import { NoEncontradoError, ReglaNegocioError } from '../../utils/errores.js';

export class MatriculaRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'matricula',
      id: 'id_matricula',
      nombre: 'La matrícula',
      campos: { idAlumno: 'id_alumno', idSeccion: 'id_seccion', fechaMatricula: 'fecha_matricula', estado: 'estado' }
    });
  }

  consultaListado() {
    return `SELECT t.*,
              CONCAT(u.nombre, ' ', u.apellido) AS alumno, u.dni,
              s.nombre_seccion, s.periodo_academico
            FROM matricula t
            JOIN alumno a  ON a.id_alumno = t.id_alumno
            JOIN usuario u ON u.id_usuario = a.id_usuario
            JOIN seccion s ON s.id_seccion = t.id_seccion`;
  }

  ordenListado() {
    return 's.nombre_seccion, u.apellido';
  }

  async matriculadosActivos(idSeccion, excluirId = 0) {
    const [[fila]] = await pool.query(
      'SELECT COUNT(*) AS total FROM matricula WHERE id_seccion = ? AND estado = 1 AND id_matricula <> ?',
      [idSeccion, excluirId]
    );
    return fila.total;
  }
}

export const matriculaRepository = new MatriculaRepository();

/** Regla de negocio: no superar la capacidad máxima de la sección. */
async function validarCapacidad(datos, _req, id) {
  const actual = id ? await matriculaRepository.obtener(id) : null;
  const idSeccion = Number(datos.idSeccion ?? actual?.idSeccion);
  const estado = datos.estado ?? actual?.estado ?? 1;
  if (!Number(estado)) return;

  const [[seccion]] = await pool.query('SELECT capacidad_maxima, estado FROM seccion WHERE id_seccion = ?', [idSeccion]);
  if (!seccion) throw new NoEncontradoError('La sección');
  if (!seccion.estado) throw new ReglaNegocioError('La sección está inactiva; no admite matrículas.');

  const ocupados = await matriculaRepository.matriculadosActivos(idSeccion, id ?? 0);
  if (ocupados >= seccion.capacidad_maxima) {
    throw new ReglaNegocioError(`La sección ya alcanzó su capacidad máxima (${seccion.capacidad_maxima} alumnos).`);
  }
}

export const matriculasRouter = crearRouterCrud({
  repositorio: matriculaRepository,
  esquema: {
    idAlumno: { requerido: true, tipo: 'entero', min: 1, etiqueta: 'El alumno' },
    idSeccion: { requerido: true, tipo: 'entero', min: 1, etiqueta: 'La sección' },
    fechaMatricula: { requerido: true, tipo: 'fecha', etiqueta: 'La fecha de matrícula' },
    estado: { tipo: 'booleano', etiqueta: 'El estado' }
  },
  filtros: req => {
    const where = [];
    const params = [];
    if (req.query.idSeccion) { where.push('t.id_seccion = ?'); params.push(Number(req.query.idSeccion)); }
    if (req.query.idAlumno) { where.push('t.id_alumno = ?'); params.push(Number(req.query.idAlumno)); }
    return { where, params };
  },
  antesDeGuardar: validarCapacidad
});
