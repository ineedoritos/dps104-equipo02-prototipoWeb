import { Slot } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisoConsulta } from '@/components/ui/EstadoConsulta';
import { EncabezadoGrupo } from '@/features/grupos/components/EncabezadoGrupo';
import { useMarcoGrupo } from '@/features/grupos/hooks/useMarcoGrupo';
import { useBordeInferior } from '@/hooks/useBordeInferior';
import { colores, espaciados } from '@/lib/tema';

/**
 * Secciones del grupo (Jornadas, Integrantes, Reportes). El encabezado y las
 * pestañas quedan fijos; cambiar de seccion cambia solo el contenido (Slot).
 */
export default function SeccionesGrupoLayout() {
  const marco = useMarcoGrupo();
  const { grupo, rol, consulta } = marco;
  const bordeInferior = useBordeInferior();

  // El layout del grupo solo deja pasar con los datos cargados.
  if (!grupo || !rol) return null;

  return (
    <SafeAreaView edges={bordeInferior} style={estilos.pantalla}>
      <EncabezadoGrupo
        grupo={grupo}
        onCambiarSeccion={marco.cambiarSeccion}
        onVolver={marco.volver}
        rol={rol}
        seccion={marco.seccion}
      />
      {consulta.isError ? (
        <View style={estilos.aviso}>
          <AvisoConsulta consulta={consulta} />
        </View>
      ) : null}
      <View style={estilos.contenido}>
        <Slot />
      </View>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  pantalla: {
    backgroundColor: colores.papel,
    flex: 1,
  },
  contenido: {
    flex: 1,
  },
  aviso: {
    padding: espaciados.lg,
  },
});
