# EduGestión API · Backend REST (Node.js + Express + MySQL + JWT)

API REST del sistema de gestión académica **EduGestión**. Administra las 9 tablas del modelo (rol, usuario, docente, alumno, seccion, curso, matricula, asignacion_curso, nota_curso), autentica con **JWT** y aplica permisos según el rol: **ADMIN**, **DOCENTE** y **ALUMNO**.

## Requisitos

| Herramienta | Versión |
|---|---|
| Node.js | 20 o superior (probado con 22) |
| MySQL | 8.x (o MariaDB 10.6+, por ejemplo con XAMPP) |

## Instalación y ejecución

```bash
cd edugestion-api
npm install
```

1. **Configura la conexión.** Copia `.env.example` como `.env` y ajusta `DB_USER` y `DB_PASSWORD`. Con XAMPP los valores por defecto son `root` y una contraseña vacía.
2. **Crea la base de datos y los datos de ejemplo**, con MySQL encendido:
   ```bash
   npm run db:init
   ```
   También puedes importar `database/schema.sql` y luego `database/seed.sql` desde phpMyAdmin o MySQL Workbench.
3. **Inicia la API:**
   ```bash
   npm start          # http://localhost:3000/api
   npm run dev        # modo desarrollo (se reinicia al guardar)
   ```
4. Comprueba que responde en `GET http://localhost:3000/api/salud`.

### Cuentas de prueba

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@edugestion.pe | Admin123* |
| Docente | patricia.gomez@edugestion.pe | Docente123* |
| Docente | carlos.ramirez@edugestion.pe | Docente123* |
| Alumno | ana.torres@edugestion.pe | Alumno123* |
| Alumno inactivo (no puede ingresar) | hugo.espinoza@edugestion.pe | Alumno123* |


## Documentación con Swagger

Con la API encendida (`npm start`), abre **http://localhost:3000/api/docs**. Ahí están los 46 endpoints con sus datos de entrada, respuestas y códigos de error, y se pueden probar desde el navegador:

1. En **Auth → POST /auth/login** pulsa **Try it out → Execute** (ya trae el usuario administrador) y copia el `token` de la respuesta.
2. Pulsa **Authorize**, pega el token y confirma.
3. Prueba cualquier endpoint: todas las peticiones llevan `Authorization: Bearer <token>`.

La especificación OpenAPI 3 está en `src/docs/openapi.js` y también se puede descargar en `http://localhost:3000/api/docs.json`.
## Pruebas

```bash
npm test
```

Ejecuta **32 pruebas funcionales** (node:test + supertest). Usan una base de datos aparte, `edugestion_test`, que se crea sola. Cubren el login, el token expirado o inválido, los permisos por rol, el CRUD de usuarios y cursos, las reglas de notas (plan de 3 evaluaciones, evaluaciones pendientes, máximo 3 notas y ponderaciones que suman 100 %), las matrículas duplicadas y las rutas 404.

## Estructura

```
edugestion-api/
├── database/
│   ├── schema.sql          9 tablas con claves foráneas, únicas y CHECK
│   └── seed.sql            datos de ejemplo
├── scripts/init-db.js      crea la base de datos (npm run db:init)
├── src/
│   ├── config/             variables de entorno y pool de MySQL
│   ├── middlewares/        verificarToken (JWT), permitirRoles, manejador de errores
│   ├── shared/
│   │   ├── base.repository.js   clase base de acceso a datos (POO, herencia)
│   │   ├── crud.router.js       fábrica de rutas CRUD
│   │   └── acceso.js            reglas de acceso por rol a nivel de registro
│   ├── modules/            un módulo por entidad (rutas + repositorio)
│   │   ├── auth  usuarios  roles  docentes  alumnos  secciones
│   │   └── cursos  matriculas  asignaciones  notas  dashboard
│   ├── utils/              errores HTTP, validador y mapeo snake_case ↔ camelCase
│   ├── app.js              configuración de Express y rutas
│   └── server.js           arranque
└── test/api.test.js        pruebas funcionales
```

## Endpoints

Todas las rutas, salvo `/auth/login` y `/salud`, requieren la cabecera `Authorization: Bearer <token>`.

| Método | Ruta | Roles | Descripción |
|---|---|---|---|
| POST | `/api/auth/login` | público | `{ email, password }` → `{ token, tipo, expiraEn, expiraEl, usuario }` |
| GET | `/api/auth/perfil` | todos | Usuario dueño del token |
| GET | `/api/dashboard` | todos | Resumen distinto según el rol |
| GET, POST, PUT, DELETE | `/api/usuarios[/:id]` | ADMIN | CRUD de usuarios; crea el perfil de docente o alumno en una transacción. Filtros: `?rol=&estado=&q=` |
| GET, POST, PUT, DELETE | `/api/roles[/:id]` | ADMIN | Roles |
| GET | `/api/docentes[/:id]` | ADMIN | Docentes con su número de cursos |
| GET | `/api/alumnos` | ADMIN, DOCENTE | El docente solo ve los alumnos de sus cursos |
| GET | `/api/alumnos/:id` | todos* | Ficha con cursos y notas (el alumno solo ve la suya) |
| GET, POST, PUT, DELETE | `/api/secciones[/:id]` | lectura: ADMIN, DOCENTE · escritura: ADMIN | Secciones |
| GET | `/api/cursos` | todos | ADMIN: todos · DOCENTE: los que dicta · ALUMNO: los de su sección |
| GET | `/api/cursos/:id` | todos* | Detalle (403 si no es su curso) |
| GET | `/api/cursos/:id/alumnos` | ADMIN, DOCENTE | Alumnos con notas, promedio y estado académico |
| POST, PUT, DELETE | `/api/cursos[/:id]` | ADMIN | CRUD de cursos |
| GET, POST, PUT, DELETE | `/api/matriculas[/:id]` | ADMIN | Valida la capacidad de la sección y evita duplicados |
| GET, POST, PUT, DELETE | `/api/asignaciones[/:id]` | ADMIN | Docente ↔ curso |
| GET | `/api/notas?idCurso=&idAlumno=` | todos* | Filtrado según el rol |
| GET | `/api/notas/mis-notas` | ALUMNO | Notas, evaluaciones pendientes, promedio por curso y promedio general |
| GET | `/api/notas/plan` | todos | Plan de evaluación: parcial 1 (30 %), parcial 2 (30 %) y final (40 %) |
| POST, PUT, DELETE | `/api/notas[/:id]` | ADMIN, DOCENTE del curso | Solo evaluaciones del plan; cada una se califica una vez (máximo 3 por alumno y curso) |

### Formato de error

```json
{ "error": true, "codigo": "TOKEN_EXPIRADO", "mensaje": "Tu sesión expiró. Vuelve a iniciar sesión." }
```

| Código HTTP | Códigos |
|---|---|
| 400 | `VALIDACION` (con `detalles` por campo) |
| 401 | `TOKEN_REQUERIDO`, `TOKEN_EXPIRADO`, `TOKEN_INVALIDO`, `CREDENCIALES_INVALIDAS` |
| 403 | `ACCESO_DENEGADO` |
| 404 | `NO_ENCONTRADO`, `RUTA_NO_ENCONTRADA` |
| 409 | `DUPLICADO`, `EN_USO` |
| 422 | `REGLA_NEGOCIO` |

## Plan de evaluación

Cada curso evalúa a sus alumnos con 3 evaluaciones fijas (`src/shared/plan-evaluacion.js`):

| Evaluación | Ponderación |
|---|---|
| Evaluación parcial 1 | 30 % |
| Evaluación parcial 2 | 30 % |
| Evaluación final | 40 % |

Todo alumno matriculado, incluso uno recién creado, tiene las 3. Las que todavía no tienen nota en `nota_curso` se devuelven con estado `PENDIENTE` (en `GET /api/cursos/:id/alumnos`, `GET /api/notas/mis-notas` y la ficha del alumno), y el dashboard del docente muestra cuántas evaluaciones le faltan calificar. No se usan tablas adicionales.
