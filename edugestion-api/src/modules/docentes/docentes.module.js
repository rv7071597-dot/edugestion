import { Router } from 'express';
import { permitirRoles } from '../../middlewares/auth.middleware.js';
import { BaseRepository } from '../../shared/base.repository.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { NoEncontradoError } from '../../utils/errores.js';
import { idParam } from '../../utils/validador.js';

export class DocenteRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'docente',
      id: 'id_docente',
      nombre: 'El docente',
      campos: { especialidad: 'especialidad', gradoAcademico: 'grado_academico', telefono: 'telefono' }
    });
  }

  consultaListado() {
    return `SELECT t.*, u.dni, u.nombre, u.apellido, u.email, u.estado,
              (SELECT COUNT(*) FROM asignacion_curso ac WHERE ac.id_docente = t.id_docente AND ac.estado = 1) AS total_cursos
            FROM docente t
            JOIN usuario u ON u.id_usuario = t.id_usuario`;
  }

  ordenListado() {
    return 'u.apellido, u.nombre';
  }
}

export const docenteRepository = new DocenteRepository();

// Los docentes se crean y editan desde /api/usuarios (rol DOCENTE); aquí solo se consultan.
export const docentesRouter = Router();
docentesRouter.use(permitirRoles('ADMIN'));

docentesRouter.get('/', asyncHandler(async (_req, res) => {
  res.json(await docenteRepository.listar());
}));

docentesRouter.get('/:id', asyncHandler(async (req, res) => {
  const docente = await docenteRepository.obtener(idParam(req));
  if (!docente) throw new NoEncontradoError('El docente');
  res.json(docente);
}));
