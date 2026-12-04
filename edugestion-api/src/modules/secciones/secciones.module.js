import { BaseRepository } from '../../shared/base.repository.js';
import { crearRouterCrud } from '../../shared/crud.router.js';

export class SeccionRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'seccion',
      id: 'id_seccion',
      nombre: 'La sección',
      campos: {
        nombreSeccion: 'nombre_seccion',
        periodoAcademico: 'periodo_academico',
        capacidadMaxima: 'capacidad_maxima',
        estado: 'estado'
      }
    });
  }

  consultaListado() {
    return `SELECT t.*,
              (SELECT COUNT(*) FROM matricula m WHERE m.id_seccion = t.id_seccion AND m.estado = 1) AS total_matriculados,
              (SELECT COUNT(*) FROM curso c WHERE c.id_seccion = t.id_seccion) AS total_cursos
            FROM seccion t`;
  }

  ordenListado() {
    return 't.periodo_academico DESC, t.nombre_seccion ASC';
  }
}

export const seccionRepository = new SeccionRepository();

export const seccionesRouter = crearRouterCrud({
  repositorio: seccionRepository,
  esquema: {
    nombreSeccion: { requerido: true, tipo: 'texto', longitudMin: 2, longitudMax: 50, etiqueta: 'El nombre de la sección' },
    periodoAcademico: { requerido: true, tipo: 'texto', patron: /^\d{4}-(I|II|III)$/, mensajePatron: 'El periodo debe tener el formato 2026-I o 2026-II.', etiqueta: 'El periodo académico' },
    capacidadMaxima: { requerido: true, tipo: 'entero', min: 1, max: 100, etiqueta: 'La capacidad máxima' },
    estado: { tipo: 'booleano', etiqueta: 'El estado' }
  },
  rolesLectura: ['ADMIN', 'DOCENTE'],
  rolesEscritura: ['ADMIN']
});
