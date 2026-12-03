import { configureStore, createAction, createSlice } from '@reduxjs/toolkit';

import asistenciasJson from '@/data/asistenciasGrupo.json';
import gruposJson from '@/data/grupos.json';
import integrantesJson from '@/data/integrantes.json';
import jornadasJson from '@/data/jornadas.json';
import usuariosJson from '@/data/usuarios.json';
import type {
  Asistencia,
  CodigoQR,
  Grupo,
  IntegranteGrupo,
  Jornada,
  UsuarioCuenta,
} from '@/types/dominio';

interface EstadoGrupos {
  usuarios: UsuarioCuenta[];
  /** Sesion real de Supabase Auth (HU01). Redux solo guarda la sesion (ADR-007). */
  sesionActual: UsuarioCuenta | null;
  /** `true` cuando ya se leyo la sesion guardada al abrir la app. */
  sesionLista: boolean;
  grupos: Grupo[];
  integrantes: IntegranteGrupo[];
  jornadas: Jornada[];
  asistencias: Asistencia[];
  codigosQR: CodigoQR[];
}

const actualizar = createAction<Partial<EstadoGrupos>>('dominio/actualizar');

const cuenta = createSlice({
  name: 'cuenta',
  initialState: {
    usuarios: usuariosJson as UsuarioCuenta[],
    sesionActual: null as UsuarioCuenta | null,
    sesionLista: false,
  },
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(actualizar, (state, { payload }) => {
      if (payload.usuarios !== undefined) state.usuarios = payload.usuarios;
      if (payload.sesionActual !== undefined) state.sesionActual = payload.sesionActual;
      if (payload.sesionLista !== undefined) state.sesionLista = payload.sesionLista;
    });
  },
});

const grupos = createSlice({
  name: 'grupos',
  initialState: { grupos: gruposJson as Grupo[], integrantes: integrantesJson as IntegranteGrupo[] },
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(actualizar, (state, { payload }) => {
      if (payload.grupos !== undefined) state.grupos = payload.grupos;
      if (payload.integrantes !== undefined) state.integrantes = payload.integrantes;
    });
  },
});

const jornadas = createSlice({
  name: 'jornadas',
  initialState: {
    jornadas: jornadasJson as Jornada[],
    asistencias: asistenciasJson as Asistencia[],
    codigosQR: [] as CodigoQR[],
  },
  reducers: {},
  extraReducers: (builder) => {
    builder.addCase(actualizar, (state, { payload }) => {
      if (payload.jornadas !== undefined) state.jornadas = payload.jornadas;
      if (payload.asistencias !== undefined) state.asistencias = payload.asistencias;
      if (payload.codigosQR !== undefined) state.codigosQR = payload.codigosQR;
    });
  },
});

export const store = configureStore({
  reducer: { cuenta: cuenta.reducer, grupos: grupos.reducer, jornadas: jornadas.reducer },
});

export function estadoGrupos(): EstadoGrupos {
  const { cuenta, grupos, jornadas } = store.getState();
  return { ...cuenta, ...grupos, ...jornadas };
}

export function guardarEstadoGrupos(cambios: Partial<EstadoGrupos>): void {
  store.dispatch(actualizar(cambios));
}
