import bcrypt from 'bcryptjs';
import { Router } from 'express';
import jwt from 'jsonwebtoken';
import { pool } from '../../config/db.js';
import { config } from '../../config/env.js';
import { verificarToken } from '../../middlewares/auth.middleware.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { AccesoDenegadoError, NoAutenticadoError, NoEncontradoError } from '../../utils/errores.js';
import { validarCuerpo } from '../../utils/validador.js';

async function buscarUsuario(campo, valor) {
  const [[fila]] = await pool.query(
    `SELECT u.id_usuario, u.dni, u.nombre, u.apellido, u.email, u.password_hash, u.estado,
            r.nombre_rol AS rol, d.id_docente, a.id_alumno
       FROM usuario u
       JOIN rol r ON r.id_rol = u.id_rol
       LEFT JOIN docente d ON d.id_usuario = u.id_usuario
       LEFT JOIN alumno a  ON a.id_usuario = u.id_usuario
      WHERE u.${campo} = ?`,
    [valor]
  );
  return fila ?? null;
}

const usuarioPublico = fila => ({
  id: fila.id_usuario,
  dni: fila.dni,
  nombre: fila.nombre,
  apellido: fila.apellido,
  email: fila.email,
  rol: fila.rol,
  idDocente: fila.id_docente,
  idAlumno: fila.id_alumno
});

export const authRouter = Router();

/**
 * POST /api/auth/login  { email, password }
 * → { token, tipo: 'Bearer', expiraEn, expiraEl, usuario }
 */
authRouter.post('/login',
  validarCuerpo({
    email: { requerido: true, tipo: 'email', etiqueta: 'El correo' },
    password: { requerido: true, tipo: 'texto', etiqueta: 'La contraseña' }
  }, { parcial: false }),
  asyncHandler(async (req, res) => {
    const fila = await buscarUsuario('email', String(req.body.email).trim().toLowerCase());

    // Mismo mensaje si el correo no existe o la contraseña es incorrecta (no revela qué falló)
    if (!fila || !(await bcrypt.compare(req.body.password, fila.password_hash))) {
      throw new NoAutenticadoError('CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos.');
    }
    if (!fila.estado) {
      throw new AccesoDenegadoError('Tu usuario está inactivo. Comunícate con el administrador.');
    }

    const usuario = usuarioPublico(fila);
    const token = jwt.sign(
      { sub: usuario.id, rol: usuario.rol, nombre: `${usuario.nombre} ${usuario.apellido}`, idDocente: usuario.idDocente, idAlumno: usuario.idAlumno },
      config.jwt.secret,
      { expiresIn: config.jwt.expiresIn }
    );
    const { exp, iat } = jwt.decode(token);

    res.json({
      token,
      tipo: 'Bearer',
      expiraEn: exp - iat,
      expiraEl: new Date(exp * 1000).toISOString(),
      usuario
    });
  })
);

/** GET /api/auth/perfil → datos del usuario dueño del token */
authRouter.get('/perfil', verificarToken, asyncHandler(async (req, res) => {
  const fila = await buscarUsuario('id_usuario', req.usuario.id);
  if (!fila) throw new NoEncontradoError('El usuario');
  res.json(usuarioPublico(fila));
}));
