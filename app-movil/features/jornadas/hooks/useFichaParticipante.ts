import { useState } from 'react';

import { useContextoJornada, useParametro } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { fechaEnZona, fechaHoraEnZona } from '@/lib/fecha';
import { horaCorta } from '@/lib/formato';
import { obtenerFotosDeJornada, retirarFoto } from '@/lib/fotosStore';
import { obtenerAsistenciasDeJornada, obtenerParticipantesActivos } from '@/lib/gruposStore';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { sincronizarGrupo } from '@/lib/puenteMock';
import { rutas } from '@/lib/rutas';
import { registrarAsistenciaManual } from '@/lib/servicios/asistencias';
import type { EstadoAsistencia } from '@/types/dominio';

/**
 * Ficha del participante (10): asistencia, entrada y salida, tiempo
 * reconocido con motivo (HU09 CA03) y aprobacion (HU12). Guardar actualiza
 * el unico registro de la persona en la jornada (HU07 CA03).
 */
export function useFichaParticipante() {
  const contexto = useContextoJornada(['grupos', 'fotos']);
  const { grupoId, jornadaId, jornada } = contexto;
  const participanteId = useParametro('participanteId');
  const volver = useVolver(rutas.asistencia({ grupoId, jornadaId }));

  const { participante, registro, fotos } = useDatosStore(
    () => ({
      participante: grupoId
        ? obtenerParticipantesActivos(grupoId).find((p) => p.usuario_id === participanteId)
        : undefined,
      registro: jornadaId
        ? obtenerAsistenciasDeJornada(jornadaId).find((a) => a.participante_id === participanteId)
        : undefined,
      fotos: jornadaId ? obtenerFotosDeJornada(jornadaId).filter((f) => f.autor_id === participanteId) : [],
    }),
    ['grupos', 'fotos'],
  );

  const inicioDefecto = jornada ? horaCorta(jornada.inicio_en) : '08:00';
  const finDefecto = jornada ? horaCorta(jornada.fin_en) : '12:00';

  const [estado, setEstado] = useState<EstadoAsistencia>(registro?.estado ?? 'presente');
  const [motivoAusencia, setMotivoAusencia] = useState(registro?.motivo_ausencia ?? '');
  const [entrada, setEntrada] = useState(registro?.hora_entrada ? horaCorta(registro.hora_entrada) : inicioDefecto);
  const [salida, setSalida] = useState(registro?.hora_salida ? horaCorta(registro.hora_salida) : finDefecto);
  const [reconocidos, setReconocidos] = useState(
    registro?.minutos_reconocidos == null ? '' : String(registro.minutos_reconocidos),
  );
  const [motivoAjuste, setMotivoAjuste] = useState(registro?.motivo_ajuste ?? '');
  const [aprobar, setAprobar] = useState(registro?.estado_validacion === 'aprobado');
  const [error, setError] = useState('');

  let duracion: number | null = null;
  if (jornada) {
    const fecha = fechaEnZona(jornada.inicio_en);
    const minutos = Math.floor(
      (fechaHoraEnZona(fecha, salida).getTime() - fechaHoraEnZona(fecha, entrada).getTime()) / 60000,
    );
    duracion = Number.isNaN(minutos) || minutos <= 0 ? null : minutos;
  }
  const reconocidosNumero = reconocidos.trim() === '' ? duracion : Number.parseInt(reconocidos, 10);
  const exigeMotivoAjuste =
    duracion !== null && reconocidosNumero !== null && !Number.isNaN(reconocidosNumero) && reconocidosNumero < duracion;

  const conHoras = Boolean(jornada?.control_horas && estado === 'presente');
  // La aprobacion (HU12) aun no tiene servidor: no se ofrece.
  const puedeAprobar = false;

  const guardar = async () => {
    if (!jornada) return;
    setError('');
    if (conHoras && duracion === null) {
      hapticaError();
      setError('La salida debe ser posterior a la entrada.');
      return;
    }
    if (conHoras && (reconocidosNumero === null || Number.isNaN(reconocidosNumero))) {
      hapticaError();
      setError('Escribe el tiempo reconocido en minutos.');
      return;
    }
    try {
      const fecha = fechaEnZona(jornada.inicio_en);
      await registrarAsistenciaManual({
        jornadaId: jornada.id,
        participanteId,
        estado,
        motivoAusencia: motivoAusencia || undefined,
        ...(conHoras
          ? {
              horaEntrada: fechaHoraEnZona(fecha, entrada).toISOString(),
              horaSalida: fechaHoraEnZona(fecha, salida).toISOString(),
              minutosReconocidos: reconocidosNumero ?? undefined,
              motivoAjuste: motivoAjuste || undefined,
            }
          : null),
      });
      await sincronizarGrupo(grupoId);
      hapticaExito();
      volver();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos guardar los cambios. Intenta de nuevo.'));
    }
  };

  const retirar = (fotoId: string) => {
    try {
      retirarFoto(fotoId);
    } catch (err) {
      setError(mensajeDeError(err, 'No pudimos retirar la fotografía.'));
    }
  };

  return {
    ...contexto,
    volver,
    participante,
    registro,
    fotos,
    estado,
    setEstado,
    motivoAusencia,
    setMotivoAusencia,
    entrada,
    setEntrada,
    salida,
    setSalida,
    duracion,
    reconocidos,
    setReconocidos,
    motivoAjuste,
    setMotivoAjuste,
    exigeMotivoAjuste,
    aprobar,
    setAprobar,
    conHoras,
    puedeAprobar,
    error,
    guardar,
    retirar,
  };
}
