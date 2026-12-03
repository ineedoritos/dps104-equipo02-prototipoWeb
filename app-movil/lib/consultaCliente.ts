import { focusManager, QueryCache, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { comprobarRed, vigilarRed } from '@/lib/red';
import { ErrorDominio } from '@/types/dominio';

/**
 * Cache unico de datos remotos (ADR-008): sin red las lecturas se pausan y se
 * reanudan solas; al volver a la app se refrescan las que ya estan viejas.
 */
const REINTENTO_AUTOMATICO_MS = 5_000;

const esFalloDeRed = (error: unknown) => error instanceof ErrorDominio && error.codigo === 'ERR_SIN_CONEXION';

export const consultaCliente = new QueryClient({
  queryCache: new QueryCache({
    // Un fallo de red actualiza el aviso de conexion sin esperar al telefono.
    onError: (error) => {
      if (esFalloDeRed(error)) void comprobarRed();
    },
  }),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Mientras falle por la red se reintenta solo, sin tocar nada.
      refetchInterval: (consulta) => (esFalloDeRed(consulta.state.error) ? REINTENTO_AUTOMATICO_MS : false),
      // Un rechazo del servidor no cambia al repetirlo; un fallo de red si puede.
      retry: (intentos, error) => intentos < 2 && esFalloDeRed(error),
    },
    // Las escrituras no se encolan sin red: fallan de inmediato con un mensaje claro.
    mutations: { networkMode: 'always', retry: false },
  },
});

vigilarRed();

AppState.addEventListener('change', (estado) => focusManager.setFocused(estado === 'active'));
