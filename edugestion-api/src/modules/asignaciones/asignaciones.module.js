import { BaseRepository } from '../../shared/base.repository.js';
import { crearRouterCrud } from '../../shared/crud.router.js';

export class AsignacionRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'asignacion_curso',
      id: 'id_asignacion',
      nombre: 'La asignación',
      campos: { idDocente: 'id_docente', idCurso: 'id_curso', estado: 'estado' }
    });
  }

  consultaListado() {
    return `SELECT t.*,
              CONCAT(u.nombre, ' ', u.apellido) AS docente,
              c.nombre AS curso, s.nombre_seccion, s.periodo_academico
            FROM asignacion_curso t
            JOIN docente d ON d.id_docente = t.id_docente
            JOIN usuario u ON u.id_usuario = d.id_usuario
            JOIN curso c   ON c.id_curso = t.id_curso
            JOIN seccion s ON s.id_seccion = c.id_seccion`;
  }

  ordenListado() {
    return 's.nombre_seccion, c.nombre';
  }
}

export const asignacionRepository = new AsignacionRepository();

export const asignacionesRouter = crearRouterCrud({
  repositorio: asignacionRepository,
  esquema: {
    idDocente: { requerido: true, tipo: 'entero', min: 1, etiqueta: 'El docente' },
    idCurso: { requerido: true, tipo: 'entero', min: 1, etiqueta: 'El curso' },
    estado: { tipo: 'booleano', etiqueta: 'El estado' }
  },
  filtros: req => {
    const where = [];
    const params = [];
    if (req.query.idCurso) { where.push('t.id_curso = ?'); params.push(Number(req.query.idCurso)); }
    if (req.query.idDocente) { where.push('t.id_docente = ?'); params.push(Number(req.query.idDocente)); }
    return { where, params };
  }
});
