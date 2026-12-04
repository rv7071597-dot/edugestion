/**
 * Crea la base de datos y carga los datos de ejemplo ejecutando
 * database/schema.sql y database/seed.sql.
 *   npm run db:init
 * (Alternativa: importar ambos archivos desde phpMyAdmin o MySQL Workbench.)
 */
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mysql from 'mysql2/promise';
import { config } from '../src/config/env.js';

const raiz = path.dirname(path.dirname(fileURLToPath(import.meta.url)));

async function ejecutar(conexion, archivo, nombreBd) {
  let sql = await readFile(path.join(raiz, 'database', archivo), 'utf8');
  // Permite usar otro nombre de base de datos (por ejemplo, para las pruebas)
  sql = sql.replaceAll('edugestion_db', nombreBd);
  await conexion.query(sql);
  console.log(`✔ ${archivo} ejecutado`);
}

async function main() {
  const nombreBd = process.argv[2] ?? config.db.database;
  const conexion = await mysql.createConnection({
    host: config.db.host,
    port: config.db.port,
    user: config.db.user,
    password: config.db.password,
    multipleStatements: true
  });

  try {
    await ejecutar(conexion, 'schema.sql', nombreBd);
    await ejecutar(conexion, 'seed.sql', nombreBd);
    console.log(`\nBase de datos "${nombreBd}" lista.`);
  } finally {
    await conexion.end();
  }
}

main().catch(error => {
  console.error('✖ No se pudo inicializar la base de datos:', error.message);
  console.error('  Revisa que MySQL esté encendido y los datos de conexión del archivo .env');
  process.exit(1);
});
