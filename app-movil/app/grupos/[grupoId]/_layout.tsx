import { Stack, useRouter } from 'expo-router';

import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { Pantalla } from '@/components/ui/Pantalla';
import { useGrupoQuery } from '@/features/grupos/consultas';
import { useParametro } from '@/hooks/useContexto';
import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { rutas } from '@/lib/rutas';
import { colores } from '@/lib/tema';

/**
 * GrupoStack. Aqui se resuelven una sola vez la carga, el error, la falta de
 * red y el acceso: las pantallas internas reciben el grupo ya cargado.
 */
export default function GrupoLayout() {
  const router = useRouter();
  const grupoId = useParametro('grupoId');
  const consulta = useGrupoQuery(grupoId);
  useRecargarAlEnfocar(consulta.refetch);

  if (!consulta.data) {
    const volver = () => (router.canGoBack() ? router.back() : router.replace(rutas.misGrupos));
    return (
      <Pantalla onVolver={volver} titulo="Grupo">
        <EstadoConsulta consulta={consulta}>
          {() => (
            <AvisoSinAcceso grupoIdHistorial={grupoId} texto="Este grupo no está disponible para tu cuenta." />
          )}
        </EstadoConsulta>
      </Pantalla>
    );
  }

  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colores.papel }, headerShown: false }}>
      <Stack.Screen name="(pestanas)" options={{ animation: 'none' }} />
    </Stack>
  );
}
