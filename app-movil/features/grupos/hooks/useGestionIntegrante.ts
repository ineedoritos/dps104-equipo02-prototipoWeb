import { useState } from 'react';

import { integrantesActivos } from '@/features/grupos/modelo';
import { useAccion } from '@/hooks/useAccion';
import { useContextoGrupo, useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { hapticaAdvertencia, hapticaError, hapticaExito } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import { cambiarRolIntegrante, retirarIntegrante } from '@/lib/servicios/integrantes';
import type { RolGrupo } from '@/types/dominio';

/**
 * Gestionar integrante (06a): cambio de rol y retiro (HU03 CA02 y CA03).
 * Guardar o retirar vuelve a la lista; cancelar no cambia nada.
 */
export function useGestionIntegrante() {
  const contexto = useContextoGrupo();
  const integranteId = useParametro('integranteId');
  const volver = useVolver(rutas.integrantes(contexto.grupoId));

  const { grupoId } = contexto;
  const integrante = integrantesActivos(contexto.datos).find((item) => item.id === integranteId);
  const cambioRol = useAccion((e: { usuarioId: string; rol: RolGrupo }) =>
    cambiarRolIntegrante(grupoId, e.usuarioId, e.rol),
  );
  const retiro = useAccion((usuarioId: string) => retirarIntegrante(grupoId, usuarioId));
  const enviando = cambioRol.isPending || retiro.isPending;

  const [rol, setRol] = useState<RolGrupo | null>(null);
  const [error, setError] = useState('');
  const [confirmarRetiro, setConfirmarRetiro] = useState(false);
  const rolElegido = rol ?? integrante?.rol ?? 'participante';

  const guardarRol = async () => {
    if (!integrante || enviando) return;
    setError('');
    try {
      if (rolElegido !== integrante.rol) {
        await cambioRol.mutateAsync({ usuarioId: integrante.usuario_id, rol: rolElegido });
        hapticaExito();
      }
      volver();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos cambiar el rol. Intenta de nuevo.'));
    }
  };

  const retirar = async () => {
    if (!integrante || enviando) return;
    setError('');
    try {
      await retiro.mutateAsync(integrante.usuario_id);
      hapticaAdvertencia();
      setConfirmarRetiro(false);
      volver();
    } catch (err) {
      hapticaError();
      setConfirmarRetiro(false);
      setError(mensajeDeError(err, 'No pudimos retirar al integrante. Intenta de nuevo.'));
    }
  };

  return {
    ...contexto,
    integrante,
    rolElegido,
    cambioPendiente: Boolean(integrante && rolElegido !== integrante.rol),
    setRol,
    enviando,
    error,
    guardarRol,
    confirmarRetiro,
    pedirRetiro: () => setConfirmarRetiro(true),
    cancelarRetiro: () => setConfirmarRetiro(false),
    retirar,
    volver,
  };
}
