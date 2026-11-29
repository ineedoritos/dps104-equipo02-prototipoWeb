import { useRouter } from 'expo-router';

import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { Pantalla } from '@/components/ui/Pantalla';
import { ResumenParticipacion } from '@/features/historial/components/ResumenParticipacion';
import { useContextoGrupo } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { obtenerMiHistorial } from '@/lib/gruposStore';
import { rutas } from '@/lib/rutas';

/** 24 · Mi reporte del grupo (reporte propio del participante, HU14 CA05). */
export default function MiReporteGrupoScreen() {
  const router = useRouter();
  const { grupo, grupoId } = useContextoGrupo();
  const volver = useVolver(rutas.grupo(grupoId));
  const resumen = useDatosStore(() => obtenerMiHistorial(grupoId));

  if (!grupo) {
    return (
      <Pantalla onVolver={volver} titulo="Mi reporte del grupo">
        <AvisoSinAcceso grupoIdHistorial={grupoId} texto="Este grupo ya no está disponible." />
      </Pantalla>
    );
  }

  return (
    <Pantalla
      onVolver={volver}
      pie={
        <Boton icono="reloj" onPress={() => router.push(rutas.historial(grupoId))} titulo="Consultar historial" />
      }
      titulo={grupo.nombre}
    >
      {resumen.registros.length > 0 ? (
        <ResumenParticipacion resumen={resumen} />
      ) : (
        <EstadoVacio
          descripcion="Cuando participes en una jornada de este grupo, verás aquí tu asistencia y tus horas."
          icono="reportes"
          titulo="Aún no tienes registros en este grupo"
        />
      )}
    </Pantalla>
  );
}
