import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { useEffect, useRef, useState } from 'react';
import { Platform } from 'react-native';

import { usePermisoCamara } from '@/features/jornadas/hooks/usePermisoCamara';
import { useFotosQuery } from '@/features/jornadas/consultas';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { avisarError } from '@/lib/avisos';
import { claves } from '@/lib/claves';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { nuevoId } from '@/lib/id';
import { rutas } from '@/lib/rutas';
import { retirarFotos, subirFoto, type FotoNueva } from '@/lib/servicios/fotos';
import type { FotoEvidencia, OrigenFoto } from '@/types/dominio';

/** galeria (21) -> confirmar (21a) -> guardada (21b). `permiso` explica la camara antes de usarla. */
export type FaseEvidencia = 'galeria' | 'permiso' | 'confirmar' | 'guardada';

export interface VistaPreviaFoto {
  /** Se elige al capturar: reintentar la subida no duplica la foto. */
  id: string;
  uri: string;
  mimeType: string;
  origen: OrigenFoto;
}

export interface FotoGuardada extends VistaPreviaFoto {
  creadoEn: string;
}

function vistaPreviaDe(asset: ImagePicker.ImagePickerAsset, origen: OrigenFoto): VistaPreviaFoto {
  return { id: nuevoId(), uri: asset.uri, mimeType: asset.mimeType ?? 'image/jpeg', origen };
}

export interface ErrorEvidencia {
  texto: string;
  requiereAjustes: boolean;
  tipo: 'info' | 'error';
  origen: OrigenFoto;
}

const OPCIONES_CAMARA: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: false,
  quality: 0.7,
};

const OPCIONES_GALERIA: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  allowsEditing: false,
  allowsMultipleSelection: false,
  quality: 0.7,
};

function construirErrorCaptura(
  origen: OrigenFoto,
  esPermiso: boolean,
  esObligatoria: boolean,
): ErrorEvidencia {
  if (esPermiso) {
    if (origen === 'camara') {
      return {
        texto: esObligatoria
          ? 'Necesitamos permiso de cámara para tomar la fotografía obligatoria. Actívalo en Ajustes, vuelve a intentar o elige una foto de tu galería.'
          : 'No se tomó la fotografía. Tu asistencia no cambia; puedes continuar sin foto, activar el permiso en Ajustes o elegir una de tu galería.',
        requiereAjustes: true,
        tipo: esObligatoria ? 'error' : 'info',
        origen,
      };
    }

    return {
      texto: esObligatoria
        ? 'Necesitamos permiso para acceder a tus fotografías. Actívalo en Ajustes, vuelve a intentar o usa la cámara.'
        : 'No pudimos acceder a tu galería. Tu asistencia no cambia; puedes activar el permiso en Ajustes o volver a intentarlo.',
      requiereAjustes: true,
      tipo: esObligatoria ? 'error' : 'info',
      origen,
    };
  }

  return {
    texto:
      origen === 'camara'
        ? 'No pudimos abrir la cámara en este dispositivo. Verifica los permisos en Ajustes o intenta de nuevo.'
        : 'No pudimos abrir tu galería en este dispositivo. Verifica los permisos en Ajustes o intenta de nuevo.',
    requiereAjustes: esObligatoria,
    tipo: 'error',
    origen,
  };
}

/**
 * Evidencias de la jornada (HU10) con camara real y seleccion desde galeria.
 * Comparte el permiso de camara con el escaner QR (`usePermisoCamara`).
 */
export function useEvidencias() {
  const contexto = useContextoJornada();
  const { grupoId, jornadaId, jornada, estado, esResponsable, sesion, rol } = contexto;
  const volver = useVolver(rutas.jornada({ grupoId, jornadaId }));
  const permiso = usePermisoCamara();

  const [fase, setFase] = useState<FaseEvidencia>('galeria');
  const [vistaPrevia, setVistaPrevia] = useState<VistaPreviaFoto | null>(null);
  const [guardada, setGuardada] = useState<FotoGuardada | null>(null);
  const [error, setError] = useState<ErrorEvidencia | null>(null);
  const [ocupado, setOcupado] = useState<OrigenFoto | null>(null);
  const pendienteOrigenRef = useRef<OrigenFoto>('camara');

  const consulta = useFotosQuery(grupoId, jornadaId);
  const todas = consulta.data ?? [];
  // El participante ve sus fotos; el responsable, las de todo el grupo.
  const fotos = esResponsable ? todas : todas.filter((f) => f.autor_id === sesion?.id);

  const subida = useAccion((foto: FotoNueva) => subirFoto(foto));
  const cliente = useQueryClient();
  const claveFotos = claves.fotos(grupoId, jornadaId);
  // Optimista: la foto desaparece al confirmar y vuelve si el servidor la rechaza.
  const retiro = useMutation({
    mutationFn: retirarFotos,
    onMutate: async (ids: string[]) => {
      await cliente.cancelQueries({ queryKey: claveFotos });
      const previo = cliente.getQueryData<FotoEvidencia[]>(claveFotos);
      cliente.setQueryData<FotoEvidencia[]>(claveFotos, (lista) => lista?.filter((f) => !ids.includes(f.id)));
      return { previo };
    },
    onError: (err, _ids, contexto) => {
      cliente.setQueryData(claveFotos, contexto?.previo);
      avisarError(mensajeDeError(err, 'No pudimos retirar la fotografía.'));
    },
    // Todo el grupo: retirar una foto cambia a quien le falta la obligatoria.
    onSettled: () => cliente.invalidateQueries({ queryKey: claves.grupo(grupoId) }),
  });

  const motivoBloqueo = !jornada
    ? undefined
    : jornada.cancelada
      ? 'Las jornadas canceladas no admiten fotografías.'
      : estado === 'programada'
        ? 'Podrás agregar fotografías cuando la jornada inicie.'
        : estado === 'finalizada'
          ? 'Esta jornada ya finalizó y no admite nuevas fotografías.'
          : undefined;
  const puedeAgregar = Boolean(
    jornada && rol === 'participante' && jornada.modo_fotos !== 'no_permitidas' && !motivoBloqueo,
  );
  const puedeEliminar = Boolean(
    jornada && (esResponsable || (rol === 'participante' && !jornada.cancelada)),
  );
  const esObligatoria = jornada?.modo_fotos === 'obligatorias';

  // Recupera la imagen si Android destruyo la actividad mientras la camara o la galeria estaban abiertas.
  useEffect(() => {
    if (Platform.OS !== 'android') return;
    let activo = true;
    void ImagePicker.getPendingResultAsync()
      .then((pendiente) => {
        if (!activo || !pendiente) return;
        if ('canceled' in pendiente && !pendiente.canceled && pendiente.assets[0]?.uri) {
          setVistaPrevia(vistaPreviaDe(pendiente.assets[0], pendienteOrigenRef.current));
          setFase('confirmar');
        }
      })
      .catch(() => undefined);
    return () => {
      activo = false;
    };
  }, []);

  const seleccionarImagen = async (origen: OrigenFoto) => {
    if (ocupado) return;
    pendienteOrigenRef.current = origen;
    setError(null);
    setOcupado(origen);
    try {
      const resultado =
        origen === 'camara'
          ? await ImagePicker.launchCameraAsync(OPCIONES_CAMARA)
          : await ImagePicker.launchImageLibraryAsync(OPCIONES_GALERIA);
      if (resultado.canceled || !resultado.assets[0]?.uri) {
        return;
      }
      hapticaExito();
      setVistaPrevia(vistaPreviaDe(resultado.assets[0], origen));
      setFase('confirmar');
    } catch (err) {
      const detalle = err instanceof Error ? err.message : '';
      const esPermiso = /permis|denied|camera|photo|library/i.test(detalle);
      hapticaError();
      setFase('galeria');
      setError(construirErrorCaptura(origen, esPermiso, esObligatoria));
    } finally {
      setOcupado(null);
    }
  };

  const tomarFotografia = async () => {
    if (!puedeAgregar || ocupado) return;
    setError(null);
    if (permiso.estado === 'concedido') {
      await seleccionarImagen('camara');
      return;
    }
    if (permiso.estado === 'sin_solicitar') {
      setFase('permiso');
      return;
    }
    const concedido = await permiso.solicitar();
    if (concedido) {
      await seleccionarImagen('camara');
    } else {
      setError(construirErrorCaptura('camara', true, esObligatoria));
    }
  };

  const elegirDeGaleria = async () => {
    if (!puedeAgregar || ocupado) return;
    await seleccionarImagen('galeria');
  };

  const permitir = async () => {
    const concedido = await permiso.solicitar();
    if (concedido) {
      await seleccionarImagen('camara');
    } else {
      setFase('galeria');
      setError(construirErrorCaptura('camara', true, esObligatoria));
    }
  };

  const noPermitir = () => {
    permiso.denegar();
    setFase('galeria');
    setError(construirErrorCaptura('camara', true, esObligatoria));
  };

  const reintentarError = () => {
    if (!error) return;
    if (error.origen === 'camara') {
      void tomarFotografia();
    } else {
      void elegirDeGaleria();
    }
  };

  const guardar = async () => {
    if (!jornada || !vistaPrevia || subida.isPending) return;
    setError(null);
    try {
      await subida.mutateAsync({ ...vistaPrevia, grupoId, jornadaId: jornada.id });
      setGuardada({ ...vistaPrevia, creadoEn: new Date().toISOString() });
      setVistaPrevia(null);
      setFase('guardada');
      hapticaExito();
    } catch (err) {
      // La vista previa se conserva: se puede reintentar sin volver a tomarla.
      hapticaError();
      setError({
        texto: mensajeDeError(err, 'No pudimos subir la fotografía. Intenta de nuevo.'),
        requiereAjustes: false,
        tipo: 'error',
        origen: vistaPrevia.origen,
      });
    }
  };

  return {
    ...contexto,
    volver,
    permiso,
    consulta,
    fotos,
    fase,
    vistaPrevia,
    guardada,
    error,
    ocupado,
    puedeAgregar,
    puedeEliminar,
    esObligatoria,
    motivoBloqueo,
    tomarFotografia,
    elegirDeGaleria,
    permitir,
    noPermitir,
    reintentarError,
    guardar,
    guardando: subida.isPending,
    cancelarCaptura: () => {
      setVistaPrevia(null);
      setError(null);
      setFase('galeria');
    },
    verGaleria: () => {
      setError(null);
      setFase('galeria');
    },
    retirar: (fotoId: string) => retiro.mutate([fotoId]),
    retirarVarias: (fotoIds: string[]) => retiro.mutate(fotoIds),
    simularSinPermisoCamara: () => {
      permiso.denegar();
      setFase('galeria');
      setError(construirErrorCaptura('camara', true, esObligatoria));
    },
    simularPermisoBloqueado: () => {
      permiso.simularBloqueado();
      setFase('galeria');
      setError(construirErrorCaptura('camara', true, esObligatoria));
    },
    simularErrorCaptura: (origen: OrigenFoto = 'camara') => {
      setFase('galeria');
      setError(construirErrorCaptura(origen, false, esObligatoria));
    },
  };
}
