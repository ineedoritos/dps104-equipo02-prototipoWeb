/** Traduce errores de Supabase y de red a mensajes claros en espanol. */
export function mensajeDeError(error: unknown, respaldo: string): string {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return "No hay conexión. Revisa tu internet e inténtalo de nuevo.";
  }
  const texto =
    error instanceof Error
      ? error.message
      : typeof error === "object" && error !== null && "message" in error
        ? String((error as { message: unknown }).message)
        : "";

  if (texto.includes("ERR_NO_AUTORIZADO")) {
    return "No tienes permiso para consultar esta información.";
  }
  if (/invalid login credentials/i.test(texto)) {
    return "Correo o contraseña incorrectos. Verifica tus datos e inténtalo de nuevo.";
  }
  if (/email not confirmed/i.test(texto)) {
    return "Tu correo aún no está confirmado. Revisa tu bandeja de entrada.";
  }
  if (/failed to fetch|network|fetch failed/i.test(texto)) {
    return "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.";
  }
  if (/jwt expired|refresh token/i.test(texto)) {
    return "Tu sesión expiró. Vuelve a iniciar sesión.";
  }
  return respaldo;
}
