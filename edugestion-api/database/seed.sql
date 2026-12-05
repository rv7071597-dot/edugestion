-- =====================================================================
--  EduGestión · Datos de ejemplo
--  Contraseñas de prueba:
--    Administrador → admin@edugestion.pe          / Admin123*
--    Docentes      → patricia.gomez@edugestion.pe / Docente123*  (y demás docentes)
--    Alumnos       → ana.torres@edugestion.pe     / Alumno123*   (y demás alumnos)
-- =====================================================================
USE edugestion_db;

INSERT INTO rol (id_rol, nombre_rol, descripcion) VALUES
  (1, 'ADMIN',   'Administrador: gestiona usuarios, secciones, cursos, matrículas y asignaciones'),
  (2, 'DOCENTE', 'Profesor: consulta sus cursos y alumnos y registra hasta 3 notas por alumno'),
  (3, 'ALUMNO',  'Estudiante: consulta sus cursos y sus notas con el promedio');

-- Contraseñas guardadas con bcrypt (10 rondas)
SET @admin   = '$2a$10$k/FjueVqHOsFZNaihMPk5.h.IdznJUf5D6IY9Njpz67lp5cdbrJIG';
SET @docente = '$2a$10$XH.8KiSfIMvbZjnM71b7PeQmyI2jQyss5dCF4sbjrMvFjDGS./DD6';
SET @alumno  = '$2a$10$y8AGmdnfY9jJz8BEPBcU1eC/sAgA5xv3GEQF4q.WYJ5d0ln//cmuy';

INSERT INTO usuario (id_usuario, dni, nombre, apellido, email, password_hash, estado, id_rol) VALUES
  (1,  '40123456', 'Rosa',      'Medina Paredes',   'admin@edugestion.pe',            @admin,   1, 1),
  (2,  '41234567', 'Patricia',  'Gómez Salazar',    'patricia.gomez@edugestion.pe',   @docente, 1, 2),
  (3,  '42345678', 'Carlos',    'Ramírez Huamán',   'carlos.ramirez@edugestion.pe',   @docente, 1, 2),
  (4,  '43456789', 'Luis',      'Torres Quispe',    'luis.torres@edugestion.pe',      @docente, 1, 2),
  (5,  '71234567', 'Ana',       'Torres Vega',      'ana.torres@edugestion.pe',       @alumno,  1, 3),
  (6,  '72345678', 'Bruno',     'Castillo Rojas',   'bruno.castillo@edugestion.pe',   @alumno,  1, 3),
  (7,  '73456789', 'Camila',    'Flores Mendoza',   'camila.flores@edugestion.pe',    @alumno,  1, 3),
  (8,  '74567890', 'Diego',     'Herrera Salas',    'diego.herrera@edugestion.pe',    @alumno,  1, 3),
  (9,  '75678901', 'Elena',     'Ramos Chávez',     'elena.ramos@edugestion.pe',      @alumno,  1, 3),
  (10, '76789012', 'Fernando',  'Vargas León',      'fernando.vargas@edugestion.pe',  @alumno,  1, 3),
  (11, '77890123', 'Gabriela',  'Núñez Paredes',    'gabriela.nunez@edugestion.pe',   @alumno,  1, 3),
  (12, '78901234', 'Hugo',      'Espinoza Ruiz',    'hugo.espinoza@edugestion.pe',    @alumno,  0, 3);

INSERT INTO docente (id_docente, id_usuario, especialidad, grado_academico, telefono) VALUES
  (1, 2, 'Desarrollo Web y Frontend',      'Magíster en Ingeniería de Software', '987654321'),
  (2, 3, 'Bases de Datos y Arquitectura',  'Ingeniero de Sistemas',              '965432187'),
  (3, 4, 'Matemática Aplicada',            'Licenciado en Matemática',           '954321876');

INSERT INTO alumno (id_alumno, id_usuario, dni_apoderado, telefono, fecha_nacimiento) VALUES
  (1, 5,  '40987654', '912345678', '2004-03-15'),
  (2, 6,  NULL,       '923456789', '2003-11-02'),
  (3, 7,  '41876543', '934567890', '2005-01-20'),
  (4, 8,  NULL,       '945678901', '2004-07-08'),
  (5, 9,  NULL,       '956789012', '2003-05-30'),
  (6, 10, '42765432', '967890123', '2005-09-12'),
  (7, 11, NULL,       '978901234', '2004-12-01'),
  (8, 12, NULL,       '989012345', '2003-02-25');

INSERT INTO seccion (id_seccion, nombre_seccion, periodo_academico, capacidad_maxima, estado) VALUES
  (1, 'DSI-3A', '2026-II', 30, 1),
  (2, 'DSI-3B', '2026-II', 25, 1),
  (3, 'DSI-4A', '2026-II', 30, 1),
  (4, 'DSI-2A', '2026-I',  30, 0);

INSERT INTO curso (id_curso, id_seccion, nombre, descripcion, estado) VALUES
  (1, 1, 'Desarrollo de Interfaces 3',        'Angular, enrutamiento, guards y consumo de APIs REST con JWT.', 1),
  (2, 1, 'Base de Datos II',                  'Modelado avanzado, procedimientos almacenados y optimización.', 1),
  (3, 1, 'Matemática Aplicada',               'Estadística y matemática discreta para la computación.',       1),
  (4, 2, 'Desarrollo de Interfaces 3',        'Angular, enrutamiento, guards y consumo de APIs REST con JWT.', 1),
  (5, 2, 'Programación Orientada a Objetos',  'Clases, herencia, polimorfismo y patrones básicos.',           1),
  (6, 3, 'Arquitectura de Software',          'Patrones de arquitectura, microservicios y buenas prácticas.', 1);

INSERT INTO matricula (id_matricula, id_alumno, id_seccion, fecha_matricula, estado) VALUES
  (1, 1, 1, '2026-08-03', 1),
  (2, 2, 1, '2026-08-03', 1),
  (3, 3, 1, '2026-08-04', 1),
  (4, 4, 1, '2026-08-05', 1),
  (5, 5, 1, '2026-08-05', 1),
  (6, 6, 2, '2026-08-03', 1),
  (7, 7, 2, '2026-08-06', 1),
  (8, 8, 2, '2026-08-06', 0);

INSERT INTO asignacion_curso (id_asignacion, id_docente, id_curso, estado) VALUES
  (1, 1, 1, 1),
  (2, 1, 4, 1),
  (3, 1, 5, 1),
  (4, 2, 2, 1),
  (5, 2, 6, 1),
  (6, 3, 3, 1);

-- Notas (escala vigesimal 0–20). Máximo 3 evaluaciones por alumno y curso.
INSERT INTO nota_curso (id_curso, id_alumno, nombre_evaluacion, calificacion, ponderacion) VALUES
  (1, 1, 'Evaluación parcial 1', 17.00, 30), (1, 1, 'Evaluación parcial 2', 18.50, 30), (1, 1, 'Evaluación final', 16.00, 40),
  (1, 2, 'Evaluación parcial 1', 12.00, 30), (1, 2, 'Evaluación parcial 2', 14.00, 30),
  (1, 3, 'Evaluación parcial 1', 19.00, 30), (1, 3, 'Evaluación parcial 2', 17.00, 30), (1, 3, 'Evaluación final', 18.00, 40),
  (1, 4, 'Evaluación parcial 1', 9.50,  30), (1, 4, 'Evaluación parcial 2', 11.00, 30), (1, 4, 'Evaluación final', 10.00, 40),
  (2, 1, 'Evaluación parcial 1', 15.00, 30), (2, 1, 'Evaluación parcial 2', 13.50, 30),
  (2, 3, 'Evaluación parcial 1', 16.00, 30),
  (3, 1, 'Evaluación parcial 1', 14.00, 30),
  (4, 6, 'Evaluación parcial 1', 15.50, 30), (4, 7, 'Evaluación parcial 1', 13.00, 30),
  (5, 6, 'Evaluación parcial 1', 18.00, 30);
