import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import * as Network from 'expo-network';
import { AppState } from 'react-native';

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

onlineManager.setEventListener((cambiar) => {
  const aplicar = (estado: Network.NetworkState) => cambiar(estado.isConnected !== false);
  // El listener solo avisa de cambios: se lee tambien el estado al abrir.
  void Network.getNetworkStateAsync().then(aplicar).catch(() => undefined);
  const suscripcion = Network.addNetworkStateListener(aplicar);
  return () => suscripcion.remove();
});

AppState.addEventListener('change', (estado) => focusManager.setFocused(estado === 'active'));
