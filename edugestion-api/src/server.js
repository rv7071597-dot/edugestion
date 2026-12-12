import { pool } from './config/db.js';
import { config } from './config/env.js';
import { app } from './app.js';

try {
  await pool.query('SELECT 1');
  console.log(`✔ Conectado a MySQL (${config.db.database})`);
} catch (error) {
  console.warn(`⚠ No se pudo conectar a MySQL: ${error.message}`);
  console.warn('  Revisa que MySQL esté encendido y ejecuta "npm run db:init" la primera vez.');
}

app.listen(config.port, () => {
  console.log(`✔ EduGestión API escuchando en http://localhost:${config.port}/api`);
  console.log(`✔ Swagger (documentación): http://localhost:${config.port}/api/docs`);
});
