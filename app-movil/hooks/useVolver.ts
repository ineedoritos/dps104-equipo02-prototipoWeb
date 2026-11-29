import { type Href, useRouter } from 'expo-router';

/**
 * Retorno por contexto (regla de retorno, seccion 11.3.1): vuelve a la
 * pantalla anterior y, si no hay historial (por ejemplo, al abrir desde una
 * notificacion), va al contexto superior indicado. Nunca abre otro grupo,
 * jornada o participante.
 */
export function useVolver(contextoSuperior: Href) {
  const router = useRouter();
  return () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(contextoSuperior);
    }
  };
}
