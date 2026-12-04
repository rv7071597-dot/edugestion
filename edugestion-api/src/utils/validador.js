import { ValidacionError } from './errores.js';

/**
 * Validador declarativo y reutilizable.
 * Cada esquema define reglas por campo:
 *   { campo: { requerido, tipo: 'texto'|'entero'|'numero'|'email'|'fecha'|'booleano', min, max, longitudMin, longitudMax, patron, valores } }
 * - En modo "parcial" (PUT) solo se validan los campos enviados.
 */
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;

function validarCampo(nombre, valor, regla) {
  const errores = [];
  const etiqueta = regla.etiqueta ?? nombre;

  switch (regla.tipo) {
    case 'entero':
      if (!Number.isInteger(Number(valor))) errores.push(`${etiqueta} debe ser un número entero.`);
      break;
    case 'numero':
      if (Number.isNaN(Number(valor))) errores.push(`${etiqueta} debe ser un número.`);
      break;
    case 'email':
      if (!EMAIL.test(String(valor))) errores.push(`${etiqueta} no tiene un formato de correo válido.`);
      break;
    case 'fecha':
      if (!FECHA.test(String(valor)) || Number.isNaN(Date.parse(valor))) errores.push(`${etiqueta} debe tener el formato AAAA-MM-DD.`);
      break;
    case 'booleano':
      if (![true, false, 0, 1, '0', '1'].includes(valor)) errores.push(`${etiqueta} debe ser verdadero o falso.`);
      break;
    default:
      if (typeof valor !== 'string') errores.push(`${etiqueta} debe ser texto.`);
  }

  if (errores.length) return errores;

  const texto = String(valor);
  if (regla.longitudMin !== undefined && texto.trim().length < regla.longitudMin) {
    errores.push(`${etiqueta} debe tener al menos ${regla.longitudMin} caracteres.`);
  }
  if (regla.longitudMax !== undefined && texto.length > regla.longitudMax) {
    errores.push(`${etiqueta} admite como máximo ${regla.longitudMax} caracteres.`);
  }
  if (regla.min !== undefined && Number(valor) < regla.min) errores.push(`${etiqueta} debe ser mayor o igual a ${regla.min}.`);
  if (regla.max !== undefined && Number(valor) > regla.max) errores.push(`${etiqueta} debe ser menor o igual a ${regla.max}.`);
  if (regla.patron && !regla.patron.test(texto)) errores.push(regla.mensajePatron ?? `${etiqueta} no tiene un formato válido.`);
  if (regla.valores && !regla.valores.includes(valor)) errores.push(`${etiqueta} debe ser uno de: ${regla.valores.join(', ')}.`);

  return errores;
}

export function validar(datos, esquema, { parcial = false } = {}) {
  const errores = [];

  for (const [campo, regla] of Object.entries(esquema)) {
    const valor = datos?.[campo];
    const vacio = valor === undefined || valor === null || valor === '';

    if (vacio) {
      if (regla.requerido && !parcial) errores.push({ campo, mensaje: `${regla.etiqueta ?? campo} es obligatorio.` });
      continue;
    }
    for (const mensaje of validarCampo(campo, valor, regla)) {
      errores.push({ campo, mensaje });
    }
  }

  if (errores.length) throw new ValidacionError(errores);
}

/** Middleware de validación del cuerpo de la petición. */
export const validarCuerpo = (esquema, opciones) => (req, _res, next) => {
  try {
    validar(req.body, esquema, { parcial: opciones?.parcial ?? req.method === 'PUT' });
    next();
  } catch (error) {
    next(error);
  }
};

/** Valida que el parámetro :id de la ruta sea un entero positivo. */
export function idParam(req) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    throw new ValidacionError([{ campo: 'id', mensaje: 'El id debe ser un entero positivo.' }]);
  }
  return id;
}
