import { configureStore, createSlice, type PayloadAction } from '@reduxjs/toolkit';

import type { UsuarioCuenta } from '@/types/dominio';

/** Redux guarda solo la sesion; los datos del servidor viven en TanStack Query (ADR-008). */
export interface EstadoCuenta {
  /** Sesion real de Supabase Auth (HU01). */
  sesionActual: UsuarioCuenta | null;
  /** `true` cuando ya se leyo la sesion guardada al abrir la app. */
  sesionLista: boolean;
}

const cuenta = createSlice({
  name: 'cuenta',
  initialState: { sesionActual: null, sesionLista: false } as EstadoCuenta,
  reducers: {
    actualizar: (estado, { payload }: PayloadAction<Partial<EstadoCuenta>>) => ({ ...estado, ...payload }),
  },
});

export const store = configureStore({ reducer: { cuenta: cuenta.reducer } });

export function estadoCuenta(): EstadoCuenta {
  return store.getState().cuenta;
}

export function guardarCuenta(cambios: Partial<EstadoCuenta>): void {
  store.dispatch(cuenta.actions.actualizar(cambios));
}
