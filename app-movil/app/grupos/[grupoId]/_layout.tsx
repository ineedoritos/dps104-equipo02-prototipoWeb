import { Stack, useRouter } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { View } from 'react-native';

import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { EsqueletoConsulta, EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { Pantalla } from '@/components/ui/Pantalla';
import { useGrupoQuery } from '@/features/grupos/consultas';
import { useContenidoDiferido } from '@/hooks/useContenidoDiferido';
import { useParametro } from '@/hooks/useContexto';
import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { rutas } from '@/lib/rutas';
import { claves } from '@/lib/claves';
import type { MisGrupos } from '@/lib/servicios/grupos';
import { colores } from '@/lib/tema';

/**
 * GrupoStack. Aqui se resuelven una sola vez la carga, el error, la falta de
 * red y el acceso: las pantallas internas reciben el grupo ya cargado.
 */
export default function GrupoLayout() {
  const router = useRouter();
  const grupoId = useParametro('grupoId');
  const cliente = useQueryClient();
  const consulta = useGrupoQuery(grupoId);
  useRecargarAlEnfocar(consulta.refetch);
  const { contenidoListo, alMostrarEsqueleto } = useContenidoDiferido();

  if (!consulta.data || !contenidoListo) {
    const volver = () => (router.canGoBack() ? router.back() : router.replace(rutas.misGrupos));
    const grupoEnLista = cliente
      .getQueryData<MisGrupos>(claves.misGrupos)
      ?.grupos.find((item) => item.grupo.id === grupoId);
    const nombreGrupo = consulta.data?.grupo.nombre ?? grupoEnLista?.grupo.nombre;
    const mostrarNombre = Boolean(nombreGrupo && (consulta.isPending || consulta.data));
    const esqueleto = (
      <View onLayout={alMostrarEsqueleto}>
        <EsqueletoConsulta etiqueta="Cargando grupo" />
      </View>
    );
    return (
      <Pantalla onVolver={volver} titulo={mostrarNombre ? nombreGrupo : 'Grupo'}>
        {consulta.data ? esqueleto : (
          <EstadoConsulta consulta={consulta} esqueleto={esqueleto}>
            {() => (
              <AvisoSinAcceso grupoIdHistorial={grupoId} texto="Este grupo no está disponible para tu cuenta." />
            )}
          </EstadoConsulta>
        )}
      </Pantalla>
    );
  }

  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colores.papel }, headerShown: false }}>
      <Stack.Screen name="(pestanas)" options={{ animation: 'none' }} />
    </Stack>
  );
}
