import { useRouter } from 'expo-router';
import { useState } from 'react';

import { asistenciasDeJornada, participantesActivos, registrosAprobables } from '@/features/grupos/modelo';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { avisarError } from '@/lib/avisos';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import { aprobarAsistencias, registrarAsistenciaManual, type RegistroManual } from '@/lib/servicios/asistencias';
import type { Asistencia, EstadoAsistencia } from '@/types/dominio';

interface Borrador {
  estado: EstadoAsistencia | null;
  motivo: string;
}

/**
 * Asistencia (09) y su estado guardado (09u). Pasar lista es rapido: se marca
 * P/A/J en la fila y se guarda la lista completa; las horas, el motivo del
 * ajuste y la validacion se ven en la ficha de cada persona (10).
 */
export function useAsistencia() {
  const router = useRouter();
  const contexto = useContextoJornada();
  const { grupoId, jornadaId, jornada } = contexto;
  const ids = { grupoId, jornadaId };
  const volver = useVolver(rutas.jornada(ids));

  const [borradores, setBorradores] = useState<Record<string, Borrador>>({});
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardado, setGuardado] = useState(false);
  // En serie: si una falla, las anteriores quedan guardadas y se puede reintentar.
  const envio = useAccion(async (lote: RegistroManual[]) => {
    for (const registro of lote) await registrarAsistenciaManual(registro);
  });

  const participantes = participantesActivos(contexto.datos);
  const registros = new Map<string, Asistencia>(
    asistenciasDeJornada(contexto.datos, jornadaId).map((r) => [r.participante_id, r]),
  );

  // En manual se parte de "presente" y se marcan las excepciones; en QR, sin marca = sin registro.
  const estadoInicial: EstadoAsistencia | null = jornada?.modalidad_asistencia === 'manual' ? 'presente' : null;

  const estadoDe = (usuarioId: string): EstadoAsistencia | null =>
    borradores[usuarioId]?.estado ?? registros.get(usuarioId)?.estado ?? estadoInicial;
  const motivoDe = (usuarioId: string): string =>
    borradores[usuarioId]?.motivo ?? registros.get(usuarioId)?.motivo_ausencia ?? '';

  const seleccionarEstado = (usuarioId: string, estado: EstadoAsistencia) => {
    setError('');
    const actual = estadoDe(usuarioId);
    // En QR se puede desmarcar para dejar a alguien sin registro.
    const siguiente = estadoInicial === null && actual === estado ? null : estado;
    setBorradores((previo) => ({
      ...previo,
      [usuarioId]: { estado: siguiente, motivo: siguiente === 'justificada' ? motivoDe(usuarioId) : '' },
    }));
  };

  const cambiarMotivo = (usuarioId: string, motivo: string) => {
    setError('');
    setBorradores((previo) => ({ ...previo, [usuarioId]: { estado: 'justificada', motivo } }));
  };

  /**
   * Envia solo lo que cambio: reenviar un registro igual borraria sus horas.
   * Quien queda sin marca no se envia (el registro no se elimina).
   */
  const registrar = (jornadaActual: string, usuarios: string[]) => {
    const lote = usuarios.flatMap((participanteId): RegistroManual[] => {
      const estado = estadoDe(participanteId);
      const previo = registros.get(participanteId);
      const motivo = motivoDe(participanteId);
      if (!estado || (previo?.estado === estado && (previo.motivo_ausencia ?? '') === motivo)) return [];
      return [{ jornadaId: jornadaActual, participanteId, estado, motivoAusencia: motivo || undefined }];
    });
    return envio.mutateAsync(lote);
  };

  const guardar = async () => {
    if (!jornada || envio.isPending) return;
    setError('');
    // Las marcas ya estan en pantalla: se confirma al instante y se revierte si falla.
    setGuardado(true);
    hapticaExito();
    try {
      await registrar(jornada.id, participantes.map((p) => p.usuario_id));
      setBorradores({});
    } catch (err) {
      setGuardado(false);
      avisarError(mensajeDeError(err, 'No pudimos guardar la asistencia. Revisa la lista e intenta de nuevo.'));
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos guardar la asistencia. Intenta de nuevo.'));
    }
  };

  /** Guarda lo marcado (para no perderlo) y abre la ficha de la persona. */
  const abrirFicha = async (usuarioId: string) => {
    if (!jornada || envio.isPending) return;
    setError('');
    const pendientes = Object.keys(borradores);
    try {
      if (pendientes.length > 0 || !registros.has(usuarioId)) {
        await registrar(jornada.id, [...new Set([...pendientes, usuarioId])]);
        setBorradores({});
      }
      router.push(rutas.fichaParticipante(ids, usuarioId));
    } catch (err) {
      setError(mensajeDeError(err, 'Completa los motivos pendientes antes de abrir la ficha.'));
    }
  };

  const aprobables = registrosAprobables(contexto.datos, jornada, contexto.sesion?.id).length;
  const aprobacion = useAccion((jornadaActual: string) => aprobarAsistencias(jornadaActual));

  const aprobarRegistros = async () => {
    if (!jornada || aprobacion.isPending) return;
    setError('');
    setAviso('');
    try {
      const { aprobados, omitidos } = await aprobacion.mutateAsync(jornada.id);
      hapticaExito();
      setAviso(
        omitidos > 0
          ? `Registros aprobados: ${aprobados}. Sin aprobar: ${omitidos} (horas incompletas o propios).`
          : `Registros aprobados: ${aprobados}.`,
      );
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos aprobar los registros. Intenta de nuevo.'));
    }
  };

  const conteo = { presentes: 0, ausentes: 0, justificadas: 0, sinRegistro: 0 };
  for (const p of participantes) {
    const estado = estadoDe(p.usuario_id);
    if (estado === 'presente') conteo.presentes += 1;
    else if (estado === 'ausente') conteo.ausentes += 1;
    else if (estado === 'justificada') conteo.justificadas += 1;
    else conteo.sinRegistro += 1;
  }

  return {
    ...contexto,
    volver,
    participantes,
    registros,
    estadoDe,
    motivoDe,
    seleccionarEstado,
    cambiarMotivo,
    guardar,
    enviando: envio.isPending,
    guardado,
    abrirFicha,
    aprobables,
    aprobando: aprobacion.isPending,
    aprobarRegistros,
    conteo,
    hayCambios: Object.keys(borradores).length > 0,
    error,
    aviso,
  };
}
