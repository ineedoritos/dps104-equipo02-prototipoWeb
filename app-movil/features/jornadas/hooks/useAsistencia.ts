import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import {
  aprobarCompletos,
  guardarAsistenciasManual,
  obtenerAsistenciasDeJornada,
  obtenerParticipantesActivos,
  tieneHorasIncompletas,
} from '@/lib/gruposStore';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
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
  const { grupoId, jornadaId, jornada, sesion } = contexto;
  const ids = { grupoId, jornadaId };
  const volver = useVolver(rutas.jornada(ids));

  const [borradores, setBorradores] = useState<Record<string, Borrador>>({});
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardado, setGuardado] = useState(false);

  const { participantes, registros } = useDatosStore(() => ({
    participantes: grupoId ? obtenerParticipantesActivos(grupoId) : [],
    registros: new Map<string, Asistencia>(
      (jornadaId ? obtenerAsistenciasDeJornada(jornadaId) : []).map((r) => [r.participante_id, r]),
    ),
  }));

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

  const cambiosDe = (usuarios: string[]) =>
    usuarios.map((participanteId) => ({
      participanteId,
      estado: estadoDe(participanteId),
      motivoAusencia: motivoDe(participanteId),
    }));

  const guardar = () => {
    if (!jornada) return;
    setError('');
    try {
      guardarAsistenciasManual(jornada.id, cambiosDe(participantes.map((p) => p.usuario_id)));
      setBorradores({});
      setGuardado(true);
      hapticaExito();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos guardar la asistencia. Intenta de nuevo.'));
    }
  };

  /** Guarda lo marcado (para no perderlo) y abre la ficha de la persona. */
  const abrirFicha = (usuarioId: string) => {
    if (!jornada) return;
    setError('');
    const pendientes = Object.keys(borradores);
    try {
      if (pendientes.length > 0 || !registros.has(usuarioId)) {
        guardarAsistenciasManual(jornada.id, cambiosDe([...new Set([...pendientes, usuarioId])]));
        setBorradores({});
      }
      router.push(rutas.fichaParticipante(ids, usuarioId));
    } catch (err) {
      setError(mensajeDeError(err, 'Completa los motivos pendientes antes de abrir la ficha.'));
    }
  };

  const aprobables = jornada?.requiere_validacion
    ? participantes.filter((p) => {
        const registro = registros.get(p.usuario_id);
        return (
          registro &&
          registro.estado_validacion === 'pendiente' &&
          p.usuario_id !== sesion?.id &&
          !tieneHorasIncompletas(jornada, registro)
        );
      }).length
    : 0;

  const aprobarRegistros = () => {
    if (!jornada) return;
    setError('');
    try {
      const { aprobados, omitidos } = aprobarCompletos(jornada.id);
      hapticaExito();
      setAviso(
        omitidos > 0
          ? `Se aprobaron ${aprobados}. Quedan ${omitidos} con horas incompletas o propios.`
          : `Se aprobaron ${aprobados} registros completos.`,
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
    guardado,
    abrirFicha,
    aprobables,
    aprobarRegistros,
    conteo,
    hayCambios: Object.keys(borradores).length > 0,
    error,
    aviso,
  };
}
