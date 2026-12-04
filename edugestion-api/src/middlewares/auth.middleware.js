import jwt from 'jsonwebtoken';
import { config } from '../config/env.js';
import { AccesoDenegadoError, NoAutenticadoError } from '../utils/errores.js';

/**
 * Verifica el token JWT enviado en la cabecera:  Authorization: Bearer <token>
 * Si es válido, deja los datos del usuario en req.usuario.
 */
export function verificarToken(req, _res, next) {
  const cabecera = req.headers.authorization ?? '';
  const [tipo, token] = cabecera.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return next(new NoAutenticadoError());
  }

  try {
    const datos = jwt.verify(token, config.jwt.secret);
    req.usuario = {
      id: datos.sub,
      rol: datos.rol,
      nombre: datos.nombre,
      idDocente: datos.idDocente ?? null,
      idAlumno: datos.idAlumno ?? null
    };
    next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return next(new NoAutenticadoError('TOKEN_EXPIRADO', 'Tu sesión expiró. Vuelve a iniciar sesión.'));
    }
    next(new NoAutenticadoError('TOKEN_INVALIDO', 'El token no es válido.'));
  }
}

/** Autorización por rol:  permitirRoles('ADMIN', 'DOCENTE') */
export const permitirRoles = (...roles) => (req, _res, next) => {
  if (!req.usuario || !roles.includes(req.usuario.rol)) {
    return next(new AccesoDenegadoError(`Esta acción solo está permitida para: ${roles.join(', ')}.`));
  }
  next();
};
