import { Slot } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AvisoConsulta, EsqueletoConsulta } from '@/components/ui/EstadoConsulta';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Pantalla } from '@/components/ui/Pantalla';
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

  if (!grupo || !rol) {
    return (
      <Pantalla onVolver={marco.volver} titulo="Grupo">
        <AvisoSinAcceso
          grupoIdHistorial={marco.grupoId}
          texto="Este grupo no está disponible para tu cuenta."
        />
      </Pantalla>
    );
  }

  return (
    <SafeAreaView edges={bordeInferior} style={estilos.pantalla}>
      <EncabezadoGrupo
        grupo={grupo}
        onCambiarSeccion={marco.cambiarSeccion}
        onConfiguracion={marco.abrirConfiguracion}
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
        {/* El Slot permanece montado para conservar el navegador. */}
        <View style={[estilos.contenido, marco.cargandoSeccion && estilos.oculto]}>
          <Slot />
        </View>
        {marco.cargandoSeccion ? (
          <View style={estilos.carga}>
            <EsqueletoConsulta etiqueta={`Cargando ${marco.cargandoSeccion}`} />
          </View>
        ) : null}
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
  carga: {
    padding: espaciados.lg,
  },
  oculto: {
    display: 'none',
  },
  aviso: {
    padding: espaciados.lg,
  },
  
});
