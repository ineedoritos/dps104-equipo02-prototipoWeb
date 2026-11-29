import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { Texto } from '@/components/ui/Texto';
import type { MarcaQR } from '@/features/jornadas/hooks/useEscanerQR';
import { espaciados, forma, radios } from '@/lib/tema';

const PARA_QUE: Record<MarcaQR, string> = {
  presencia: 'Permite el acceso a la cámara para leer el código QR de la jornada y registrar tu presencia.',
  entrada: 'Permite el acceso a la cámara para leer el código QR de la jornada y registrar tu entrada.',
  salida: 'Permite el acceso a la cámara para leer el código QR y registrar tu salida.',
};

const SIN_CAMARA: Record<MarcaQR, string> = {
  presencia: 'No se registró tu presencia. Puedes habilitar la cámara o pedir al responsable que registre tu asistencia.',
  entrada: 'No se registró tu entrada. Puedes habilitar la cámara o pedir al responsable que registre tu asistencia.',
  salida: 'No se registró tu salida. Tu entrada sigue registrada. Pide ayuda al responsable o habilita la cámara.',
};

export interface AvisoPermisoProps {
  marca: MarcaQR;
  denegado: boolean;
  onPermitir: () => void;
  onNoPermitir: () => void;
  onVolver: () => void;
  onAbrirAjustes: () => void;
}

/**
 * AvisoPermiso: explicacion previa (14a, 14c) y recuperacion cuando se
 * niega la camara (14b, 14d). Negar nunca borra el estado anterior.
 */
export function AvisoPermiso({ marca, denegado, onPermitir, onNoPermitir, onVolver, onAbrirAjustes }: AvisoPermisoProps) {
  return (
    <View style={estilos.contenedor}>
      <View style={[estilos.circulo, denegado && estilos.circuloDenegado]}>
        <Icono color={denegado ? forma.roseInk : forma.blueInk} nombre="camara" tamano={28} />
      </View>
      <Texto centrado variante="encabezado">
        {denegado ? 'Cámara no disponible' : 'Permiso de cámara'}
      </Texto>
      <Texto centrado tono="suave" variante="cuerpoSm">
        {denegado ? SIN_CAMARA[marca] : PARA_QUE[marca]}
      </Texto>

      <View style={estilos.acciones}>
        {denegado ? (
          <>
            <Boton onPress={onPermitir} titulo="Volver a solicitar permiso" />
            <Boton onPress={onVolver} titulo="Volver a la jornada" variante="secundario" />
            <Boton onPress={onAbrirAjustes} tamano="sm" titulo="Abrir ajustes del teléfono" variante="fantasma" />
          </>
        ) : (
          <>
            <Boton onPress={onPermitir} titulo="Permitir acceso" />
            <Boton onPress={onNoPermitir} titulo="No permitir" variante="secundario" />
          </>
        )}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    alignItems: 'center',
    backgroundColor: forma.paper,
    borderRadius: radios.superficie,
    gap: espaciados.md,
    paddingHorizontal: espaciados.xl,
    paddingVertical: espaciados.xxl,
  },
  circulo: {
    alignItems: 'center',
    backgroundColor: forma.blue,
    borderRadius: radios.pill,
    height: 66,
    justifyContent: 'center',
    width: 66,
  },
  circuloDenegado: {
    backgroundColor: forma.rose,
  },
  acciones: {
    alignSelf: 'stretch',
    gap: espaciados.sm,
    marginTop: espaciados.sm,
  },
});
