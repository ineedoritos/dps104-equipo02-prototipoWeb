import { useState } from 'react';

import { useContextoGrupo, useParametro } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { obtenerIntegrantesActivos } from '@/lib/gruposStore';
import { hapticaAdvertencia, hapticaError, hapticaExito } from '@/lib/haptica';
import { sincronizarGrupo } from '@/lib/puenteMock';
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

  const integrante = useDatosStore(() =>
    contexto.grupoId
      ? obtenerIntegrantesActivos(contexto.grupoId).find((item) => item.id === integranteId)
      : undefined,
  );

  const [rol, setRol] = useState<RolGrupo | null>(null);
  const [error, setError] = useState('');
  const [confirmarRetiro, setConfirmarRetiro] = useState(false);
  const rolElegido = rol ?? integrante?.rol ?? 'participante';

  const guardarRol = async () => {
    if (!integrante) return;
    setError('');
    try {
      if (rolElegido !== integrante.rol) {
        await cambiarRolIntegrante(contexto.grupoId, integrante.usuario_id, rolElegido);
        await sincronizarGrupo(contexto.grupoId);
        hapticaExito();
      }
      volver();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos cambiar el rol. Intenta de nuevo.'));
    }
  };

  const retirar = async () => {
    if (!integrante) return;
    setError('');
    try {
      await retirarIntegrante(contexto.grupoId, integrante.usuario_id);
      await sincronizarGrupo(contexto.grupoId);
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
    error,
    guardarRol,
    confirmarRetiro,
    pedirRetiro: () => setConfirmarRetiro(true),
    cancelarRetiro: () => setConfirmarRetiro(false),
    retirar,
    volver,
  };
}
