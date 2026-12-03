import { Slot } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Encabezado } from '@/components/ui/Encabezado';
import { EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { EncabezadoGrupo } from '@/features/grupos/components/EncabezadoGrupo';
import { useMarcoGrupo } from '@/features/grupos/hooks/useMarcoGrupo';
import { colores, espaciados } from '@/lib/tema';

/**
 * Secciones del grupo (Jornadas, Integrantes, Reportes). El encabezado y las
 * pestañas quedan fijos; cambiar de seccion cambia solo el contenido (Slot).
 */
export default function SeccionesGrupoLayout() {
  const marco = useMarcoGrupo();
  const { grupo, rol, consulta } = marco;

  // Primera carga o error sin datos: encabezado simple y el estado de la consulta.
  if (consulta.datos === undefined) {
    return (
      <SafeAreaView edges={['bottom']} style={estilos.pantalla}>
        <Encabezado onVolver={marco.volver} titulo="Grupo" />
        <View style={estilos.aviso}>
          <EstadoConsulta consulta={consulta}>{() => null}</EstadoConsulta>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['bottom']} style={estilos.pantalla}>
      {grupo && rol ? (
        <>
          <EncabezadoGrupo
            grupo={grupo}
            onCambiarSeccion={marco.cambiarSeccion}
            onVolver={marco.volver}
            rol={rol}
            seccion={marco.seccion}
          />
          <View style={estilos.contenido}>
            <Slot />
          </View>
        </>
      ) : (
        <>
          <Encabezado onVolver={marco.volver} titulo="Grupo" />
          <View style={estilos.aviso}>
            <AvisoSinAcceso
              grupoIdHistorial={marco.grupoId || undefined}
              texto="Ya no eres integrante activo de este grupo o no está disponible. Tus registros anteriores siguen en Mi historial."
            />
          </View>
        </>
      )}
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
