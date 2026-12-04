/** Envuelve un controlador async para enviar los errores al middleware de errores. */
export const asyncHandler = controlador => (req, res, next) =>
  Promise.resolve(controlador(req, res, next)).catch(next);
