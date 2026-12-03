import { useState } from 'react';

import { useContextoGrupo } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { mensajeDeError, REGEX_CORREO } from '@/lib/errores';
import { obtenerIntegrantesActivos } from '@/lib/gruposStore';
import { sincronizarGrupo } from '@/lib/puenteMock';
import { agregarIntegrante } from '@/lib/servicios/integrantes';

/** Integrantes (06): lista del grupo y alta por correo de una cuenta existente (HU03 CA01). */
export function useIntegrantes() {
  const contexto = useContextoGrupo();
  const { grupoId, sesion } = contexto;
  const [correo, setCorreo] = useState('');
  const [errorCorreo, setErrorCorreo] = useState('');
  const [agregado, setAgregado] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [busqueda, setBusqueda] = useState('');

  const integrantes = useDatosStore(() => (grupoId ? obtenerIntegrantesActivos(grupoId) : []));
  // La sesion va primero: asi la persona se ubica en la lista.
  const ordenados = [...integrantes].sort((a, b) =>
    a.usuario_id === sesion?.id ? -1 : b.usuario_id === sesion?.id ? 1 : 0,
  );

  // Busqueda por nombre o correo, sin distinguir mayusculas.
  const termino = busqueda.trim().toLowerCase();
  const filtrados = termino
    ? ordenados.filter(
        (i) =>
          i.usuario.nombre.toLowerCase().includes(termino) || i.usuario.correo.toLowerCase().includes(termino),
      )
    : ordenados;

  const agregar = async () => {
    if (enviando) return;
    setAgregado('');
    const limpio = correo.trim();
    if (!REGEX_CORREO.test(limpio)) {
      setErrorCorreo('Escribe un correo válido, por ejemplo nombre@correo.com.');
      return;
    }
    setEnviando(true);
    try {
      await agregarIntegrante(grupoId, limpio, 'participante');
      setCorreo('');
      setAgregado(`Se agregó ${limpio} como participante.`);
      await sincronizarGrupo(grupoId);
    } catch (error) {
      setErrorCorreo(mensajeDeError(error, 'No pudimos agregar a la persona. Intenta de nuevo.'));
    } finally {
      setEnviando(false);
    }
  };

  return {
    ...contexto,
    integrantes: filtrados,
    total: ordenados.length,
    busqueda,
    cambiarBusqueda: setBusqueda,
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
