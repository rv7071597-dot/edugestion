import 'dotenv/config';

/** Configuración centralizada leída del archivo .env */
export const config = Object.freeze({
  port: Number(process.env.PORT ?? 3000),
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: Number(process.env.DB_PORT ?? 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'edugestion_db'
  },
  jwt: {
    secret: process.env.JWT_SECRET ?? 'edugestion-secreto-desarrollo',
    expiresIn: process.env.JWT_EXPIRES_IN ?? '2h'
  },
  corsOrigin: (process.env.CORS_ORIGIN ?? 'http://localhost:4200').split(','),
  notaMinima: Number(process.env.NOTA_MINIMA_APROBATORIA ?? 13)
});
