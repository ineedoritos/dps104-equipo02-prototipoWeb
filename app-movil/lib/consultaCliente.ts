import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState } from 'react-native';

import { vigilarRed } from '@/lib/red';
import { ErrorDominio } from '@/types/dominio';

/**
 * Cache unico de datos remotos (ADR-008): sin red las lecturas se pausan y se
 * reanudan solas; al volver a la app se refrescan las que ya estan viejas.
 */
export const consultaCliente = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      // Un rechazo del servidor no cambia al repetirlo; un fallo de red si puede.
      retry: (intentos, error) =>
        intentos < 2 && error instanceof ErrorDominio && error.codigo === 'ERR_SIN_CONEXION',
    },
    // Las escrituras no se encolan sin red: fallan de inmediato con un mensaje claro.
    mutations: { networkMode: 'always', retry: false },
  },
});

vigilarRed();

AppState.addEventListener('change', (estado) => focusManager.setFocused(estado === 'active'));
