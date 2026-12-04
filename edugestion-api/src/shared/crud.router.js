import { Router } from 'express';
import { permitirRoles } from '../middlewares/auth.middleware.js';
import { asyncHandler } from '../utils/async-handler.js';
import { NoEncontradoError } from '../utils/errores.js';
import { idParam, validarCuerpo } from '../utils/validador.js';

/**
 * Fábrica de rutas CRUD (GET, GET/:id, POST, PUT/:id, DELETE/:id) para un repositorio.
 * Evita repetir el mismo código en cada entidad.
 *
 * @param {object} o
 * @param {import('./base.repository.js').BaseRepository} o.repositorio
 * @param {object} o.esquema          Reglas de validación del cuerpo
 * @param {string[]} o.rolesLectura   Roles que pueden consultar
 * @param {string[]} o.rolesEscritura Roles que pueden crear/editar/eliminar
 * @param {(req) => object} [o.filtros]  Filtros del listado a partir de la query
 * @param {(datos, req, id?) => Promise<void>} [o.antesDeGuardar]  Reglas de negocio
 */
export function crearRouterCrud({
  repositorio,
  esquema,
  rolesLectura = ['ADMIN'],
  rolesEscritura = ['ADMIN'],
  filtros,
  antesDeGuardar
}) {
  const router = Router();
  const leer = permitirRoles(...rolesLectura);
  const escribir = permitirRoles(...rolesEscritura);

  router.get('/', leer, asyncHandler(async (req, res) => {
    res.json(await repositorio.listar(filtros ? filtros(req) : undefined));
  }));

  router.get('/:id', leer, asyncHandler(async (req, res) => {
    const registro = await repositorio.obtener(idParam(req));
    if (!registro) throw new NoEncontradoError(repositorio.nombre);
    res.json(registro);
  }));

  router.post('/', escribir, validarCuerpo(esquema, { parcial: false }), asyncHandler(async (req, res) => {
    await antesDeGuardar?.(req.body, req);
    const id = await repositorio.crear(req.body);
    res.status(201).json(await repositorio.obtener(id));
  }));

  router.put('/:id', escribir, validarCuerpo(esquema, { parcial: true }), asyncHandler(async (req, res) => {
    const id = idParam(req);
    if (!(await repositorio.existe(id))) throw new NoEncontradoError(repositorio.nombre);
    await antesDeGuardar?.(req.body, req, id);
    await repositorio.actualizar(id, req.body);
    res.json(await repositorio.obtener(id));
  }));

  router.delete('/:id', escribir, asyncHandler(async (req, res) => {
    const id = idParam(req);
    if (!(await repositorio.eliminar(id))) throw new NoEncontradoError(repositorio.nombre);
    res.status(204).send();
  }));

  return router;
}
