import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useAccion } from '@/hooks/useAccion';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { nuevoId } from '@/lib/id';
import { rutas } from '@/lib/rutas';
import { crearGrupo } from '@/lib/servicios/grupos';

/** Crear grupo (03): quien lo crea queda como responsable (HU02 CA01). */
export function useCrearGrupo() {
  const router = useRouter();
  const [nombre, setNombre] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [errorNombre, setErrorNombre] = useState('');
  const [errorGeneral, setErrorGeneral] = useState('');
  const accion = useAccion(crearGrupo);
  const [id] = useState(nuevoId);

  const crear = async () => {
    if (accion.isPending) return;
    setErrorGeneral('');
    if (!nombre.trim()) {
      hapticaError();
      setErrorNombre('Escribe el nombre del grupo.');
      return;
    }
    try {
      const nuevo = await accion.mutateAsync({ id, nombre, descripcion });
      hapticaExito();
      // replace: volver desde el grupo nuevo lleva a Mis grupos, no al formulario.
      router.replace(rutas.grupo(nuevo.id));
    } catch (error) {
      hapticaError();
      setErrorGeneral(mensajeDeError(error, 'No pudimos crear el grupo. Intenta de nuevo.'));
    }
  };

  return {
    nombre,
    descripcion,
    errorNombre,
    errorGeneral,
    enviando: accion.isPending,
    cambiarNombre: (valor: string) => {
      setNombre(valor);
      setErrorNombre('');
    },
    cambiarDescripcion: setDescripcion,
    crear,
  };
}
