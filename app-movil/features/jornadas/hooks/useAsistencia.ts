import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import {
  obtenerAsistenciasDeJornada,
  obtenerParticipantesActivos,
} from '@/lib/gruposStore';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { sincronizarGrupo } from '@/lib/puenteMock';
import { rutas } from '@/lib/rutas';
import { registrarAsistenciaManual } from '@/lib/servicios/asistencias';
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
  const [enviando, setEnviando] = useState(false);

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

  /**
   * Envia solo lo que cambio: reenviar un registro igual borraria sus horas.
   * Quien queda sin marca no se envia (el registro no se elimina).
   */
  const registrar = async (jornadaActual: string, usuarios: string[]) => {
    try {
      for (const participanteId of usuarios) {
        const estado = estadoDe(participanteId);
        const previo = registros.get(participanteId);
        const motivo = motivoDe(participanteId);
        if (!estado || (previo?.estado === estado && (previo.motivo_ausencia ?? '') === motivo)) continue;
        await registrarAsistenciaManual({
          jornadaId: jornadaActual,
          participanteId,
          estado,
          motivoAusencia: motivo || undefined,
        });
      }
    } finally {
      await sincronizarGrupo(grupoId).catch(() => undefined);
    }
  };

  const guardar = async () => {
    if (!jornada || enviando) return;
    setError('');
    setEnviando(true);
    try {
      await registrar(jornada.id, participantes.map((p) => p.usuario_id));
      setBorradores({});
      setGuardado(true);
      hapticaExito();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos guardar la asistencia. Intenta de nuevo.'));
    } finally {
      setEnviando(false);
    }
  };

  /** Guarda lo marcado (para no perderlo) y abre la ficha de la persona. */
  const abrirFicha = async (usuarioId: string) => {
    if (!jornada || enviando) return;
    setError('');
    const pendientes = Object.keys(borradores);
    setEnviando(true);
    try {
      if (pendientes.length > 0 || !registros.has(usuarioId)) {
        await registrar(jornada.id, [...new Set([...pendientes, usuarioId])]);
        setBorradores({});
      }
      router.push(rutas.fichaParticipante(ids, usuarioId));
    } catch (err) {
      setError(mensajeDeError(err, 'Completa los motivos pendientes antes de abrir la ficha.'));
    } finally {
      setEnviando(false);
    }
  };

  // La aprobacion (HU12) aun no tiene servidor: no se ofrece para no simular que se guarda.
  const aprobables = 0;
  const aprobarRegistros = () => setAviso('La aprobación de registros aún no está disponible.');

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
