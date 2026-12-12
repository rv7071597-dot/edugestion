# EduGestión — Sistema de Gestión Académica

Trabajo final de **Desarrollo de Interfaces 3** (IDAT): API REST con Node.js + Express + MySQL y aplicación Angular con JWT, guards y módulos por rol.

| Carpeta | Contenido |
|---|---|
| [`edugestion-api/`](edugestion-api) | API REST (Express, MySQL, JWT, bcrypt) — scripts `schema.sql` y `seed.sql` |
| [`edugestion-web/`](edugestion-web) | Aplicación Angular (lazy loading, AuthGuard, RoleGuard, LoginGuard, interceptores) |

## Cómo ejecutar

1. **Base de datos (XAMPP / MySQL 8):** iniciar MySQL.
2. **API**
   ```bash
   cd edugestion-api
   cp .env.example .env      # ajustar usuario/clave de MySQL si es necesario
   npm install
   npm run db:init           # crea la BD edugestion con datos de prueba
   npm start                 # http://localhost:3000/api  ·  Swagger: http://localhost:3000/api/docs
   ```
3. **Angular**
   ```bash
   cd edugestion-web
   npm install
   npm start                 # http://localhost:4200
   ```

## Usuarios de prueba

Ver la tabla de credenciales en [`edugestion-api/README.md`](edugestion-api/README.md) (administrador, docentes y alumnos).

## Pruebas

- API: `cd edugestion-api && npm test` (32 pruebas con node:test + supertest)
- Angular: `cd edugestion-web && npm test` (19 pruebas con Vitest)

## Integrantes

- Merino García, Grisel Dayana
- Pichilingue Valverde, Rodrigo Enrique
- Porras León, Araceli Yobana
