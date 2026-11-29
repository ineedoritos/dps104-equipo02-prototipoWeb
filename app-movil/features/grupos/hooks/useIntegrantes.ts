import { useState } from 'react';

import { useContextoGrupo } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { mensajeDeError, REGEX_CORREO } from '@/lib/errores';
import { agregarIntegrantePorCorreo, obtenerIntegrantesActivos } from '@/lib/gruposStore';

/** Integrantes (06): lista del grupo y alta por correo de una cuenta existente (HU03 CA01). */
export function useIntegrantes() {
  const contexto = useContextoGrupo();
  const { grupoId, sesion } = contexto;
  const [correo, setCorreo] = useState('');
  const [errorCorreo, setErrorCorreo] = useState('');
  const [agregado, setAgregado] = useState('');
  const [enviando, setEnviando] = useState(false);

  const integrantes = useDatosStore(() => (grupoId ? obtenerIntegrantesActivos(grupoId) : []));
  // La sesion va primero: asi la persona se ubica en la lista.
  const ordenados = [...integrantes].sort((a, b) =>
    a.usuario_id === sesion?.id ? -1 : b.usuario_id === sesion?.id ? 1 : 0,
  );

  const agregar = () => {
    setAgregado('');
    const limpio = correo.trim();
    if (!REGEX_CORREO.test(limpio)) {
      setErrorCorreo('Escribe un correo válido, por ejemplo nombre@correo.com.');
      return;
    }
    setEnviando(true);
    try {
      const nuevo = agregarIntegrantePorCorreo(grupoId, limpio, 'participante');
      setCorreo('');
      setAgregado(`${nuevo.usuario.nombre} se agregó como participante.`);
    } catch (error) {
      setErrorCorreo(mensajeDeError(error, 'No pudimos agregar a la persona. Intenta de nuevo.'));
    } finally {
      setEnviando(false);
    }
  };

  return {
    ...contexto,
    integrantes: ordenados,
    correo,
    errorCorreo,
    agregado,
    enviando,
    cambiarCorreo: (valor: string) => {
      setCorreo(valor);
      setErrorCorreo('');
    },
    agregar,
  };
}
