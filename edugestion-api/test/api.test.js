/**
 * Pruebas funcionales de la API (node:test + supertest).
 * Usan una base de datos aparte (edugestion_test) que se recrea antes de empezar.
 *   npm test
 */
import { execFileSync } from 'node:child_process';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';
import jwt from 'jsonwebtoken';
import request from 'supertest';

process.env.DB_NAME = 'edugestion_test';
execFileSync('node', ['scripts/init-db.js', 'edugestion_test'], { stdio: 'ignore' });

const { app } = await import('../src/app.js');
const { pool } = await import('../src/config/db.js');
const { config } = await import('../src/config/env.js');

const tokens = {};
async function login(email, password) {
  const res = await request(app).post('/api/auth/login').send({ email, password });
  return res;
}
const conToken = (rol) => ({ Authorization: `Bearer ${tokens[rol]}` });

before(async () => {
  tokens.ADMIN = (await login('admin@edugestion.pe', 'Admin123*')).body.token;
  tokens.DOCENTE = (await login('patricia.gomez@edugestion.pe', 'Docente123*')).body.token;
  tokens.ALUMNO = (await login('ana.torres@edugestion.pe', 'Alumno123*')).body.token;
});

after(async () => {
  await pool.end();
});

describe('Autenticación JWT', () => {
  it('login correcto devuelve token, expiración y rol', async () => {
    const res = await login('admin@edugestion.pe', 'Admin123*');
    assert.equal(res.status, 200);
    assert.equal(res.body.tipo, 'Bearer');
    assert.equal(res.body.usuario.rol, 'ADMIN');
    assert.ok(res.body.expiraEn > 0);
    assert.equal(jwt.decode(res.body.token).rol, 'ADMIN');
  });

  it('login con contraseña incorrecta → 401 CREDENCIALES_INVALIDAS', async () => {
    const res = await login('admin@edugestion.pe', 'incorrecta');
    assert.equal(res.status, 401);
    assert.equal(res.body.codigo, 'CREDENCIALES_INVALIDAS');
  });

  it('usuario inactivo no puede iniciar sesión → 403', async () => {
    const res = await login('hugo.espinoza@edugestion.pe', 'Alumno123*');
    assert.equal(res.status, 403);
  });

  it('petición sin token → 401 TOKEN_REQUERIDO', async () => {
    const res = await request(app).get('/api/cursos');
    assert.equal(res.status, 401);
    assert.equal(res.body.codigo, 'TOKEN_REQUERIDO');
  });

  it('token expirado → 401 TOKEN_EXPIRADO', async () => {
    const vencido = jwt.sign({ sub: 1, rol: 'ADMIN', exp: Math.floor(Date.now() / 1000) - 60 }, config.jwt.secret);
    const res = await request(app).get('/api/cursos').set('Authorization', `Bearer ${vencido}`);
    assert.equal(res.status, 401);
    assert.equal(res.body.codigo, 'TOKEN_EXPIRADO');
  });

  it('token con firma inválida → 401 TOKEN_INVALIDO', async () => {
    const falso = jwt.sign({ sub: 1, rol: 'ADMIN' }, 'otro-secreto');
    const res = await request(app).get('/api/cursos').set('Authorization', `Bearer ${falso}`);
    assert.equal(res.body.codigo, 'TOKEN_INVALIDO');
  });

  it('GET /auth/perfil devuelve al dueño del token', async () => {
    const res = await request(app).get('/api/auth/perfil').set(conToken('DOCENTE'));
    assert.equal(res.body.email, 'patricia.gomez@edugestion.pe');
    assert.equal(res.body.idDocente, 1);
  });
});

describe('Autorización por rol', () => {
  it('ALUMNO no puede listar usuarios → 403', async () => {
    const res = await request(app).get('/api/usuarios').set(conToken('ALUMNO'));
    assert.equal(res.status, 403);
    assert.equal(res.body.codigo, 'ACCESO_DENEGADO');
  });

  it('DOCENTE no puede crear cursos → 403', async () => {
    const res = await request(app).post('/api/cursos').set(conToken('DOCENTE')).send({ idSeccion: 1, nombre: 'Curso X' });
    assert.equal(res.status, 403);
  });

  it('cada rol ve solo sus cursos', async () => {
    const admin = await request(app).get('/api/cursos').set(conToken('ADMIN'));
    const docente = await request(app).get('/api/cursos').set(conToken('DOCENTE'));
    const alumno = await request(app).get('/api/cursos').set(conToken('ALUMNO'));
    assert.equal(admin.body.length, 6);
    assert.deepEqual(docente.body.map(c => c.idCurso).sort(), [1, 4, 5]);
    assert.deepEqual(alumno.body.map(c => c.idCurso).sort(), [1, 2, 3]);
  });

  it('DOCENTE no puede ver alumnos de un curso que no dicta → 403', async () => {
    const res = await request(app).get('/api/cursos/2/alumnos').set(conToken('DOCENTE'));
    assert.equal(res.status, 403);
  });

  it('ALUMNO solo puede ver su propia ficha', async () => {
    const propia = await request(app).get('/api/alumnos/1').set(conToken('ALUMNO'));
    const ajena = await request(app).get('/api/alumnos/2').set(conToken('ALUMNO'));
    assert.equal(propia.status, 200);
    assert.equal(ajena.status, 403);
  });
});

describe('CRUD de usuarios (ADMIN)', () => {
  let idCreado;

  it('POST crea un alumno con su perfil (transacción)', async () => {
    const res = await request(app).post('/api/usuarios').set(conToken('ADMIN')).send({
      dni: '70001111', nombre: 'Prueba', apellido: 'Automática', email: 'prueba@edugestion.pe',
      password: 'Clave1234', idRol: 3, telefono: '912000111', fechaNacimiento: '2005-05-05'
    });
    assert.equal(res.status, 201);
    assert.equal(res.body.nombreRol, 'ALUMNO');
    assert.ok(res.body.idAlumno);
    assert.equal(res.body.passwordHash, undefined);
    idCreado = res.body.idUsuario;
  });

  it('POST con DNI repetido → 409 DUPLICADO', async () => {
    const res = await request(app).post('/api/usuarios').set(conToken('ADMIN')).send({
      dni: '70001111', nombre: 'Otro', apellido: 'Usuario', email: 'otro@edugestion.pe', password: 'Clave1234', idRol: 3
    });
    assert.equal(res.status, 409);
  });

  it('POST con datos inválidos → 400 con detalle por campo', async () => {
    const res = await request(app).post('/api/usuarios').set(conToken('ADMIN')).send({ dni: '12', email: 'x' });
    assert.equal(res.status, 400);
    assert.ok(res.body.detalles.some(d => d.campo === 'dni'));
  });

  it('PUT actualiza datos y el nuevo password permite iniciar sesión', async () => {
    const res = await request(app).put(`/api/usuarios/${idCreado}`).set(conToken('ADMIN')).send({ apellido: 'Editado', password: 'NuevaClave9' });
    assert.equal(res.body.apellido, 'Editado');
    assert.equal((await login('prueba@edugestion.pe', 'NuevaClave9')).status, 200);
  });

  it('PUT no permite cambiar el rol → 422', async () => {
    const res = await request(app).put(`/api/usuarios/${idCreado}`).set(conToken('ADMIN')).send({ idRol: 1 });
    assert.equal(res.status, 422);
  });

  it('DELETE elimina el usuario y luego GET → 404', async () => {
    assert.equal((await request(app).delete(`/api/usuarios/${idCreado}`).set(conToken('ADMIN'))).status, 204);
    assert.equal((await request(app).get(`/api/usuarios/${idCreado}`).set(conToken('ADMIN'))).status, 404);
  });

  it('el admin no puede eliminarse a sí mismo → 422', async () => {
    const res = await request(app).delete('/api/usuarios/1').set(conToken('ADMIN'));
    assert.equal(res.status, 422);
  });
});

describe('CRUD de cursos (ADMIN)', () => {
  let id;
  it('POST, PUT y DELETE de un curso', async () => {
    const creado = await request(app).post('/api/cursos').set(conToken('ADMIN')).send({ idSeccion: 3, nombre: 'Seguridad Informática', descripcion: 'Curso de prueba' });
    assert.equal(creado.status, 201);
    id = creado.body.idCurso;
    const editado = await request(app).put(`/api/cursos/${id}`).set(conToken('ADMIN')).send({ nombre: 'Seguridad de la Información' });
    assert.equal(editado.body.nombre, 'Seguridad de la Información');
    assert.equal((await request(app).delete(`/api/cursos/${id}`).set(conToken('ADMIN'))).status, 204);
  });

  it('curso inexistente → 404', async () => {
    const res = await request(app).get('/api/cursos/999').set(conToken('ADMIN'));
    assert.equal(res.status, 404);
  });
});

describe('Notas (máximo 3 por alumno y curso, promedio ponderado)', () => {
  it('solo se aceptan las 3 evaluaciones del plan → 422', async () => {
    const res = await request(app).post('/api/notas').set(conToken('DOCENTE')).send({ idCurso: 1, idAlumno: 2, nombreEvaluacion: 'Extra', calificacion: 15, ponderacion: 10 });
    assert.equal(res.status, 422);
    assert.match(res.body.mensaje, /plan del curso/);
  });

  it('una evaluación ya calificada no se registra dos veces (máximo 3 notas) → 422', async () => {
    const res = await request(app).post('/api/notas').set(conToken('DOCENTE')).send({ idCurso: 1, idAlumno: 1, nombreEvaluacion: 'Evaluación final', calificacion: 15 });
    assert.equal(res.status, 422);
    assert.match(res.body.mensaje, /ya está calificada/);
  });

  it('la ponderación la fija el plan (final = 40 %) y la suma no pasa de 100 %', async () => {
    const res = await request(app).post('/api/notas').set(conToken('DOCENTE')).send({ idCurso: 1, idAlumno: 2, nombreEvaluacion: 'evaluación final', calificacion: 15, ponderacion: 50 });
    assert.equal(res.status, 201);
    assert.equal(res.body.nombreEvaluacion, 'Evaluación final');
    assert.equal(res.body.ponderacion, 40);
    await request(app).delete(`/api/notas/${res.body.idNota}`).set(conToken('DOCENTE'));
  });

  it('cada alumno del curso trae sus 3 evaluaciones con estado CALIFICADA o PENDIENTE', async () => {
    const res = await request(app).get('/api/cursos/1/alumnos').set(conToken('DOCENTE'));
    const bruno = res.body.find(a => a.idAlumno === 2);
    const elena = res.body.find(a => a.idAlumno === 5);
    assert.deepEqual(bruno.evaluaciones.map(e => e.estado), ['CALIFICADA', 'CALIFICADA', 'PENDIENTE']);
    assert.equal(bruno.pendientes, 1);
    assert.equal(elena.pendientes, 3); // alumno sin notas: las 3 pendientes
    const plan = await request(app).get('/api/notas/plan').set(conToken('DOCENTE'));
    assert.deepEqual(plan.body.map(e => e.ponderacion), [30, 30, 40]);
  });

  it('DOCENTE registra, edita y elimina una nota de su curso', async () => {
    const creada = await request(app).post('/api/notas').set(conToken('DOCENTE')).send({ idCurso: 1, idAlumno: 5, nombreEvaluacion: 'Evaluación parcial 1', calificacion: 14 });
    assert.equal(creada.status, 201);
    const editada = await request(app).put(`/api/notas/${creada.body.idNota}`).set(conToken('DOCENTE')).send({ calificacion: 16.5 });
    assert.equal(editada.body.calificacion, 16.5);
    assert.equal((await request(app).delete(`/api/notas/${creada.body.idNota}`).set(conToken('DOCENTE'))).status, 204);
  });

  it('no se registran notas a alumnos que no están en la sección del curso → 422', async () => {
    const res = await request(app).post('/api/notas').set(conToken('DOCENTE')).send({ idCurso: 1, idAlumno: 6, nombreEvaluacion: 'EP1', calificacion: 14, ponderacion: 30 });
    assert.equal(res.status, 422);
  });

  it('ALUMNO consulta sus notas con promedio ponderado por curso', async () => {
    const res = await request(app).get('/api/notas/mis-notas').set(conToken('ALUMNO'));
    const di3 = res.body.cursos.find(c => c.idCurso === 1);
    // (17*30 + 18.5*30 + 16*40) / 100 = 17.05
    assert.equal(di3.promedio, 17.05);
    assert.equal(di3.estadoAcademico, 'APROBADO');
    assert.ok(res.body.promedioGeneral > 0);
  });

  it('ALUMNO no puede registrar notas → 403', async () => {
    const res = await request(app).post('/api/notas').set(conToken('ALUMNO')).send({ idCurso: 1, idAlumno: 1, nombreEvaluacion: 'X', calificacion: 20, ponderacion: 10 });
    assert.equal(res.status, 403);
  });
});

describe('Matrículas, dashboard y rutas', () => {
  it('no se puede matricular dos veces al mismo alumno en la sección → 409', async () => {
    const res = await request(app).post('/api/matriculas').set(conToken('ADMIN')).send({ idAlumno: 1, idSeccion: 1, fechaMatricula: '2026-08-10' });
    assert.equal(res.status, 409);
  });

  it('el dashboard cambia según el rol del token', async () => {
    for (const rol of ['ADMIN', 'DOCENTE', 'ALUMNO']) {
      const res = await request(app).get('/api/dashboard').set(conToken(rol));
      assert.equal(res.body.rol, rol);
    }
  });

  it('ruta inexistente → 404 RUTA_NO_ENCONTRADA', async () => {
    const res = await request(app).get('/api/no-existe').set(conToken('ADMIN'));
    assert.equal(res.status, 404);
  });
});
