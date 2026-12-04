/** Conversión entre snake_case (MySQL) y camelCase (JSON de la API). */
export const aCamel = texto => texto.replace(/_([a-z])/g, (_, letra) => letra.toUpperCase());
export const aSnake = texto => texto.replace(/[A-Z]/g, letra => `_${letra.toLowerCase()}`);

export function filaACamel(fila) {
  if (!fila) return fila;
  const resultado = {};
  for (const [clave, valor] of Object.entries(fila)) {
    resultado[aCamel(clave)] = valor;
  }
  return resultado;
}

/** Promedio ponderado de una lista de notas { calificacion, ponderacion }. */
export function promedioPonderado(notas) {
  const pesos = notas.reduce((suma, n) => suma + Number(n.ponderacion), 0);
  if (!pesos) return null;
  const total = notas.reduce((suma, n) => suma + Number(n.calificacion) * Number(n.ponderacion), 0);
  return Math.round((total / pesos) * 100) / 100;
}
