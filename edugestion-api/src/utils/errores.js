/**
 * Jerarquía de errores HTTP (POO: herencia).
 * El middleware de errores convierte cualquier HttpError en una respuesta JSON uniforme:
 *   { "error": true, "codigo": "...", "mensaje": "...", "detalles": [...] }
 */
export class HttpError extends Error {
  constructor(status, codigo, mensaje, detalles = undefined) {
    super(mensaje);
    this.status = status;
    this.codigo = codigo;
    this.detalles = detalles;
  }
}

export class ValidacionError extends HttpError {
  constructor(detalles) {
    super(400, 'VALIDACION', 'Los datos enviados no son válidos.', detalles);
  }
}

export class NoAutenticadoError extends HttpError {
  constructor(codigo = 'TOKEN_REQUERIDO', mensaje = 'Debes iniciar sesión para acceder a este recurso.') {
    super(401, codigo, mensaje);
  }
}

export class AccesoDenegadoError extends HttpError {
  constructor(mensaje = 'No tienes permisos para realizar esta acción.') {
    super(403, 'ACCESO_DENEGADO', mensaje);
  }
}

export class NoEncontradoError extends HttpError {
  constructor(recurso = 'El recurso') {
    super(404, 'NO_ENCONTRADO', `${recurso} no existe.`);
  }
}

export class ConflictoError extends HttpError {
  constructor(mensaje) {
    super(409, 'CONFLICTO', mensaje);
  }
}

export class ReglaNegocioError extends HttpError {
  constructor(mensaje) {
    super(422, 'REGLA_NEGOCIO', mensaje);
  }
}
