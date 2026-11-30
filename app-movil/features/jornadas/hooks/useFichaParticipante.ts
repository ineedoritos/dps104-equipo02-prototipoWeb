import { useState } from 'react';

import { useContextoJornada, useParametro } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { fechaEnZona, fechaHoraEnZona } from '@/lib/fecha';
import { horaCorta } from '@/lib/formato';
import { obtenerFotosDeJornada, retirarFoto } from '@/lib/fotosStore';
import {
  ajustarHorasAsistencia,
  aprobarAsistencia,
  guardarAsistenciasManual,
  obtenerAsistenciasDeJornada,
  obtenerParticipantesActivos,
  tieneHorasIncompletas,
} from '@/lib/gruposStore';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import type { EstadoAsistencia } from '@/types/dominio';

/**
 * Ficha del participante (10): asistencia, entrada y salida, tiempo
 * reconocido con motivo (HU09 CA03) y aprobacion (HU12). Guardar actualiza
 * el unico registro de la persona en la jornada (HU07 CA03).
 */
export function useFichaParticipante() {
  const contexto = useContextoJornada(['grupos', 'fotos']);
  const { grupoId, jornadaId, jornada, sesion } = contexto;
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
  const puedeAprobar = Boolean(jornada?.requiere_validacion && participanteId !== sesion?.id);

  const guardar = () => {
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
      if (estado !== registro?.estado || motivoAusencia !== (registro?.motivo_ausencia ?? '')) {
        guardarAsistenciasManual(jornada.id, [{ participanteId, estado, motivoAusencia }]);
      }
      const horasCambiaron =
        !registro?.hora_entrada ||
        entrada !== horaCorta(registro.hora_entrada) ||
        salida !== horaCorta(registro.hora_salida) ||
        reconocidosNumero !== (registro.minutos_reconocidos ?? duracion) ||
        motivoAjuste !== (registro.motivo_ajuste ?? '');
      if (conHoras && horasCambiaron && reconocidosNumero !== null) {
        ajustarHorasAsistencia(jornada.id, participanteId, {
          horaEntrada: entrada,
          horaSalida: salida,
          minutosReconocidos: reconocidosNumero,
          motivoAjuste,
        });
      }
      if (aprobar && puedeAprobar) {
        const actual = obtenerAsistenciasDeJornada(jornada.id).find((a) => a.participante_id === participanteId);
        if (actual && actual.estado_validacion === 'pendiente' && !tieneHorasIncompletas(jornada, actual)) {
          aprobarAsistencia(actual.id);
        }
      }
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
