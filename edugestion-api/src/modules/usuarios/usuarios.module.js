import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { enTransaccion, pool } from '../../config/db.js';
import { permitirRoles } from '../../middlewares/auth.middleware.js';
import { BaseRepository } from '../../shared/base.repository.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { NoEncontradoError, ReglaNegocioError } from '../../utils/errores.js';
import { idParam, validarCuerpo } from '../../utils/validador.js';

export class UsuarioRepository extends BaseRepository {
  constructor() {
    super({
      tabla: 'usuario',
      id: 'id_usuario',
      nombre: 'El usuario',
      campos: { dni: 'dni', nombre: 'nombre', apellido: 'apellido', email: 'email', estado: 'estado', idRol: 'id_rol' }
    });
  }

  /** Nunca se devuelve password_hash. Incluye el perfil de docente o alumno si existe. */
  consultaListado() {
    return `SELECT t.id_usuario, t.dni, t.nombre, t.apellido, t.email, t.estado, t.fecha_creacion,
                   t.id_rol, r.nombre_rol,
                   d.id_docente, d.especialidad, d.grado_academico,
                   a.id_alumno, a.dni_apoderado, a.fecha_nacimiento,
                   COALESCE(d.telefono, a.telefono) AS telefono
            FROM usuario t
            JOIN rol r      ON r.id_rol = t.id_rol
            LEFT JOIN docente d ON d.id_usuario = t.id_usuario
            LEFT JOIN alumno a  ON a.id_usuario = t.id_usuario`;
  }

  ordenListado() {
    return 't.id_rol, t.apellido, t.nombre';
  }

  async nombreRol(idRol, db = pool) {
    const [[fila]] = await db.query('SELECT nombre_rol FROM rol WHERE id_rol = ?', [idRol]);
    return fila?.nombre_rol ?? null;
  }

  async guardarPerfil(idUsuario, rol, datos, db) {
    if (rol === 'DOCENTE') {
      await db.query(
        `INSERT INTO docente (id_usuario, especialidad, grado_academico, telefono) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE especialidad = VALUES(especialidad), grado_academico = VALUES(grado_academico), telefono = VALUES(telefono)`,
        [idUsuario, datos.especialidad ?? null, datos.gradoAcademico ?? null, datos.telefono ?? null]
      );
    }
    if (rol === 'ALUMNO') {
      await db.query(
        `INSERT INTO alumno (id_usuario, dni_apoderado, telefono, fecha_nacimiento) VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE dni_apoderado = VALUES(dni_apoderado), telefono = VALUES(telefono), fecha_nacimiento = VALUES(fecha_nacimiento)`,
        [idUsuario, datos.dniApoderado || null, datos.telefono ?? null, datos.fechaNacimiento || null]
      );
    }
  }
}

export const usuarioRepository = new UsuarioRepository();

const esquemaBase = {
  dni: { requerido: true, tipo: 'texto', patron: /^\d{8}$/, mensajePatron: 'El DNI debe tener 8 dígitos.', etiqueta: 'El DNI' },
  nombre: { requerido: true, tipo: 'texto', longitudMin: 2, longitudMax: 100, etiqueta: 'El nombre' },
  apellido: { requerido: true, tipo: 'texto', longitudMin: 2, longitudMax: 100, etiqueta: 'El apellido' },
  email: { requerido: true, tipo: 'email', longitudMax: 150, etiqueta: 'El correo' },
  idRol: { requerido: true, tipo: 'entero', min: 1, etiqueta: 'El rol' },
  estado: { tipo: 'booleano', etiqueta: 'El estado' },
  // Perfil de docente
  especialidad: { tipo: 'texto', longitudMax: 150, etiqueta: 'La especialidad' },
  gradoAcademico: { tipo: 'texto', longitudMax: 100, etiqueta: 'El grado académico' },
  // Perfil de alumno
  dniApoderado: { tipo: 'texto', patron: /^\d{8}$/, mensajePatron: 'El DNI del apoderado debe tener 8 dígitos.', etiqueta: 'El DNI del apoderado' },
  fechaNacimiento: { tipo: 'fecha', etiqueta: 'La fecha de nacimiento' },
  telefono: { tipo: 'texto', patron: /^9\d{8}$/, mensajePatron: 'El teléfono debe tener 9 dígitos y empezar con 9.', etiqueta: 'El teléfono' }
};

const reglaPassword = {
  tipo: 'texto',
  longitudMin: 8,
  longitudMax: 60,
  patron: /^(?=.*[A-Z])(?=.*\d).+$/,
  mensajePatron: 'La contraseña debe tener al menos una mayúscula y un número.',
  etiqueta: 'La contraseña'
};

export const usuariosRouter = Router();
usuariosRouter.use(permitirRoles('ADMIN'));

// GET /api/usuarios?rol=DOCENTE&q=ana&estado=1
usuariosRouter.get('/', asyncHandler(async (req, res) => {
  const where = [];
  const params = [];
  if (req.query.rol) { where.push('r.nombre_rol = ?'); params.push(String(req.query.rol).toUpperCase()); }
  if (req.query.estado !== undefined && req.query.estado !== '') { where.push('t.estado = ?'); params.push(Number(req.query.estado)); }
  if (req.query.q) {
    where.push('(t.nombre LIKE ? OR t.apellido LIKE ? OR t.email LIKE ? OR t.dni LIKE ?)');
    params.push(...Array(4).fill(`%${req.query.q}%`));
  }
  res.json(await usuarioRepository.listar({ where, params }));
}));

usuariosRouter.get('/:id', asyncHandler(async (req, res) => {
  const usuario = await usuarioRepository.obtener(idParam(req));
  if (!usuario) throw new NoEncontradoError('El usuario');
  res.json(usuario);
}));

// POST /api/usuarios → crea el usuario y, según el rol, su registro en docente o alumno (transacción)
usuariosRouter.post('/',
  validarCuerpo({ ...esquemaBase, password: { ...reglaPassword, requerido: true } }, { parcial: false }),
  asyncHandler(async (req, res) => {
    const datos = req.body;
    const id = await enTransaccion(async conexion => {
      const rol = await usuarioRepository.nombreRol(datos.idRol, conexion);
      if (!rol) throw new NoEncontradoError('El rol');

      const columnas = usuarioRepository.aColumnas({ estado: 1, ...datos });
      columnas.password_hash = await bcrypt.hash(datos.password, 10);
      const [resultado] = await conexion.query('INSERT INTO usuario SET ?', [columnas]);

      await usuarioRepository.guardarPerfil(resultado.insertId, rol, datos, conexion);
      return resultado.insertId;
    });
    res.status(201).json(await usuarioRepository.obtener(id));
  })
);

usuariosRouter.put('/:id',
  validarCuerpo({ ...esquemaBase, password: reglaPassword }, { parcial: true }),
  asyncHandler(async (req, res) => {
    const id = idParam(req);
    const actual = await usuarioRepository.obtener(id);
    if (!actual) throw new NoEncontradoError('El usuario');

    const datos = req.body;
    if (datos.idRol !== undefined && Number(datos.idRol) !== actual.idRol) {
      throw new ReglaNegocioError('No se puede cambiar el rol de un usuario existente. Crea un usuario nuevo con el rol correcto.');
    }
    if (id === req.usuario.id && datos.estado !== undefined && !Number(datos.estado)) {
      throw new ReglaNegocioError('No puedes desactivar tu propio usuario.');
    }

    await enTransaccion(async conexion => {
      const columnas = usuarioRepository.aColumnas(datos);
      delete columnas.id_rol;
      if (datos.password) columnas.password_hash = await bcrypt.hash(datos.password, 10);
      if (Object.keys(columnas).length) {
        await conexion.query('UPDATE usuario SET ? WHERE id_usuario = ?', [columnas, id]);
      }
      const perfil = { ...actual, ...datos };
      await usuarioRepository.guardarPerfil(id, actual.nombreRol, perfil, conexion);
    });

    res.json(await usuarioRepository.obtener(id));
  })
);

usuariosRouter.delete('/:id', asyncHandler(async (req, res) => {
  const id = idParam(req);
  if (id === req.usuario.id) throw new ReglaNegocioError('No puedes eliminar tu propio usuario.');
  if (!(await usuarioRepository.eliminar(id))) throw new NoEncontradoError('El usuario');
  res.status(204).send();
}));
