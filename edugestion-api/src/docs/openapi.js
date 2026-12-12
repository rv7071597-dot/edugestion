/**
 * Especificación OpenAPI 3 de la API de EduGestión.
 * Se publica con Swagger UI en  GET /api/docs  (JSON en GET /api/docs.json).
 */
import { config } from '../config/env.js';

// ---------- Ayudantes para no repetir ----------
const ref = nombre => ({ $ref: `#/components/schemas/${nombre}` });
const json = schema => ({ 'application/json': { schema } });
const lista = nombre => ({ type: 'array', items: ref(nombre) });
const idPath = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 }, example: 1 };
const query = (name, descripcion, type = 'integer', extra = {}) => ({ name, in: 'query', required: false, description: descripcion, schema: { type, ...extra } });

const errores = (...codigos) => Object.fromEntries(codigos.map(c => [c, { $ref: `#/components/responses/E${c}` }]));
const ok = (descripcion, schema, codigo = 200) => ({ [codigo]: { description: descripcion, content: json(schema) } });
const sinContenido = { 204: { description: 'Eliminado (sin contenido)' } };
const cuerpo = (schema, ejemplo) => ({ required: true, content: { 'application/json': { schema, ...(ejemplo ? { example: ejemplo } : {}) } } });

/** Genera las 5 operaciones CRUD estándar de un recurso. */
function crud({ tag, recurso, schema, schemaForm, lectura, escritura, filtros = [], ejemplo }) {
  const leer = `Roles: ${lectura}`;
  const escribir = `Roles: ${escritura}`;
  return {
    [`/${recurso}`]: {
      get: { tags: [tag], summary: `Listar ${tag.toLowerCase()}`, description: leer, parameters: filtros, responses: { ...ok('Lista', lista(schema)), ...errores(401, 403) } },
      post: { tags: [tag], summary: `Registrar ${tag.toLowerCase()}`, description: escribir, requestBody: cuerpo(ref(schemaForm), ejemplo), responses: { ...ok('Creado', ref(schema), 201), ...errores(400, 401, 403, 409, 422) } }
    },
    [`/${recurso}/{id}`]: {
      get: { tags: [tag], summary: 'Obtener por id', description: leer, parameters: [idPath], responses: { ...ok('Registro', ref(schema)), ...errores(401, 403, 404) } },
      put: { tags: [tag], summary: 'Actualizar (parcial)', description: `${escribir}. Solo se envían los campos que cambian.`, parameters: [idPath], requestBody: cuerpo(ref(schemaForm), ejemplo), responses: { ...ok('Actualizado', ref(schema)), ...errores(400, 401, 403, 404, 409, 422) } },
      delete: { tags: [tag], summary: 'Eliminar', description: escribir, parameters: [idPath], responses: { ...sinContenido, ...errores(401, 403, 404, 409) } }
    }
  };
}

// ---------- Esquemas ----------
const schemas = {
  Estado: { type: 'integer', enum: [0, 1], description: '1 = activo, 0 = inactivo', example: 1 },
  Error: {
    type: 'object',
    properties: {
      error: { type: 'boolean', example: true },
      codigo: { type: 'string', example: 'TOKEN_EXPIRADO' },
      mensaje: { type: 'string', example: 'Tu sesión expiró. Inicia sesión nuevamente.' },
      detalles: { type: 'object', additionalProperties: { type: 'string' }, example: { email: 'El correo no es válido.' } }
    }
  },
  LoginForm: {
    type: 'object', required: ['email', 'password'],
    properties: { email: { type: 'string', format: 'email', example: 'admin@edugestion.pe' }, password: { type: 'string', example: 'Admin123*' } }
  },
  UsuarioSesion: {
    type: 'object',
    properties: {
      id: { type: 'integer', example: 1 }, dni: { type: 'string', example: '40123456' }, nombre: { type: 'string', example: 'Rosa' }, apellido: { type: 'string', example: 'Medina Paredes' },
      email: { type: 'string', example: 'admin@edugestion.pe' }, rol: { type: 'string', enum: ['ADMIN', 'DOCENTE', 'ALUMNO'] },
      idDocente: { type: 'integer', nullable: true }, idAlumno: { type: 'integer', nullable: true }
    }
  },
  LoginRespuesta: {
    type: 'object',
    properties: {
      token: { type: 'string', description: 'JWT para el encabezado Authorization: Bearer <token>', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
      tipo: { type: 'string', example: 'Bearer' }, expiraEn: { type: 'integer', description: 'Segundos de vigencia', example: 7200 },
      expiraEl: { type: 'string', format: 'date-time', example: '2026-12-12T03:42:47.000Z' },
      usuario: ref('UsuarioSesion')
    }
  },
  Rol: { type: 'object', properties: { idRol: { type: 'integer' }, nombreRol: { type: 'string', example: 'DOCENTE' }, descripcion: { type: 'string' }, totalUsuarios: { type: 'integer' } } },
  RolForm: { type: 'object', required: ['nombreRol'], properties: { nombreRol: { type: 'string', pattern: '^[A-Z_]+$', example: 'COORDINADOR' }, descripcion: { type: 'string', example: 'Coordina las secciones' } } },
  Usuario: {
    type: 'object',
    properties: {
      idUsuario: { type: 'integer' }, dni: { type: 'string' }, nombre: { type: 'string' }, apellido: { type: 'string' }, email: { type: 'string' },
      estado: ref('Estado'), idRol: { type: 'integer' }, nombreRol: { type: 'string' }, fechaCreacion: { type: 'string' },
      idDocente: { type: 'integer', nullable: true }, especialidad: { type: 'string', nullable: true }, gradoAcademico: { type: 'string', nullable: true },
      idAlumno: { type: 'integer', nullable: true }, dniApoderado: { type: 'string', nullable: true }, fechaNacimiento: { type: 'string', format: 'date', nullable: true },
      telefono: { type: 'string', nullable: true }
    }
  },
  UsuarioForm: {
    type: 'object', required: ['dni', 'nombre', 'apellido', 'email', 'idRol', 'password'],
    description: 'Si el rol es DOCENTE o ALUMNO, su perfil se crea en la misma transacción. En PUT todos los campos son opcionales.',
    properties: {
      dni: { type: 'string', pattern: '^\\d{8}$' }, nombre: { type: 'string', minLength: 2, maxLength: 100 }, apellido: { type: 'string', minLength: 2, maxLength: 100 },
      email: { type: 'string', format: 'email' }, password: { type: 'string', description: 'Mínimo 8 caracteres, con mayúscula, minúscula y número' },
      idRol: { type: 'integer', description: '1 = ADMIN, 2 = DOCENTE, 3 = ALUMNO' }, estado: { type: 'boolean' },
      especialidad: { type: 'string', description: 'Solo DOCENTE' }, gradoAcademico: { type: 'string', description: 'Solo DOCENTE' },
      dniApoderado: { type: 'string', pattern: '^\\d{8}$', description: 'Solo ALUMNO' }, fechaNacimiento: { type: 'string', format: 'date', description: 'Solo ALUMNO' },
      telefono: { type: 'string', pattern: '^9\\d{8}$' }
    }
  },
  Docente: { type: 'object', properties: { idDocente: { type: 'integer' }, idUsuario: { type: 'integer' }, dni: { type: 'string' }, nombre: { type: 'string' }, apellido: { type: 'string' }, email: { type: 'string' }, especialidad: { type: 'string' }, gradoAcademico: { type: 'string' }, telefono: { type: 'string' }, estado: ref('Estado'), totalCursos: { type: 'integer' } } },
  Alumno: { type: 'object', properties: { idAlumno: { type: 'integer' }, idUsuario: { type: 'integer' }, dni: { type: 'string' }, nombre: { type: 'string' }, apellido: { type: 'string' }, email: { type: 'string' }, dniApoderado: { type: 'string' }, telefono: { type: 'string' }, fechaNacimiento: { type: 'string', format: 'date' }, estado: ref('Estado'), secciones: { type: 'string', nullable: true } } },
  FichaAlumno: { allOf: [ref('Alumno'), { type: 'object', properties: { cursos: lista('CursoConNotas') } }] },
  Seccion: { type: 'object', properties: { idSeccion: { type: 'integer' }, nombreSeccion: { type: 'string' }, periodoAcademico: { type: 'string' }, capacidadMaxima: { type: 'integer' }, estado: ref('Estado'), totalMatriculados: { type: 'integer' }, totalCursos: { type: 'integer' } } },
  SeccionForm: {
    type: 'object', required: ['nombreSeccion', 'periodoAcademico', 'capacidadMaxima'],
    properties: { nombreSeccion: { type: 'string', example: 'DSI-5A' }, periodoAcademico: { type: 'string', pattern: '^\\d{4}-(I|II|III)$', example: '2026-II' }, capacidadMaxima: { type: 'integer', minimum: 1, maximum: 100, example: 30 }, estado: { type: 'boolean', example: true } }
  },
  Curso: { type: 'object', properties: { idCurso: { type: 'integer' }, idSeccion: { type: 'integer' }, nombre: { type: 'string' }, descripcion: { type: 'string' }, estado: ref('Estado'), fechaCreacion: { type: 'string' }, nombreSeccion: { type: 'string' }, periodoAcademico: { type: 'string' }, docentes: { type: 'string', nullable: true }, totalAlumnos: { type: 'integer' } } },
  CursoForm: {
    type: 'object', required: ['idSeccion', 'nombre'],
    properties: { idSeccion: { type: 'integer', example: 1 }, nombre: { type: 'string', minLength: 3, example: 'Diseño UX/UI' }, descripcion: { type: 'string', example: 'Fundamentos de experiencia de usuario' }, estado: { type: 'boolean', example: true } }
  },
  Matricula: { type: 'object', properties: { idMatricula: { type: 'integer' }, idAlumno: { type: 'integer' }, idSeccion: { type: 'integer' }, fechaMatricula: { type: 'string', format: 'date' }, estado: ref('Estado'), alumno: { type: 'string' }, dni: { type: 'string' }, nombreSeccion: { type: 'string' }, periodoAcademico: { type: 'string' } } },
  MatriculaForm: {
    type: 'object', required: ['idAlumno', 'idSeccion', 'fechaMatricula'],
    description: 'No puede repetirse (alumno + sección) ni superar la capacidad de la sección.',
    properties: { idAlumno: { type: 'integer', example: 5 }, idSeccion: { type: 'integer', example: 2 }, fechaMatricula: { type: 'string', format: 'date', example: '2026-08-20' }, estado: { type: 'boolean', example: true } }
  },
  Asignacion: { type: 'object', properties: { idAsignacion: { type: 'integer' }, idDocente: { type: 'integer' }, idCurso: { type: 'integer' }, estado: ref('Estado'), fechaAsignacion: { type: 'string' }, docente: { type: 'string' }, curso: { type: 'string' }, nombreSeccion: { type: 'string' }, periodoAcademico: { type: 'string' } } },
  AsignacionForm: { type: 'object', required: ['idDocente', 'idCurso'], properties: { idDocente: { type: 'integer', example: 2 }, idCurso: { type: 'integer', example: 6 }, estado: { type: 'boolean', example: true } } },
  Nota: { type: 'object', properties: { idNota: { type: 'integer' }, idCurso: { type: 'integer' }, idAlumno: { type: 'integer' }, nombreEvaluacion: { type: 'string' }, calificacion: { type: 'number' }, ponderacion: { type: 'number' }, fechaRegistro: { type: 'string' }, curso: { type: 'string' }, alumno: { type: 'string' } } },
  NotaForm: {
    type: 'object', required: ['idCurso', 'idAlumno', 'nombreEvaluacion', 'calificacion'],
    description: 'nombreEvaluacion debe ser una del plan. La ponderación la fija el plan (si se envía, se ignora). Cada evaluación se califica una sola vez por alumno.',
    properties: {
      idCurso: { type: 'integer', example: 1 }, idAlumno: { type: 'integer', example: 5 },
      nombreEvaluacion: { type: 'string', enum: ['Evaluación parcial 1', 'Evaluación parcial 2', 'Evaluación final'], example: 'Evaluación parcial 1' },
      calificacion: { type: 'number', minimum: 0, maximum: 20, example: 16 },
      ponderacion: { type: 'number', description: 'Opcional: la toma del plan (30, 30 o 40)' }
    }
  },
  EvaluacionPlan: { type: 'object', properties: { orden: { type: 'integer', example: 1 }, nombre: { type: 'string', example: 'Evaluación parcial 1' }, ponderacion: { type: 'number', example: 30 } } },
  EvaluacionEstado: {
    allOf: [ref('EvaluacionPlan'), {
      type: 'object',
      properties: { estado: { type: 'string', enum: ['CALIFICADA', 'PENDIENTE'] }, idNota: { type: 'integer', nullable: true }, calificacion: { type: 'number', nullable: true } }
    }]
  },
  AlumnoConNotas: {
    allOf: [ref('Alumno'), {
      type: 'object',
      properties: {
        notas: lista('Nota'), evaluaciones: lista('EvaluacionEstado'), pendientes: { type: 'integer', example: 1 },
        promedio: { type: 'number', nullable: true, example: 15.4 }, estadoAcademico: { type: 'string', enum: ['APROBADO', 'DESAPROBADO', 'SIN_NOTAS'] }
      }
    }]
  },
  CursoConNotas: {
    allOf: [ref('Curso'), {
      type: 'object',
      properties: { notas: lista('Nota'), evaluaciones: lista('EvaluacionEstado'), pendientes: { type: 'integer' }, promedio: { type: 'number', nullable: true }, estadoAcademico: { type: 'string', enum: ['APROBADO', 'DESAPROBADO', 'SIN_NOTAS'] } }
    }]
  },
  MisNotas: { type: 'object', properties: { cursos: lista('CursoConNotas'), promedioGeneral: { type: 'number', nullable: true, example: 15.1 } } },
  Dashboard: { type: 'object', description: 'El contenido depende del rol: totales del sistema (ADMIN), cursos y evaluaciones por calificar (DOCENTE) o avance propio (ALUMNO).', properties: { rol: { type: 'string', enum: ['ADMIN', 'DOCENTE', 'ALUMNO'] }, totales: { type: 'object', additionalProperties: { type: 'number' } } }, additionalProperties: true }
};

const respuestaError = (descripcion, codigo, mensaje) => ({ description: descripcion, content: { 'application/json': { schema: ref('Error'), example: { error: true, codigo, mensaje } } } });

// ---------- Documento ----------
export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'EduGestión API',
    version: '1.0.0',
    description: [
      'API REST del sistema de gestión académica **EduGestión** (Node.js + Express + MySQL).',
      '',
      '**Cómo probar con el token:**',
      '1. Ejecuta `POST /auth/login` con un usuario de prueba y copia el `token` de la respuesta.',
      '2. Pulsa **Authorize** (arriba a la derecha), pega el token y confirma.',
      '3. Desde ese momento, todas las peticiones llevan `Authorization: Bearer <token>`.',
      '',
      '| Rol | Correo | Contraseña |',
      '|---|---|---|',
      '| ADMIN | admin@edugestion.pe | Admin123* |',
      '| DOCENTE | patricia.gomez@edugestion.pe | Docente123* |',
      '| ALUMNO | ana.torres@edugestion.pe | Alumno123* |'
    ].join('\n')
  },
  servers: [{ url: '/api', description: `Servidor local (http://localhost:${config.port}/api)` }],
  tags: [
    { name: 'Auth', description: 'Inicio de sesión y perfil (JWT)' },
    { name: 'Dashboard', description: 'Resumen según el rol' },
    { name: 'Usuarios', description: 'Gestión de usuarios (ADMIN)' },
    { name: 'Roles' }, { name: 'Docentes' }, { name: 'Alumnos' }, { name: 'Secciones' }, { name: 'Cursos' },
    { name: 'Matrículas' }, { name: 'Asignaciones' },
    { name: 'Notas', description: 'Plan de 3 evaluaciones: parcial 1 (30 %), parcial 2 (30 %) y final (40 %)' },
    { name: 'Sistema' }
  ],
  security: [{ bearerAuth: [] }],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Token obtenido en POST /auth/login' } },
    schemas,
    responses: {
      E400: respuestaError('Datos inválidos', 'VALIDACION', 'Revisa los campos marcados.'),
      E401: respuestaError('No autorizado', 'TOKEN_EXPIRADO', 'Token requerido, expirado o inválido.'),
      E403: respuestaError('Acceso denegado', 'ACCESO_DENEGADO', 'Tu rol no tiene permiso para esta acción.'),
      E404: respuestaError('No encontrado', 'NO_ENCONTRADO', 'El recurso no existe.'),
      E409: respuestaError('Conflicto', 'DUPLICADO', 'El registro ya existe o está en uso.'),
      E422: respuestaError('Regla de negocio', 'REGLA_NEGOCIO', 'La operación no cumple una regla del sistema.')
    }
  },
  paths: {
    '/salud': {
      get: { tags: ['Sistema'], summary: 'Estado de la API', security: [], responses: ok('API en línea', { type: 'object', properties: { estado: { type: 'string', example: 'ok' }, servicio: { type: 'string' }, fecha: { type: 'string' } } }) }
    },
    '/auth/login': {
      post: {
        tags: ['Auth'], summary: 'Iniciar sesión y obtener el token JWT', security: [],
        requestBody: cuerpo(ref('LoginForm'), { email: 'admin@edugestion.pe', password: 'Admin123*' }),
        responses: { ...ok('Token y datos del usuario', ref('LoginRespuesta')), 400: { $ref: '#/components/responses/E400' }, 401: respuestaError('Credenciales inválidas', 'CREDENCIALES_INVALIDAS', 'Correo o contraseña incorrectos.') }
      }
    },
    '/auth/perfil': {
      get: { tags: ['Auth'], summary: 'Datos del usuario del token', responses: { ...ok('Usuario autenticado', ref('UsuarioSesion')), ...errores(401) } }
    },
    '/dashboard': {
      get: { tags: ['Dashboard'], summary: 'Resumen del usuario según su rol', responses: { ...ok('Resumen', ref('Dashboard')), ...errores(401) } }
    },
    '/usuarios': {
      get: {
        tags: ['Usuarios'], summary: 'Listar usuarios', description: 'Roles: ADMIN',
        parameters: [query('rol', 'ADMIN, DOCENTE o ALUMNO', 'string', { enum: ['ADMIN', 'DOCENTE', 'ALUMNO'] }), query('estado', '1 activo, 0 inactivo', 'integer', { enum: [0, 1] }), query('q', 'Busca en nombre, apellido, correo o DNI', 'string')],
        responses: { ...ok('Lista', lista('Usuario')), ...errores(401, 403) }
      },
      post: {
        tags: ['Usuarios'], summary: 'Registrar usuario (y su perfil)', description: 'Roles: ADMIN',
        requestBody: cuerpo(ref('UsuarioForm'), { dni: '72345688', nombre: 'Mario', apellido: 'Quispe Rojas', email: 'mario.quispe@edugestion.pe', password: 'Alumno123*', idRol: 3, dniApoderado: '41239876', fechaNacimiento: '2004-05-12', telefono: '987654321' }),
        responses: { ...ok('Creado', ref('Usuario'), 201), ...errores(400, 401, 403, 409) }
      }
    },
    '/usuarios/{id}': {
      get: { tags: ['Usuarios'], summary: 'Obtener usuario', description: 'Roles: ADMIN', parameters: [idPath], responses: { ...ok('Usuario', ref('Usuario')), ...errores(401, 403, 404) } },
      put: { tags: ['Usuarios'], summary: 'Actualizar usuario (parcial)', description: 'Roles: ADMIN', parameters: [idPath], requestBody: cuerpo(ref('UsuarioForm'), { telefono: '912345678' }), responses: { ...ok('Actualizado', ref('Usuario')), ...errores(400, 401, 403, 404, 409) } },
      delete: { tags: ['Usuarios'], summary: 'Eliminar usuario', description: 'Roles: ADMIN. No se puede eliminar a uno mismo.', parameters: [idPath], responses: { ...sinContenido, ...errores(401, 403, 404, 409, 422) } }
    },
    ...crud({ tag: 'Roles', recurso: 'roles', schema: 'Rol', schemaForm: 'RolForm', lectura: 'ADMIN', escritura: 'ADMIN' }),
    '/docentes': { get: { tags: ['Docentes'], summary: 'Listar docentes', description: 'Roles: ADMIN', responses: { ...ok('Lista', lista('Docente')), ...errores(401, 403) } } },
    '/docentes/{id}': { get: { tags: ['Docentes'], summary: 'Obtener docente', description: 'Roles: ADMIN', parameters: [idPath], responses: { ...ok('Docente', ref('Docente')), ...errores(401, 403, 404) } } },
    '/alumnos': {
      get: { tags: ['Alumnos'], summary: 'Listar alumnos', description: 'Roles: ADMIN (todos) y DOCENTE (solo los de sus cursos)', parameters: [query('q', 'Busca por nombre, apellido o DNI', 'string')], responses: { ...ok('Lista', lista('Alumno')), ...errores(401, 403) } }
    },
    '/alumnos/{id}': {
      get: { tags: ['Alumnos'], summary: 'Ficha del alumno con cursos, evaluaciones y promedios', description: 'Roles: ADMIN, DOCENTE (alumnos de sus cursos) y ALUMNO (solo su ficha)', parameters: [idPath], responses: { ...ok('Ficha', ref('FichaAlumno')), ...errores(401, 403, 404) } }
    },
    ...crud({ tag: 'Secciones', recurso: 'secciones', schema: 'Seccion', schemaForm: 'SeccionForm', lectura: 'ADMIN, DOCENTE', escritura: 'ADMIN', ejemplo: { nombreSeccion: 'DSI-5A', periodoAcademico: '2026-II', capacidadMaxima: 30 } }),
    '/cursos': {
      get: { tags: ['Cursos'], summary: 'Listar cursos', description: 'ADMIN ve todos; DOCENTE sus cursos asignados; ALUMNO los de su sección.', parameters: [query('idSeccion', 'Filtrar por sección'), query('q', 'Buscar por nombre', 'string')], responses: { ...ok('Lista', lista('Curso')), ...errores(401) } },
      post: { tags: ['Cursos'], summary: 'Registrar curso', description: 'Roles: ADMIN', requestBody: cuerpo(ref('CursoForm')), responses: { ...ok('Creado', ref('Curso'), 201), ...errores(400, 401, 403, 409) } }
    },
    '/cursos/{id}': {
      get: { tags: ['Cursos'], summary: 'Obtener curso', parameters: [idPath], responses: { ...ok('Curso', ref('Curso')), ...errores(401, 403, 404) } },
      put: { tags: ['Cursos'], summary: 'Actualizar curso (parcial)', description: 'Roles: ADMIN', parameters: [idPath], requestBody: cuerpo(ref('CursoForm'), { descripcion: 'Nueva descripción' }), responses: { ...ok('Actualizado', ref('Curso')), ...errores(400, 401, 403, 404) } },
      delete: { tags: ['Cursos'], summary: 'Eliminar curso', description: 'Roles: ADMIN. También elimina sus asignaciones y notas (ON DELETE CASCADE).', parameters: [idPath], responses: { ...sinContenido, ...errores(401, 403, 404, 409) } }
    },
    '/cursos/{id}/alumnos': {
      get: { tags: ['Cursos', 'Notas'], summary: 'Alumnos del curso con sus 3 evaluaciones (calificadas o pendientes) y promedio', description: 'Roles: ADMIN y DOCENTE asignado al curso', parameters: [idPath], responses: { ...ok('Alumnos con notas', lista('AlumnoConNotas')), ...errores(401, 403, 404) } }
    },
    ...crud({ tag: 'Matrículas', recurso: 'matriculas', schema: 'Matricula', schemaForm: 'MatriculaForm', lectura: 'ADMIN', escritura: 'ADMIN', filtros: [query('idSeccion', 'Filtrar por sección'), query('idAlumno', 'Filtrar por alumno')] }),
    ...crud({ tag: 'Asignaciones', recurso: 'asignaciones', schema: 'Asignacion', schemaForm: 'AsignacionForm', lectura: 'ADMIN', escritura: 'ADMIN', filtros: [query('idCurso', 'Filtrar por curso'), query('idDocente', 'Filtrar por docente')] }),
    '/notas/plan': {
      get: { tags: ['Notas'], summary: 'Plan de evaluación de todo curso', responses: { ...ok('Las 3 evaluaciones', lista('EvaluacionPlan')), ...errores(401) } }
    },
    '/notas/mis-notas': {
      get: { tags: ['Notas'], summary: 'Notas del alumno autenticado con evaluaciones pendientes y promedios', description: 'Roles: ALUMNO', responses: { ...ok('Mis notas', ref('MisNotas')), ...errores(401, 403) } }
    },
    '/notas': {
      get: { tags: ['Notas'], summary: 'Listar notas', description: 'Filtrado según el rol (el DOCENTE solo ve sus cursos, el ALUMNO solo las suyas).', parameters: [query('idCurso', 'Filtrar por curso'), query('idAlumno', 'Filtrar por alumno')], responses: { ...ok('Lista', lista('Nota')), ...errores(401, 403) } },
      post: {
        tags: ['Notas'], summary: 'Calificar una evaluación pendiente', description: 'Roles: ADMIN y DOCENTE del curso. El alumno debe estar matriculado en la sección del curso.',
        requestBody: cuerpo(ref('NotaForm'), { idCurso: 1, idAlumno: 5, nombreEvaluacion: 'Evaluación parcial 1', calificacion: 16 }),
        responses: { ...ok('Nota registrada', ref('Nota'), 201), ...errores(400, 401, 403, 422) }
      }
    },
    '/notas/{id}': {
      get: { tags: ['Notas'], summary: 'Obtener nota', parameters: [idPath], responses: { ...ok('Nota', ref('Nota')), ...errores(401, 403, 404) } },
      put: { tags: ['Notas'], summary: 'Editar la calificación', description: 'Roles: ADMIN y DOCENTE del curso', parameters: [idPath], requestBody: cuerpo({ type: 'object', properties: { calificacion: { type: 'number', minimum: 0, maximum: 20 } } }, { calificacion: 15 }), responses: { ...ok('Actualizada', ref('Nota')), ...errores(400, 401, 403, 404, 422) } },
      delete: { tags: ['Notas'], summary: 'Eliminar nota (la evaluación vuelve a quedar pendiente)', description: 'Roles: ADMIN y DOCENTE del curso', parameters: [idPath], responses: { ...sinContenido, ...errores(401, 403, 404) } }
    }
  }
};
