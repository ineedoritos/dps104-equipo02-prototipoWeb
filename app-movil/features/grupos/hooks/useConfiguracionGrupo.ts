import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useContextoGrupo } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import {
  actualizarConfiguracionGrupo,
  obtenerIntegrantesActivos,
  salirDelGrupo,
} from '@/lib/gruposStore';
import { hapticaAdvertencia, hapticaError } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import type { Grupo } from '@/types/dominio';

type CamposConfiguracion = Pick<
  Grupo,
  | 'modalidad_asistencia'
  | 'control_horas'
  | 'gps_habilitado'
  | 'modo_fotos'
  | 'requiere_validacion'
  | 'notificaciones_habilitadas'
>;

/**
 * Configuracion (05): cada ajuste se guarda al instante y aplica solo a
 * jornadas nuevas (HU04 CA03). Tambien gestiona "Salir del grupo".
 */
export function useConfiguracionGrupo() {
  const router = useRouter();
  const contexto = useContextoGrupo();
  const { grupo, grupoId, sesion } = contexto;
  const volver = useVolver(rutas.grupo(grupoId));

  const [fallo, setFallo] = useState<{ mensaje: string; cambio: Partial<CamposConfiguracion> } | null>(null);
  const [sucesorId, setSucesorId] = useState<string | null>(null);
  const [confirmarSalida, setConfirmarSalida] = useState(false);

  const otros = useDatosStore(() =>
    grupoId ? obtenerIntegrantesActivos(grupoId).filter((i) => i.usuario_id !== sesion?.id) : [],
  );

  const valores: CamposConfiguracion | null = grupo
    ? {
        modalidad_asistencia: grupo.modalidad_asistencia,
        control_horas: grupo.control_horas,
        gps_habilitado: grupo.gps_habilitado,
        modo_fotos: grupo.modo_fotos,
        requiere_validacion: grupo.requiere_validacion,
        notificaciones_habilitadas: grupo.notificaciones_habilitadas,
      }
    : null;

  /** Cada ajuste se guarda al tocarlo; si falla, se ofrece reintentar ese mismo cambio. */
  const aplicar = (cambio: Partial<CamposConfiguracion>) => {
    if (!valores) return;
    try {
      actualizarConfiguracionGrupo(grupoId, { ...valores, ...cambio });
      setFallo(null);
    } catch (err) {
      hapticaError();
      setFallo({ cambio, mensaje: mensajeDeError(err, 'No pudimos guardar el cambio. Intenta de nuevo.') });
    }
  };

  const cambiar = <K extends keyof CamposConfiguracion>(campo: K, valor: CamposConfiguracion[K]) => {
    aplicar({
      [campo]: valor,
      // La comprobacion de cercania solo existe con QR (HU04 CA02).
      ...(campo === 'modalidad_asistencia' && valor === 'manual' ? { gps_habilitado: false } : null),
    });
  };

  const hayOtroResponsable = otros.some((i) => i.rol === 'responsable');
  const sucesor = otros.find((i) => i.id === sucesorId);

  const salir = () => {
    try {
      salirDelGrupo(grupoId, sucesor?.id);
      hapticaAdvertencia();
      setConfirmarSalida(false);
      router.dismissTo(rutas.misGrupos);
    } catch (err) {
      hapticaError();
      setConfirmarSalida(false);
      setFallo({ cambio: {}, mensaje: mensajeDeError(err, 'No pudimos sacarte del grupo. Intenta de nuevo.') });
    }
  };

  return {
    ...contexto,
    volver,
    valores,
    cambiar,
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
