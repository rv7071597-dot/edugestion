import { BaseRepository } from '../../shared/base.repository.js';
import { crearRouterCrud } from '../../shared/crud.router.js';

export class RolRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'rol',
      id: 'id_rol',
      nombre: 'El rol',
      campos: { nombreRol: 'nombre_rol', descripcion: 'descripcion' }
    });
  }

  consultaListado() {
    return `SELECT t.*, (SELECT COUNT(*) FROM usuario u WHERE u.id_rol = t.id_rol) AS total_usuarios
            FROM rol t`;
  }
}

export const rolRepository = new RolRepository();

export const rolesRouter = crearRouterCrud({
  repositorio: rolRepository,
  esquema: {
    nombreRol: { requerido: true, tipo: 'texto', longitudMin: 3, longitudMax: 50, patron: /^[A-Z_]+$/, mensajePatron: 'El nombre del rol va en mayúsculas (ej. ADMIN).', etiqueta: 'El nombre del rol' },
    descripcion: { tipo: 'texto', longitudMax: 500, etiqueta: 'La descripción' }
  },
  rolesLectura: ['ADMIN'],
  rolesEscritura: ['ADMIN']
});
