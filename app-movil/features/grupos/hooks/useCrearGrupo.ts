import { useRouter } from 'expo-router';
import { useState } from 'react';

import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import { crearGrupo } from '@/lib/servicios/grupos';

/** Crear grupo (03): quien lo crea queda como responsable (HU02 CA01). */
export function useCrearGrupo() {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [errorNombre, setErrorNombre] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const crear = async () => {
    if (enviando) return;
    setErrorGeneral('');
    if (!nombre.trim()) {
      hapticaError();
      setErrorNombre('Escribe el nombre del grupo.');
      return;
    }
    setEnviando(true);
    try {
      const nuevo = await crearGrupo({ nombre, descripcion });
      hapticaExito();
      // replace: volver desde el grupo nuevo lleva a Mis grupos, no al formulario.
      router.replace(rutas.grupo(nuevo.id));
    } catch (error) {
      hapticaError();
      setErrorGeneral(mensajeDeError(error, 'No pudimos crear el grupo. Intenta de nuevo.'));
    } finally {
      setEnviando(false);
    }
  };

  return {
    nombre,
    descripcion,
    errorNombre,
    errorGeneral,
    enviando,
    cambiarNombre: (valor: string) => {
      setNombre(valor);
      setErrorNombre('');
    },
    cambiarDescripcion: setDescripcion,
    crear,
  };
}
