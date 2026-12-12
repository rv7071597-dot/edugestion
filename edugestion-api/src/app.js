import cors from 'cors';
import express from 'express';
import swaggerUi from 'swagger-ui-express';
import { config } from './config/env.js';
import { openapi } from './docs/openapi.js';
import { verificarToken } from './middlewares/auth.middleware.js';
import { manejadorErrores, rutaNoEncontrada } from './middlewares/error.middleware.js';
import { alumnosRouter } from './modules/alumnos/alumnos.module.js';
import { asignacionesRouter } from './modules/asignaciones/asignaciones.module.js';
import { authRouter } from './modules/auth/auth.module.js';
import { cursosRouter } from './modules/cursos/cursos.module.js';
import { dashboardRouter } from './modules/dashboard/dashboard.module.js';
import { docentesRouter } from './modules/docentes/docentes.module.js';
import { matriculasRouter } from './modules/matriculas/matriculas.module.js';
import { notasRouter } from './modules/notas/notas.module.js';
import { rolesRouter } from './modules/roles/roles.module.js';
import { seccionesRouter } from './modules/secciones/secciones.module.js';
import { usuariosRouter } from './modules/usuarios/usuarios.module.js';

export const app = express();

app.use(cors({ origin: config.corsOrigin }));
app.use(express.json({ limit: '1mb' }));

// Rutas públicas
app.get('/api/salud', (_req, res) => res.json({ estado: 'ok', servicio: 'EduGestión API', fecha: new Date().toISOString() }));
app.use('/api/auth', authRouter);

// Documentación interactiva (Swagger UI): http://localhost:3000/api/docs
app.get('/api/docs.json', (_req, res) => res.json(openapi));
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openapi, {
  customSiteTitle: 'EduGestión API · Swagger',
  swaggerOptions: { persistAuthorization: true, docExpansion: 'none' }
}));

// A partir de aquí, todas las rutas requieren un token JWT válido
const api = express.Router();
api.use(verificarToken);
api.use('/dashboard', dashboardRouter);
api.use('/roles', rolesRouter);
api.use('/usuarios', usuariosRouter);
api.use('/docentes', docentesRouter);
api.use('/alumnos', alumnosRouter);
api.use('/secciones', seccionesRouter);
api.use('/cursos', cursosRouter);
api.use('/matriculas', matriculasRouter);
api.use('/asignaciones', asignacionesRouter);
api.use('/notas', notasRouter);
app.use('/api', api);

app.use(rutaNoEncontrada);
app.use(manejadorErrores);
