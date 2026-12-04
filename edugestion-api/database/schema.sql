-- =====================================================================
--  EduGestión · Base de datos del sistema de gestión académica
--  Motor: MySQL 8 (compatible con MariaDB 10.6+ / XAMPP)
--  9 tablas según el modelo entregado por el docente:
--  rol, usuario, docente, alumno, seccion, curso, matricula,
--  asignacion_curso y nota_curso.
-- =====================================================================

CREATE DATABASE IF NOT EXISTS edugestion_db
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE edugestion_db;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS nota_curso;
DROP TABLE IF EXISTS asignacion_curso;
DROP TABLE IF EXISTS matricula;
DROP TABLE IF EXISTS curso;
DROP TABLE IF EXISTS seccion;
DROP TABLE IF EXISTS alumno;
DROP TABLE IF EXISTS docente;
DROP TABLE IF EXISTS usuario;
DROP TABLE IF EXISTS rol;
SET FOREIGN_KEY_CHECKS = 1;

-- 1. ROL ---------------------------------------------------------------
CREATE TABLE rol (
  id_rol      INT          NOT NULL AUTO_INCREMENT,
  nombre_rol  VARCHAR(50)  NOT NULL,
  descripcion TEXT         NULL,
  PRIMARY KEY (id_rol),
  UNIQUE KEY uk_rol_nombre (nombre_rol)
) ENGINE=InnoDB;

-- 2. USUARIO -----------------------------------------------------------
CREATE TABLE usuario (
  id_usuario     INT          NOT NULL AUTO_INCREMENT,
  dni            VARCHAR(8)   NOT NULL,
  nombre         VARCHAR(100) NOT NULL,
  apellido       VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  estado         TINYINT(1)   NOT NULL DEFAULT 1,
  fecha_creacion TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  id_rol         INT          NOT NULL,
  PRIMARY KEY (id_usuario),
  UNIQUE KEY uk_usuario_dni (dni),
  UNIQUE KEY uk_usuario_email (email),
  CONSTRAINT fk_usuario_rol FOREIGN KEY (id_rol) REFERENCES rol (id_rol)
) ENGINE=InnoDB;

-- 3. DOCENTE -----------------------------------------------------------
CREATE TABLE docente (
  id_docente       INT          NOT NULL AUTO_INCREMENT,
  id_usuario       INT          NOT NULL,
  especialidad     VARCHAR(150) NULL,
  grado_academico  VARCHAR(100) NULL,
  telefono         VARCHAR(20)  NULL,
  PRIMARY KEY (id_docente),
  UNIQUE KEY uk_docente_usuario (id_usuario),
  CONSTRAINT fk_docente_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuario (id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 4. ALUMNO ------------------------------------------------------------
CREATE TABLE alumno (
  id_alumno        INT         NOT NULL AUTO_INCREMENT,
  id_usuario       INT         NOT NULL,
  dni_apoderado    VARCHAR(8)  NULL,
  telefono         VARCHAR(20) NULL,
  fecha_nacimiento DATE        NULL,
  PRIMARY KEY (id_alumno),
  UNIQUE KEY uk_alumno_usuario (id_usuario),
  CONSTRAINT fk_alumno_usuario FOREIGN KEY (id_usuario)
    REFERENCES usuario (id_usuario) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 5. SECCION -----------------------------------------------------------
CREATE TABLE seccion (
  id_seccion        INT         NOT NULL AUTO_INCREMENT,
  nombre_seccion    VARCHAR(50) NOT NULL,
  periodo_academico VARCHAR(20) NOT NULL,
  capacidad_maxima  INT         NOT NULL DEFAULT 30,
  estado            TINYINT(1)  NOT NULL DEFAULT 1,
  PRIMARY KEY (id_seccion),
  UNIQUE KEY uk_seccion_periodo (nombre_seccion, periodo_academico)
) ENGINE=InnoDB;

-- 6. CURSO -------------------------------------------------------------
CREATE TABLE curso (
  id_curso       INT          NOT NULL AUTO_INCREMENT,
  id_seccion     INT          NOT NULL,
  nombre         VARCHAR(150) NOT NULL,
  descripcion    TEXT         NULL,
  estado         TINYINT(1)   NOT NULL DEFAULT 1,
  fecha_creacion TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_curso),
  CONSTRAINT fk_curso_seccion FOREIGN KEY (id_seccion) REFERENCES seccion (id_seccion)
) ENGINE=InnoDB;

-- 7. MATRICULA (alumno ↔ sección) ---------------------------------------
CREATE TABLE matricula (
  id_matricula    INT        NOT NULL AUTO_INCREMENT,
  id_alumno       INT        NOT NULL,
  id_seccion      INT        NOT NULL,
  fecha_matricula DATE       NOT NULL,
  estado          TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (id_matricula),
  UNIQUE KEY uk_matricula (id_alumno, id_seccion),
  CONSTRAINT fk_matricula_alumno  FOREIGN KEY (id_alumno)  REFERENCES alumno (id_alumno) ON DELETE CASCADE,
  CONSTRAINT fk_matricula_seccion FOREIGN KEY (id_seccion) REFERENCES seccion (id_seccion)
) ENGINE=InnoDB;

-- 8. ASIGNACION_CURSO (docente ↔ curso) ---------------------------------
CREATE TABLE asignacion_curso (
  id_asignacion    INT        NOT NULL AUTO_INCREMENT,
  id_docente       INT        NOT NULL,
  id_curso         INT        NOT NULL,
  estado           TINYINT(1) NOT NULL DEFAULT 1,
  fecha_asignacion TIMESTAMP  NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_asignacion),
  UNIQUE KEY uk_asignacion (id_docente, id_curso),
  CONSTRAINT fk_asignacion_docente FOREIGN KEY (id_docente) REFERENCES docente (id_docente) ON DELETE CASCADE,
  CONSTRAINT fk_asignacion_curso   FOREIGN KEY (id_curso)   REFERENCES curso (id_curso) ON DELETE CASCADE
) ENGINE=InnoDB;

-- 9. NOTA_CURSO (máximo 3 evaluaciones por alumno y curso: lo controla la API) --
CREATE TABLE nota_curso (
  id_nota           INT          NOT NULL AUTO_INCREMENT,
  id_curso          INT          NOT NULL,
  id_alumno         INT          NOT NULL,
  nombre_evaluacion VARCHAR(100) NOT NULL,
  calificacion      DECIMAL(5,2) NOT NULL,
  ponderacion       DECIMAL(5,2) NOT NULL,
  fecha_registro    TIMESTAMP    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id_nota),
  UNIQUE KEY uk_nota_evaluacion (id_curso, id_alumno, nombre_evaluacion),
  CONSTRAINT fk_nota_curso  FOREIGN KEY (id_curso)  REFERENCES curso (id_curso) ON DELETE CASCADE,
  CONSTRAINT fk_nota_alumno FOREIGN KEY (id_alumno) REFERENCES alumno (id_alumno) ON DELETE CASCADE,
  CONSTRAINT ck_nota_calificacion CHECK (calificacion BETWEEN 0 AND 20),
  CONSTRAINT ck_nota_ponderacion  CHECK (ponderacion > 0 AND ponderacion <= 100)
) ENGINE=InnoDB;
