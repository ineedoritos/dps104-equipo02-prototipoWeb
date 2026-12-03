import { useState } from 'react';

import { integrantesActivos } from '@/features/grupos/modelo';
import { conRol, sinIntegrante } from '@/features/grupos/optimismo';
import { useAccion } from '@/hooks/useAccion';
import { useContextoGrupo, useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { hapticaAdvertencia, hapticaExito } from '@/lib/haptica';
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
  const cambioRol = useAccion(
    (e: { usuarioId: string; rol: RolGrupo }) => cambiarRolIntegrante(grupoId, e.usuarioId, e.rol),
    {
      optimista: { grupoId, aplicar: (d, e) => conRol(d, e.usuarioId, e.rol) },
      avisarFallo: 'No pudimos cambiar el rol. Intenta de nuevo.',
    },
  );
  const retiro = useAccion((usuarioId: string) => retirarIntegrante(grupoId, usuarioId), {
    optimista: { grupoId, aplicar: sinIntegrante },
    avisarFallo: 'No pudimos retirar al integrante. Intenta de nuevo.',
  });

  const [rol, setRol] = useState<RolGrupo | null>(null);
  const [confirmarRetiro, setConfirmarRetiro] = useState(false);
  const rolElegido = rol ?? integrante?.rol ?? 'participante';

  // Se vuelve a la lista al instante; si el servidor rechaza, se restaura y se avisa.
  const guardarRol = () => {
    if (!integrante) return;
    if (rolElegido !== integrante.rol) {
      cambioRol.mutate({ usuarioId: integrante.usuario_id, rol: rolElegido });
      hapticaExito();
    }
    volver();
  };

  const retirar = () => {
    if (!integrante) return;
    retiro.mutate(integrante.usuario_id);
    hapticaAdvertencia();
    setConfirmarRetiro(false);
    volver();
  };

  return {
    ...contexto,
    integrante,
    rolElegido,
    cambioPendiente: Boolean(integrante && rolElegido !== integrante.rol),
    setRol,
    guardarRol,
    confirmarRetiro,
    pedirRetiro: () => setConfirmarRetiro(true),
    cancelarRetiro: () => setConfirmarRetiro(false),
    retirar,
    volver,
  };
}
