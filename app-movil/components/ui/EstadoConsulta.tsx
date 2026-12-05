import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { mensajeDeError } from '@/lib/errores';
import { comprobarRed } from '@/lib/red';
import { colores, espaciados, forma, radios } from '@/lib/tema';

const SIN_CONEXION = 'No hay conexión. Revisa tu internet e intenta de nuevo.';

/**
 * Error o falta de red de una lectura, con reintento (RNF04). Si ya hay datos y
 * solo falta la red, basta el aviso flotante: no se empuja el contenido.
 */
export function AvisoConsulta({ consulta }: { consulta: UseQueryResult<unknown> }) {
  const sinRed = consulta.fetchStatus === 'paused';
  const hayDatos = consulta.data !== undefined;
  if (sinRed && hayDatos) return null;
  if (!sinRed && !consulta.isError) return null;

  const reintentar = async () => {
    // Primero se vuelve a mirar la red: en pausa, recargar no haria nada.
    if (await comprobarRed()) await consulta.refetch();
  };

  return (
    <Aviso
      accion={
        <Boton
          cargando={consulta.fetchStatus === 'fetching'}
          onPress={() => void reintentar()}
          tamano="sm"
          titulo="Reintentar"
          variante="secundario"
        />
      }
      texto={sinRed ? SIN_CONEXION : mensajeDeError(consulta.error, 'No pudimos cargar la información.')}
      tipo="error"
    />
  );
}

export interface EstadoConsultaProps<T> {
  consulta: UseQueryResult<T>;
  esqueleto?: ReactNode;
  /** Se dibuja solo cuando ya hay datos. */
  children: (datos: T) => ReactNode;
}

/**
 * Primera carga, error y falta de red de una lectura. Si ya habia datos, se
 * conservan y el aviso aparece encima.
 */
export function EstadoConsulta<T>({ consulta, children, esqueleto }: EstadoConsultaProps<T>) {
  const { data, isError, fetchStatus } = consulta;

  if (data === undefined && !isError && fetchStatus !== 'paused') {
    return esqueleto ?? (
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

/** Indicador estatico para no inventar datos ni depender de animaciones. */
export function EsqueletoConsulta({ etiqueta }: { etiqueta: string }) {
  return (
    <View accessibilityLabel={etiqueta} accessibilityRole="progressbar" style={estilos.esqueleto}>
      <View style={estilos.lineaCorta} />
      <View style={estilos.bloque} />
      <View style={estilos.bloque} />
    </View>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    paddingVertical: espaciados.xxl,
  },
  esqueleto: { gap: espaciados.md },
  lineaCorta: { backgroundColor: forma.fill, borderRadius: radios.campo, height: 20, width: '55%' },
  bloque: { backgroundColor: forma.paper, borderRadius: radios.tarjeta, height: 88 },
});
