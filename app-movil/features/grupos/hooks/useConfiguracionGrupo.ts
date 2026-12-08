import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';

import { integrantesActivos } from '@/features/grupos/modelo';
import { conAjustes } from '@/features/grupos/optimismo';
import { useAccion } from '@/hooks/useAccion';
import { useContextoGrupo } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { hapticaAdvertencia, hapticaError } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import { salirDelGrupo } from '@/lib/servicios/integrantes';
import { actualizarConfiguracionGrupo, type ConfiguracionGrupo } from '@/lib/servicios/grupos';

/**
 * Configuracion (05): cada ajuste se guarda al instante y aplica solo a
 * jornadas nuevas (HU04 CA03). Tambien gestiona "Salir del grupo".
 */
export function useConfiguracionGrupo() {
  const router = useRouter();
  const contexto = useContextoGrupo();
  const { grupo, grupoId, sesion } = contexto;
  const volver = useVolver(rutas.grupo(grupoId));

  const [fallo, setFallo] = useState<{ mensaje: string; cambio: Partial<ConfiguracionGrupo> } | null>(null);
  const cliente = useQueryClient();
  const ajuste = useAccion(
    (cambio: Partial<ConfiguracionGrupo>) => actualizarConfiguracionGrupo(grupoId, cambio),
    { optimista: { grupoId, aplicar: conAjustes } },
  );
  const [saliendo, setSaliendo] = useState(false);
  const [sucesorId, setSucesorId] = useState<string | null>(null);
  const [confirmarSalida, setConfirmarSalida] = useState(false);

  const otros = integrantesActivos(contexto.datos).filter((i) => i.usuario_id !== sesion?.id);

  const valores: ConfiguracionGrupo | null = grupo
    ? {
        modalidad_asistencia: grupo.modalidad_asistencia,
        control_horas: grupo.control_horas,
        gps_habilitado: grupo.gps_habilitado,
        radio_metros: grupo.radio_metros,
        modo_fotos: grupo.modo_fotos,
        requiere_validacion: grupo.requiere_validacion,
        notificaciones_habilitadas: grupo.notificaciones_habilitadas,
      }
    : null;

  /** Cada ajuste se guarda al tocarlo; si falla, se ofrece reintentar ese mismo cambio. */
  const aplicar = async (cambio: Partial<ConfiguracionGrupo>) => {
    if (!valores) return;
    try {
      await ajuste.mutateAsync(cambio);
      setFallo(null);
    } catch (err) {
      hapticaError();
      setFallo({ cambio, mensaje: mensajeDeError(err, 'No pudimos guardar el cambio. Intenta de nuevo.') });
    }
  };

  const cambiar = <K extends keyof ConfiguracionGrupo>(campo: K, valor: ConfiguracionGrupo[K]) => {
    void aplicar({
      [campo]: valor,
      // La comprobacion de cercania solo existe con QR (HU04 CA02).
      ...(campo === 'modalidad_asistencia' && valor === 'manual' ? { gps_habilitado: false } : null),
    });
  };

  const hayOtroResponsable = otros.some((i) => i.rol === 'responsable');
  const sucesor = otros.find((i) => i.id === sucesorId);

  const salir = async () => {
    if (saliendo) return;
    setSaliendo(true);
    try {
      await salirDelGrupo(grupoId, sucesor?.usuario_id);
      hapticaAdvertencia();
      setConfirmarSalida(false);
      router.dismissTo(rutas.misGrupos);
      // Despues de salir: refrescar antes dejaria esta pantalla sin grupo.
      void cliente.invalidateQueries();
    } catch (err) {
      hapticaError();
      setConfirmarSalida(false);
      setFallo({ cambio: {}, mensaje: mensajeDeError(err, 'No pudimos sacarte del grupo. Intenta de nuevo.') });
    } finally {
      setSaliendo(false);
    }
  };

  return {
    ...contexto,
    volver,
    valores,
    cambiar,
    saliendo,
    fallo,
    reintentar: () => fallo && aplicar(fallo.cambio),
    otros,
    hayOtroResponsable,
    sucesorId,
    setSucesorId,
    sucesor,
    puedeSalir: otros.length > 0 && (hayOtroResponsable || Boolean(sucesor)),
    confirmarSalida,
    pedirSalida: () => setConfirmarSalida(true),
    cancelarSalida: () => setConfirmarSalida(false),
    salir,
  };
}
