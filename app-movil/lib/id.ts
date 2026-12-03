/**
 * Identificador (UUID v4) elegido por el telefono antes de crear algo. Si la
 * respuesta se pierde, reintentar con el mismo id no crea un duplicado.
 */
export function nuevoId(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (letra) => {
    const azar = Math.floor(Math.random() * 16);
    return (letra === 'x' ? azar : (azar % 4) + 8).toString(16);
  });
}
