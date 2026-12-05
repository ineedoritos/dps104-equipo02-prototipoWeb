import { useState } from 'react';

import { asistenciaDe, participantesActivos, tieneFoto } from '@/features/grupos/modelo';
import { useFotosQuery } from '@/features/jornadas/consultas';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada, useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { avisarError } from '@/lib/avisos';
import { aErrorDominio, mensajeDeError } from '@/lib/errores';
import { fechaEnZona, fechaHoraEnZona } from '@/lib/fecha';
import { horaCorta } from '@/lib/formato';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import { retirarFotos } from '@/lib/servicios/fotos';
import { aprobarAsistencias, registrarAsistenciaManual, type RegistroManual } from '@/lib/servicios/asistencias';
import { ErrorDominio, type EstadoAsistencia } from '@/types/dominio';

/**
 * Ficha del participante (10): asistencia, entrada y salida, tiempo
 * reconocido con motivo (HU09 CA03) y aprobacion (HU12). Guardar actualiza
 * el unico registro de la persona en la jornada (HU07 CA03).
 */
export function useFichaParticipante() {
  const contexto = useContextoJornada();
  const { grupoId, jornadaId, jornada } = contexto;
  const participanteId = useParametro('participanteId');
  const volver = useVolver(rutas.asistencia({ grupoId, jornadaId }));

  const participante = participantesActivos(contexto.datos).find((p) => p.usuario_id === participanteId);
  const registro = asistenciaDe(contexto.datos, jornadaId, participanteId);
  const fotos = (useFotosQuery(grupoId, jornadaId).data ?? []).filter((f) => f.autor_id === participanteId);
  // Guardar deja el registro en pendiente; si se pidio, se aprueba a continuacion.
  const guardado = useAccion(async ({ aprobarDespues, ...datos }: RegistroManual & { aprobarDespues: boolean }) => {
    const asistenciaId = await registrarAsistenciaManual(datos);
    if (!aprobarDespues) return;
    try {
      await aprobarAsistencias(datos.jornadaId, [asistenciaId]);
    } catch (err) {
      // El registro ya quedo guardado: no hay que decir que fallo el guardado.
      throw new ErrorDominio(
        aErrorDominio(err).codigo,
        'Los cambios se guardaron, pero no pudimos aprobarlos. Intenta guardar de nuevo.',
      );
    }
  });

  const [estado, setEstado] = useState<EstadoAsistencia>(registro?.estado ?? 'presente');
  const [motivoAusencia, setMotivoAusencia] = useState(registro?.motivo_ausencia ?? '');
  const [entrada, setEntrada] = useState(registro?.hora_entrada ? horaCorta(registro.hora_entrada) : '');
  const [salida, setSalida] = useState(registro?.hora_salida ? horaCorta(registro.hora_salida) : '');
  const [horasReconocidas, setHorasReconocidas] = useState(
    registro?.minutos_reconocidos == null ? '' : String(Math.floor(registro.minutos_reconocidos / 60)),
  );
  const [minutosReconocidos, setMinutosReconocidos] = useState(
    registro?.minutos_reconocidos == null ? '' : String(registro.minutos_reconocidos % 60),
  );
  const [versionInicial] = useState(() => JSON.stringify(registro ?? null));
  const [motivoAjuste, setMotivoAjuste] = useState(registro?.motivo_ajuste ?? '');
  const [aprobar, setAprobar] = useState(registro?.estado_validacion === 'aprobado');
  const [error, setError] = useState('');

  const fecha = jornada ? fechaEnZona(jornada.inicio_en) : '';
  // Si la hora no cambio se conserva el instante guardado (con segundos).
  const instante = (original: string | null | undefined, hora: string) =>
    original && horaCorta(original) === hora ? original : fechaHoraEnZona(fecha, hora).toISOString();

  let duracion: number | null = null;
  if (jornada && entrada && salida) {
    const minutos = Math.floor(
      (Date.parse(instante(registro?.hora_salida, salida)) - Date.parse(instante(registro?.hora_entrada, entrada))) / 60000,
    );
    duracion = Number.isNaN(minutos) || minutos <= 0 ? null : minutos;
  }

  const hayReconocido = horasReconocidas !== '' || minutosReconocidos !== '';
  const horasValidas = horasReconocidas === '' || /^\d+$/.test(horasReconocidas);
  const minutosValidos =
    minutosReconocidos === '' || (/^\d+$/.test(minutosReconocidos) && Number(minutosReconocidos) < 60);
  let reconocidosNumero: number | null = duracion;
  if (hayReconocido) {
    reconocidosNumero =
      horasValidas && minutosValidos ? Number(horasReconocidas || 0) * 60 + Number(minutosReconocidos || 0) : NaN;
  }
  const reconocidoValido = reconocidosNumero === null || !Number.isNaN(reconocidosNumero);
  const exigeMotivoAjuste =
    duracion !== null && reconocidosNumero !== null && reconocidoValido && reconocidosNumero < duracion;
  const horasIncoherentes = Boolean((!entrada && salida) || (entrada && salida && duracion === null));
  const reconocidoFueraDeRango =
    !reconocidoValido ||
    (hayReconocido && !duracion) ||
    (duracion !== null && reconocidosNumero !== null && reconocidosNumero > duracion);

  const conHoras = Boolean(jornada?.control_horas && estado === 'presente');
  // Nadie aprueba su propio registro (HU12 CA04).
  const puedeAprobar = Boolean(jornada?.requiere_validacion && participanteId !== contexto.sesion?.id);

  const guardar = async () => {
    if (!jornada || guardado.isPending) return;
    setError('');
    if (JSON.stringify(registro ?? null) !== versionInicial) {
      setError('La asistencia cambió mientras editabas. Vuelve a abrir la ficha para revisar los datos actuales.');
      return;
    }
    if (conHoras && horasIncoherentes) {
      hapticaError();
      setError('Revisa las horas: la salida requiere una entrada y debe ser posterior.');
      return;
    }
    if (conHoras && reconocidoFueraDeRango) {
      hapticaError();
      setError('Revisa el tiempo reconocido: los minutos deben ser menores de 60 y el total no puede superar la duración registrada.');
      return;
    }
    if (conHoras && exigeMotivoAjuste && !motivoAjuste.trim()) {
      hapticaError();
      setError('Escribe el motivo del ajuste del tiempo reconocido.');
      return;
    }
    try {
      await guardado.mutateAsync({
        jornadaId: jornada.id,
        aprobarDespues: puedeAprobar && aprobar,
        participanteId,
        estado,
        motivoAusencia: motivoAusencia || undefined,
        ...(conHoras
          ? {
              horaEntrada: entrada ? instante(registro?.hora_entrada, entrada) : undefined,
              horaSalida: salida ? instante(registro?.hora_salida, salida) : undefined,
              minutosReconocidos: reconocidosNumero ?? undefined,
              motivoAjuste: motivoAjuste || undefined,
            }
          : null),
      });
      hapticaExito();
      volver();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos guardar los cambios. Intenta de nuevo.'));
    }
  };

  const retiro = useAccion(retirarFotos);
  const retirar = (fotoId: string) => {
    retiro.mutate([fotoId], {
      onError: (err) => avisarError(mensajeDeError(err, 'No pudimos retirar la fotografía.')),
    });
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
    horasReconocidas,
    setHorasReconocidas,
    minutosReconocidos,
    setMinutosReconocidos,
    motivoAjuste,
    setMotivoAjuste,
    exigeMotivoAjuste,
    aprobar,
    setAprobar,
    conHoras,
    puedeAprobar,
    sinFotoObligatoria:
      jornada?.modo_fotos === 'obligatorias' && estado === 'presente' && !tieneFoto(contexto.datos, jornadaId, participanteId),
    error,
    enviando: guardado.isPending,
    guardar,
    retirar,
  };
}
