import type { ReactNode } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import type { ResultadoConsulta } from '@/hooks/useConsulta';
import { colores, espaciados } from '@/lib/tema';

export interface EstadoConsultaProps<T> {
  consulta: ResultadoConsulta<T>;
  /** Contenido cuando ya hay datos (`listo` o `vacio`). Recibe los datos sin `undefined`. */
  children: (datos: T) => ReactNode;
}

/**
 * Estados de una lectura remota (RNF04): cargando la primera vez, error con
 * reintento y, si ya hubo datos, los conserva mientras recarga.
 */
export function EstadoConsulta<T>({ consulta, children }: EstadoConsultaProps<T>) {
  const { datos, estado, error, recargar, recargando } = consulta;

  const avisoError =
    estado === 'error' ? (
      <Aviso
        accion={
          <Boton cargando={recargando} onPress={recargar} tamano="sm" titulo="Reintentar" variante="secundario" />
        }
        texto={error?.message ?? 'No pudimos cargar la información.'}
        tipo="error"
      />
    ) : null;

  if (avisoError && datos === undefined) {
    return avisoError;
  }

  if (datos === undefined) {
    return (
      <View accessibilityLabel="Cargando" style={estilos.cargando}>
        <ActivityIndicator color={colores.acento} size="large" />
      </View>
    );
  }

  // Si una recarga falla, se avisa encima y se siguen mostrando los ultimos datos.
  return (
    <>
      {avisoError}
      {children(datos)}
    </>
  );
}

const estilos = StyleSheet.create({
  cargando: {
    alignItems: 'center',
    paddingVertical: espaciados.xxl,
  },
});
