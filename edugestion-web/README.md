# EduGestión Web · Frontend Angular (SPA)

Aplicación Angular 22 del sistema de gestión académica **EduGestión**. Incluye login con **JWT**, rutas protegidas por **guards**, **interceptores HTTP**, **módulos lazy** según el rol (administrador, docente y estudiante) y consumo de la API REST con HttpClient.

## Requisitos

- Node.js 20.19 o superior (probado con 22)
- La **API EduGestión** encendida en `http://localhost:3000` (ver `../edugestion-api/README.md`)

## Instalación y ejecución

```bash
cd edugestion-web
npm install
npm start            # ng serve → http://localhost:4200
```

| Comando | Qué hace |
|---|---|
| `npm run build` | Compila para producción en `dist/edugestion-web` |
| `npm test` | 19 pruebas unitarias (guards, interceptores, AuthService, servicios, plan de evaluación, pipes y directivas) |

La URL de la API se cambia en `src/app/core/config/api.config.ts` (token `API_URL`).

En el login hay botones de **cuentas de demostración** que completan el formulario:

| Rol | Correo | Contraseña |
|---|---|---|
| Administrador | admin@edugestion.pe | Admin123* |
| Docente | patricia.gomez@edugestion.pe | Docente123* |
| Alumno | ana.torres@edugestion.pe | Alumno123* |

## Arquitectura

```
src/app/
├── core/                      Lógica global (una sola instancia)
│   ├── config/api.config.ts   API_URL y clave de sesión
│   ├── models/                Interfaces tipadas de las 9 tablas
│   ├── services/
│   │   ├── base/crud.service.ts   Clase abstracta CrudService<T>: GET/POST/PUT/DELETE
│   │   ├── entidades.service.ts   Un servicio por entidad (heredan de CrudService)
│   │   ├── auth.service.ts        Login, token, expiración y signals de sesión
│   │   └── notificación, confirmación y carga (toasts, modal y barra)
│   ├── interceptors/          authInterceptor, errorInterceptor, cargandoInterceptor
│   └── guards/                authGuard, roleGuard / roleMatchGuard, loginGuard
├── shared/                    Reutilizables
│   ├── pipes/                 rol, iniciales, nombreCompleto, estadoAcademico, estado, calificacion
│   ├── directives/            *appTieneRol (estructural), appNotaColor, appSoloNumeros
│   ├── components/            encabezado, tarjeta-indicador, estado-vacío, error-campo, modal, toasts, barra de carga
│   └── validators/            EduValidators (DNI, celular, contraseña segura, periodo, ponderación)
├── layout/shell               Menú lateral según el rol y barra superior con el tiempo de sesión
└── features/
    ├── auth/login             Ruta pública
    ├── dashboard/             DashboardHost + paneles de admin, docente y alumno (carga dinámica)
    ├── admin/   AdminModule   RouterModule.forChild: usuarios, cursos, secciones, matrículas, asignaciones
    ├── docente/ DocenteModule Mis cursos, registro de notas, mis alumnos y ficha del alumno
    ├── alumno/  AlumnoModule  Mis cursos, detalle del curso y mis notas
    └── paginas/               Perfil, acceso denegado y 404
```

## Rutas

| Ruta | Protección | Contenido |
|---|---|---|
| `/login` | `loginGuard` (con sesión activa redirige al dashboard) | Inicio de sesión |
| `/app` | `authGuard` + `authChildGuard` | Layout privado |
| `/app/dashboard` | — | Dashboard dinámico según el rol |
| `/app/perfil` | — | Datos del usuario y del token JWT |
| `/app/admin/**` | `roleMatchGuard` con `roles: ['ADMIN']`, lazy | usuarios · usuarios/nuevo · usuarios/:id/editar · cursos · cursos/nuevo · cursos/:id · cursos/:id/editar · secciones · matriculas · asignaciones |
| `/app/docente/**` | `roleMatchGuard` con `['DOCENTE']`, lazy | cursos · cursos/:id (notas) · alumnos · alumnos/:id |
| `/app/alumno/**` | `roleMatchGuard` con `['ALUMNO']`, lazy | cursos · cursos/:id · notas |
| `/app/acceso-denegado` | — | Cuando el rol no tiene permiso |
| `/`, `/dashboard` | redirección | Van a `/app/dashboard` |
| `/**` | — | Página 404 |
