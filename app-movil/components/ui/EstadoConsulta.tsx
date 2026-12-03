import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { mensajeDeError } from '@/lib/errores';
import { colores, espaciados } from '@/lib/tema';

const SIN_CONEXION = 'No hay conexión. Revisa tu internet e intenta de nuevo.';
const DATOS_GUARDADOS = 'Sin conexión. Ves la última información cargada.';

/** Aviso de red o de error de una consulta, con reintento (RNF04). `null` si todo va bien. */
export function AvisoConsulta({ consulta }: { consulta: UseQueryResult<unknown> }) {
  const sinRed = consulta.fetchStatus === 'paused';
  if (!sinRed && !consulta.isError) return null;

  const hayDatos = consulta.data !== undefined;
  const texto = sinRed
    ? hayDatos
      ? DATOS_GUARDADOS
      : SIN_CONEXION
    : mensajeDeError(consulta.error, 'No pudimos cargar la información.');

  return (
    <Aviso
      accion={
        <Boton
          cargando={consulta.isFetching}
          onPress={() => void consulta.refetch()}
          tamano="sm"
          titulo="Reintentar"
          variante="secundario"
        />
      }
      texto={texto}
      tipo={sinRed && hayDatos ? 'info' : 'error'}
    />
  );
}

export interface EstadoConsultaProps<T> {
  consulta: UseQueryResult<T>;
  /** Se dibuja solo cuando ya hay datos. */
  children: (datos: T) => ReactNode;
}

/**
 * Primera carga, error y falta de red de una lectura. Si ya habia datos, se
 * conservan y el aviso aparece encima.
 */
export function EstadoConsulta<T>({ consulta, children }: EstadoConsultaProps<T>) {
  const { data, isError, fetchStatus } = consulta;

  if (data === undefined && !isError && fetchStatus !== 'paused') {
    return (
      <View accessibilityLabel="Cargando" style={estilos.cargando}>
        <ActivityIndicator color={colores.acento} size="large" />
      </View>
    );
  }

  return (
    <>
      <AvisoConsulta consulta={consulta} />
      {data === undefined ? null : children(data)}
    </>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    paddingVertical: espaciados.xxl,
  },
});
