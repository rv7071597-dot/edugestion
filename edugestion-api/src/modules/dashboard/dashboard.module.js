import { Router } from 'express';
import { pool } from '../../config/db.js';
import { config } from '../../config/env.js';
import { asyncHandler } from '../../utils/async-handler.js';
import { filaACamel } from '../../utils/mapeo.js';
import { alumnoRepository } from '../alumnos/alumnos.module.js';
import { cursoRepository } from '../cursos/cursos.module.js';
import { MAX_NOTAS_POR_CURSO } from '../notas/notas.module.js';

async function contar(sql, params = []) {
  const [[fila]] = await pool.query(sql, params);
  return Number(fila.total);
}

async function resumenAdmin() {
  const [porRol] = await pool.query(
    `SELECT r.nombre_rol AS rol, COUNT(u.id_usuario) AS total
       FROM rol r LEFT JOIN usuario u ON u.id_rol = r.id_rol GROUP BY r.id_rol ORDER BY r.id_rol`
  );
  const [porSeccion] = await pool.query(
    `SELECT s.nombre_seccion AS seccion, s.capacidad_maxima AS capacidad,
            (SELECT COUNT(*) FROM matricula m WHERE m.id_seccion = s.id_seccion AND m.estado = 1) AS matriculados
       FROM seccion s WHERE s.estado = 1 ORDER BY s.nombre_seccion`
  );
  const [recientes] = await pool.query(
    `SELECT u.id_usuario, u.nombre, u.apellido, u.email, r.nombre_rol, u.fecha_creacion
       FROM usuario u JOIN rol r ON r.id_rol = u.id_rol ORDER BY u.fecha_creacion DESC, u.id_usuario DESC LIMIT 5`
  );

  return {
    rol: 'ADMIN',
    totales: {
      usuarios: await contar('SELECT COUNT(*) AS total FROM usuario'),
      docentes: await contar('SELECT COUNT(*) AS total FROM docente'),
      alumnos: await contar('SELECT COUNT(*) AS total FROM alumno'),
      cursos: await contar('SELECT COUNT(*) AS total FROM curso WHERE estado = 1'),
      secciones: await contar('SELECT COUNT(*) AS total FROM seccion WHERE estado = 1'),
      matriculas: await contar('SELECT COUNT(*) AS total FROM matricula WHERE estado = 1'),
      notas: await contar('SELECT COUNT(*) AS total FROM nota_curso')
    },
    usuariosPorRol: porRol.map(filaACamel),
    ocupacionSecciones: porSeccion.map(filaACamel),
    usuariosRecientes: recientes.map(filaACamel)
  };
}

async function resumenDocente(idDocente) {
  const cursos = await cursoRepository.listar(cursoRepository.filtroPorRol({ rol: 'DOCENTE', idDocente }));
  const detalle = [];
  for (const curso of cursos) {
    const alumnos = await cursoRepository.alumnosConNotas(curso.idCurso);
    detalle.push({
      idCurso: curso.idCurso,
      nombre: curso.nombre,
      seccion: curso.nombreSeccion,
      alumnos: alumnos.length,
      notasPendientes: alumnos.filter(a => a.notas.length < MAX_NOTAS_POR_CURSO).length,
      evaluacionesPendientes: alumnos.reduce((s, a) => s + a.pendientes, 0),
      aprobados: alumnos.filter(a => a.estadoAcademico === 'APROBADO').length,
      desaprobados: alumnos.filter(a => a.estadoAcademico === 'DESAPROBADO').length
    });
  }
  return {
    rol: 'DOCENTE',
    totales: {
      cursos: cursos.length,
      alumnos: detalle.reduce((s, c) => s + c.alumnos, 0),
      notasPendientes: detalle.reduce((s, c) => s + c.notasPendientes, 0),
      evaluacionesPendientes: detalle.reduce((s, c) => s + c.evaluacionesPendientes, 0)
    },
    cursos: detalle
  };
}

async function resumenAlumno(idAlumno) {
  const cursos = await alumnoRepository.cursosConNotas(idAlumno);
  const promedios = cursos.map(c => c.promedio).filter(p => p !== null);
  return {
    rol: 'ALUMNO',
    totales: {
      cursos: cursos.length,
      notas: cursos.reduce((s, c) => s + c.notas.length, 0),
      aprobados: cursos.filter(c => c.estadoAcademico === 'APROBADO').length,
      evaluacionesPendientes: cursos.reduce((s, c) => s + c.pendientes, 0)
    },
    promedioGeneral: promedios.length ? Math.round((promedios.reduce((a, b) => a + b, 0) / promedios.length) * 100) / 100 : null,
    notaMinima: config.notaMinima,
    cursos: cursos.map(({ notas, evaluaciones, ...curso }) => ({ ...curso, totalNotas: notas.length }))
  };
}

export const dashboardRouter = Router();

// GET /api/dashboard → el contenido depende del rol del token
dashboardRouter.get('/', asyncHandler(async (req, res) => {
  const { rol, idDocente, idAlumno } = req.usuario;
  if (rol === 'ADMIN') return res.json(await resumenAdmin());
  if (rol === 'DOCENTE') return res.json(await resumenDocente(idDocente));
  return res.json(await resumenAlumno(idAlumno));
}));
