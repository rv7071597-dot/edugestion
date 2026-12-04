import { pool } from '../config/db.js';
import { filaACamel } from '../utils/mapeo.js';

/**
 * Repositorio base (POO): concentra el acceso a datos común a todas las tablas.
 * Cada entidad hereda de esta clase e indica su tabla, su clave primaria y
 * qué campos del JSON (camelCase) corresponden a qué columnas (snake_case).
 * Las subclases pueden sobrescribir `consultaListado()` para agregar JOINs.
 */
export class BaseRepository {
  /**
   * @param {object} opciones
   * @param {string} opciones.tabla       Nombre de la tabla
   * @param {string} opciones.id          Columna de la clave primaria
   * @param {Record<string,string>} opciones.campos  campoJson → columna
   * @param {string} opciones.nombre      Nombre legible para mensajes ("El curso")
   */
  constructor({ tabla, id, campos, nombre }) {
    this.tabla = tabla;
    this.id = id;
    this.campos = campos;
    this.nombre = nombre;
  }

  /** SELECT base del listado; las subclases lo sobrescriben para incluir JOINs. */
  consultaListado() {
    return `SELECT * FROM ${this.tabla} t`;
  }

  /** Columna por la que se ordena el listado. */
  ordenListado() {
    return `t.${this.id} ASC`;
  }

  async listar({ where = [], params = [] } = {}, db = pool) {
    const filtro = where.length ? ` WHERE ${where.join(' AND ')}` : '';
    const [filas] = await db.query(`${this.consultaListado()}${filtro} ORDER BY ${this.ordenListado()}`, params);
    return filas.map(filaACamel);
  }

  async obtener(id, db = pool) {
    const [filas] = await db.query(`${this.consultaListado()} WHERE t.${this.id} = ?`, [id]);
    return filaACamel(filas[0]) ?? null;
  }

  /** Convierte el cuerpo de la petición en { columna: valor } con solo los campos permitidos. */
  aColumnas(datos) {
    const columnas = {};
    for (const [campo, columna] of Object.entries(this.campos)) {
      if (datos[campo] !== undefined) {
        columnas[columna] = typeof datos[campo] === 'boolean' ? Number(datos[campo]) : datos[campo];
      }
    }
    return columnas;
  }

  async crear(datos, db = pool) {
    const columnas = this.aColumnas(datos);
    const [resultado] = await db.query(`INSERT INTO ${this.tabla} SET ?`, [columnas]);
    return resultado.insertId;
  }

  async actualizar(id, datos, db = pool) {
    const columnas = this.aColumnas(datos);
    if (!Object.keys(columnas).length) return 0;
    const [resultado] = await db.query(`UPDATE ${this.tabla} SET ? WHERE ${this.id} = ?`, [columnas, id]);
    return resultado.affectedRows;
  }

  async eliminar(id, db = pool) {
    const [resultado] = await db.query(`DELETE FROM ${this.tabla} WHERE ${this.id} = ?`, [id]);
    return resultado.affectedRows;
  }

  async existe(id, db = pool) {
    const [filas] = await db.query(`SELECT 1 FROM ${this.tabla} WHERE ${this.id} = ? LIMIT 1`, [id]);
    return filas.length > 0;
  }
}
