import mysql from 'mysql2/promise';
import { config } from './env.js';

/** Pool de conexiones MySQL compartido por todos los repositorios. */
export const pool = mysql.createPool({
  ...config.db,
  waitForConnections: true,
  connectionLimit: 10,
  dateStrings: true,      // DATE/TIMESTAMP como texto: evita desfases de zona horaria
  decimalNumbers: true    // DECIMAL como número
});

/** Ejecuta una función dentro de una transacción. */
export async function enTransaccion(trabajo) {
  const conexion = await pool.getConnection();
  try {
    await conexion.beginTransaction();
    const resultado = await trabajo(conexion);
    await conexion.commit();
    return resultado;
  } catch (error) {
    await conexion.rollback();
    throw error;
  } finally {
    conexion.release();
  }
}
