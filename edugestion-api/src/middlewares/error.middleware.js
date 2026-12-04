import { HttpError } from '../utils/errores.js';

/** Respuesta 404 para rutas de la API que no existen. */
export function rutaNoEncontrada(req, res) {
  res.status(404).json({
    error: true,
    codigo: 'RUTA_NO_ENCONTRADA',
    mensaje: `La ruta ${req.method} ${req.originalUrl} no existe.`
  });
}

/** Traduce los errores de MySQL más comunes a respuestas HTTP comprensibles. */
function traducirErrorMysql(error) {
  switch (error.code) {
    case 'ER_DUP_ENTRY':
      return new HttpError(409, 'DUPLICADO', duplicado(error.sqlMessage));
    case 'ER_ROW_IS_REFERENCED_2':
      return new HttpError(409, 'EN_USO', 'No se puede eliminar porque tiene registros relacionados.');
    case 'ER_NO_REFERENCED_ROW_2':
      return new HttpError(400, 'REFERENCIA_INVALIDA', 'Alguno de los registros relacionados no existe.');
    case 'ER_CHECK_CONSTRAINT_VIOLATED':
    case 'ER_CONSTRAINT_FAILED':
      return new HttpError(400, 'VALIDACION', 'Algún valor está fuera del rango permitido.');
    case 'ECONNREFUSED':
    case 'ER_ACCESS_DENIED_ERROR':
    case 'ER_BAD_DB_ERROR':
      return new HttpError(503, 'BD_NO_DISPONIBLE', 'No se pudo conectar con la base de datos.');
    default:
      return null;
  }
}

function duplicado(mensaje = '') {
  if (mensaje.includes('uk_usuario_email')) return 'Ya existe un usuario con ese correo.';
  if (mensaje.includes('uk_usuario_dni')) return 'Ya existe un usuario con ese DNI.';
  if (mensaje.includes('uk_matricula')) return 'El alumno ya está matriculado en esa sección.';
  if (mensaje.includes('uk_asignacion')) return 'El docente ya está asignado a ese curso.';
  if (mensaje.includes('uk_nota_evaluacion')) return 'El alumno ya tiene una evaluación con ese nombre en el curso.';
  if (mensaje.includes('uk_seccion_periodo')) return 'Ya existe esa sección en el mismo periodo académico.';
  if (mensaje.includes('uk_rol_nombre')) return 'Ya existe un rol con ese nombre.';
  return 'El registro ya existe.';
}

// eslint-disable-next-line no-unused-vars
export function manejadorErrores(error, _req, res, _next) {
  const http = error instanceof HttpError ? error : traducirErrorMysql(error);

  if (!http) {
    console.error('[ERROR]', error);
    return res.status(500).json({ error: true, codigo: 'ERROR_INTERNO', mensaje: 'Ocurrió un error inesperado en el servidor.' });
  }

  res.status(http.status).json({
    error: true,
    codigo: http.codigo,
    mensaje: http.message,
    ...(http.detalles ? { detalles: http.detalles } : {})
  });
}
