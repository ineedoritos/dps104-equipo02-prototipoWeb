import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { rutas } from '@/lib/rutas';
import { espaciados } from '@/lib/tema';

export interface AvisoSinAccesoProps {
  texto: string;
  /** Ofrece Mi historial filtrado por ese grupo (los registros se conservan). */
  grupoIdHistorial?: string;
}

/**
 * Estado de error de acceso: la ruta no existe o la sesion ya no tiene el rol
 * necesario. Siempre ofrece una salida segura.
 */
export function AvisoSinAcceso({ texto, grupoIdHistorial }: AvisoSinAccesoProps) {
  const router = useRouter();
  return (
    <Aviso
      accion={
        <View style={estilos.acciones}>
          {grupoIdHistorial ? (
            <Boton
              onPress={() => router.replace(rutas.historial(grupoIdHistorial))}
              tamano="sm"
              titulo="Ver mis asistencias"
            />
          ) : null}
          <Boton
            onPress={() => router.replace(rutas.misGrupos)}
            tamano="sm"
            titulo="Ir a Mis grupos"
            variante="secundario"
          />
        </View>
      }
      texto={texto}
      tipo="error"
    />
  );
}

const estilos = StyleSheet.create({
  acciones: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciados.sm,
  },
});
