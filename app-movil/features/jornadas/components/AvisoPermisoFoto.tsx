import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { Texto } from '@/components/ui/Texto';
import { espaciados, forma, radios } from '@/lib/tema';

export interface AvisoPermisoFotoProps {
  obligatoria?: boolean;
  onPermitir: () => void;
  onNoPermitir: () => void;
}

/** Explica el uso de la camara para la evidencia antes del aviso del sistema. */
export function AvisoPermisoFoto({
  obligatoria = false,
  onPermitir,
  onNoPermitir,
}: AvisoPermisoFotoProps) {
  return (
    <View style={estilos.contenedor}>
      <View style={estilos.circulo}>
        <Icono color={forma.lilacInk} nombre="camara" tamano={28} />
      </View>
      <Texto centrado variante="encabezado">
        Permiso de cámara
      </Texto>
      <Texto centrado tono="suave" variante="cuerpoSm">
        {obligatoria
          ? 'Permite el acceso a la cámara para tomar la fotografía de evidencia solicitada en esta jornada.'
          : 'Permite el acceso a la cámara para tomar la fotografía de evidencia. Es opcional: sin foto, tu asistencia no cambia.'}
      </Texto>
      <View style={estilos.acciones}>
        <Boton onPress={onPermitir} titulo="Permitir acceso" />
        <Boton
          onPress={onNoPermitir}
          titulo={obligatoria ? 'No permitir' : 'Continuar sin fotografía'}
          variante="secundario"
        />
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
    backgroundColor: forma.lilac,
    borderRadius: radios.pill,
    height: 66,
    justifyContent: 'center',
    width: 66,
  },
  acciones: {
    alignSelf: 'stretch',
    gap: espaciados.sm,
    marginTop: espaciados.sm,
  },
});
