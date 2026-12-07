import { useRouter } from 'expo-router';
import { useState } from 'react';

import { asistenciasDeJornada, faltaFoto, participantesActivos, registrosAprobables } from '@/features/grupos/modelo';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada, useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { avisarError } from '@/lib/avisos';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import {
  aprobarAsistencias,
  eliminarRegistroAsistencia,
  registrarAsistenciaManual,
  type RegistroManual,
} from '@/lib/servicios/asistencias';
import type { Asistencia, EstadoAsistencia } from '@/types/dominio';

interface Borrador {
  estado: EstadoAsistencia | null;
  motivo: string;
}

/** Lo que hay que mandar al servidor: guardar un registro o quitarlo. */
type Cambio = RegistroManual | { jornadaId: string; participanteId: string; estado: null };

function enviarCambio(cambio: Cambio): Promise<unknown> {
  return cambio.estado === null
    ? eliminarRegistroAsistencia(cambio.jornadaId, cambio.participanteId)
    : registrarAsistenciaManual(cambio);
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
  const solicitudId = useParametro('solicitudId');
  // Persona que pidio la revision: si viene, la lista arranca filtrada a ella.
  const participanteEnRevision = useParametro('participanteId');
  const ids = { grupoId, jornadaId };
  const volver = useVolver(rutas.jornada(ids));

  const [borradores, setBorradores] = useState<Record<string, Borrador>>({});
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [guardado, setGuardado] = useState(false);
  const [verTodos, setVerTodos] = useState(false);
  // En serie: si una falla, las anteriores quedan guardadas y se puede reintentar.
  const envio = useAccion(async (lote: Cambio[]) => {
    for (const cambio of lote) await enviarCambio(cambio);
  });

  const participantes = participantesActivos(contexto.datos);
  // Al corregir una revision solo se ve (y se guarda) a esa persona: evita
  // confundirla con el resto y marcar como presente a quien no se toco.
  const filtrarPorRevision = Boolean(participanteEnRevision) && !verTodos;
  const visibles = filtrarPorRevision
    ? participantes.filter((p) => p.usuario_id === participanteEnRevision)
    : participantes;
  const registros = new Map<string, Asistencia>(
    asistenciasDeJornada(contexto.datos, jornadaId).map((r) => [r.participante_id, r]),
  );

  // En manual se parte de "presente" y se marcan las excepciones; en QR, sin marca = sin registro.
  const estadoInicial: EstadoAsistencia | null = jornada?.modalidad_asistencia === 'manual' ? 'presente' : null;

  // Un borrador sin estado significa "quitar la marca": no se vuelve a mostrar lo guardado.
  const estadoDe = (usuarioId: string): EstadoAsistencia | null =>
    borradores[usuarioId]
      ? borradores[usuarioId].estado
      : (registros.get(usuarioId)?.estado ?? estadoInicial);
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
   * Quitar la marca de alguien ya registrado elimina su registro.
   */
  const registrar = (jornadaActual: string, usuarios: string[]) => {
    const lote = usuarios.flatMap((participanteId): Cambio[] => {
      const estado = estadoDe(participanteId);
      const previo = registros.get(participanteId);
      const motivo = motivoDe(participanteId);
      if (!estado) return previo ? [{ jornadaId: jornadaActual, participanteId, estado: null }] : [];
      if (previo?.estado === estado && (previo.motivo_ausencia ?? '') === motivo) return [];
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
      await registrar(jornada.id, visibles.map((p) => p.usuario_id));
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
          ? `Registros aprobados: ${aprobados}. Sin aprobar: ${omitidos} (horas incompletas, sin foto obligatoria o propios).`
          : `Registros aprobados: ${aprobados}.`,
      );
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos aprobar los registros. Intenta de nuevo.'));
    }
  };

  const conteo = { presentes: 0, ausentes: 0, justificadas: 0, sinRegistro: 0 };
  for (const p of visibles) {
    const estado = estadoDe(p.usuario_id);
    if (estado === 'presente') conteo.presentes += 1;
    else if (estado === 'ausente') conteo.ausentes += 1;
    else if (estado === 'justificada') conteo.justificadas += 1;
    else conteo.sinRegistro += 1;
  }

  return {
    ...contexto,
    solicitudId,
    volver,
    /** Filas a mostrar: todas, o solo la persona en revision. */
    visibles,
    /** Nombre de la persona en revision mientras la lista esta filtrada. */
    nombreEnRevision: filtrarPorRevision ? visibles[0]?.usuario.nombre : undefined,
    puedeVerTodos: filtrarPorRevision,
    verTodos: () => setVerTodos(true),
    registros,
    estadoDe,
    motivoDe,
    faltaFotoDe: (usuarioId: string) => faltaFoto(contexto.datos, jornada, registros.get(usuarioId)),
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
