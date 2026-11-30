import type { ImageSourcePropType } from 'react-native';

import fotosJson from '@/data/fotosJornada.json';
import usuariosJson from '@/data/usuarios.json';
import { aISOConOffset } from '@/lib/fecha';
import {
  derivarEstadoJornada,
  obtenerJornadaPorId,
  obtenerMiRolEnGrupo,
  obtenerSesionActual,
} from '@/lib/gruposStore';
import {
  ErrorDominio,
  type FotoJornada,
  type OrigenFoto,
  type UsuarioCuenta,
} from '@/types/dominio';

let fotos: FotoJornada[] = (fotosJson as FotoJornada[]).map((f) => ({ ...f }));
const usuarios = usuariosJson as UsuarioCuenta[];

const IMAGENES_EVIDENCIA: Record<string, ImageSourcePropType> = {
  'evidencias/foto-1.jpg': require('@/assets/images/evidencias/foto-1.jpg') as ImageSourcePropType,
  'evidencias/foto-2.jpg': require('@/assets/images/evidencias/foto-2.jpg') as ImageSourcePropType,
  'evidencias/foto-3.jpg': require('@/assets/images/evidencias/foto-3.jpg') as ImageSourcePropType,
  'evidencias/foto-4.jpg': require('@/assets/images/evidencias/foto-4.jpg') as ImageSourcePropType,
};

type Listener = () => void;
const listeners = new Set<Listener>();

function notificar(): void {
  listeners.forEach((listener) => listener());
}

export function suscribirFotos(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function resolverImagenEvidencia(rutaStorage: string): ImageSourcePropType {
  const muestra = IMAGENES_EVIDENCIA[rutaStorage];
  if (muestra) {
    return muestra;
  }
  if (/^(file:|content:|ph:|data:|blob:|https?:|\/)/i.test(rutaStorage)) {
    return { uri: rutaStorage };
  }
  return IMAGENES_EVIDENCIA['evidencias/foto-1.jpg'];
}

export function etiquetaOrigenFoto(origen: OrigenFoto): string {
  return origen === 'camara' ? 'Tomada con cámara' : 'Elegida de galería';
}

export function obtenerNombreAutorFoto(autorId: string): string {
  return usuarios.find((u) => u.id === autorId)?.nombre ?? 'Integrante';
}

export function obtenerFotosDeJornada(jornadaId: string): FotoJornada[] {
  return fotos
    .filter((f) => f.jornada_id === jornadaId && f.retirada_en === null)
    .sort((a, b) => b.creado_en.localeCompare(a.creado_en));
}

export function agregarFoto(
  jornadaId: string,
  rutaStorage: string,
  origen: OrigenFoto = 'camara',
): FotoJornada {
  const sesion = obtenerSesionActual();
  if (!sesion) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'Debes iniciar sesión para agregar fotos.');
  }

  const jornada = obtenerJornadaPorId(jornadaId);
  if (!jornada || obtenerMiRolEnGrupo(jornada.grupo_id) !== 'participante') {
    throw new ErrorDominio(
      'ERR_NO_AUTORIZADO',
      'Solo los participantes activos del grupo pueden agregar fotos.',
    );
  }

  if (jornada.cancelada) {
    throw new ErrorDominio(
      'ERR_JORNADA_CANCELADA',
      'No puedes agregar fotos a una jornada cancelada.',
    );
  }

  const estadoJornada = derivarEstadoJornada(jornada);
  if (estadoJornada === 'programada') {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      'Podrás agregar fotos cuando la jornada haya iniciado.',
    );
  }
  if (estadoJornada === 'finalizada') {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      'Esta jornada ya finalizó y no admite nuevas fotografías.',
    );
  }

  if (jornada.modo_fotos === 'no_permitidas') {
    throw new ErrorDominio(
      'ERR_VALIDACION',
      'Esta jornada no admite fotografías de evidencia.',
    );
  }

  const rutaLimpia = rutaStorage.trim();
  if (!rutaLimpia) {
    throw new ErrorDominio('ERR_VALIDACION', 'No pudimos leer la fotografía seleccionada.');
  }

  const nueva: FotoJornada = {
    id: `fot-${Date.now()}-${fotos.length + 1}`,
    jornada_id: jornadaId,
    autor_id: sesion.id,
    ruta_storage: rutaLimpia,
    origen,
    retirada_en: null,
    retirada_por: null,
    creado_en: aISOConOffset(),
  };

  fotos = [nueva, ...fotos];
  notificar();
  return nueva;
}

function puedeRetirarFoto(foto: FotoJornada, usuarioId: string): boolean {
  const jornada = obtenerJornadaPorId(foto.jornada_id);
  if (!jornada) {
    return false;
  }
  const rol = obtenerMiRolEnGrupo(jornada.grupo_id);
  if (rol === 'responsable') {
    return true;
  }
  return rol === 'participante' && foto.autor_id === usuarioId && !jornada.cancelada;
}

export function retirarFotos(ids: string[]): void {
  const unicos = Array.from(new Set(ids));
  if (unicos.length === 0) {
    return;
  }

  const sesion = obtenerSesionActual();
  if (!sesion) {
    throw new ErrorDominio('ERR_NO_AUTORIZADO', 'Debes iniciar sesión para eliminar fotografías.');
  }

  const objetivos = new Set<string>();
  for (const id of unicos) {
    const foto = fotos.find((f) => f.id === id);
    if (!foto) {
      throw new ErrorDominio('ERR_VALIDACION', 'No se encontró la fotografía seleccionada.');
    }
    if (!puedeRetirarFoto(foto, sesion.id)) {
      throw new ErrorDominio(
        'ERR_NO_AUTORIZADO',
        'Solo un responsable activo o el autor en una jornada activa pueden eliminar fotografías.',
      );
    }
    if (foto.retirada_en === null) {
      objetivos.add(id);
    }
  }

  if (objetivos.size === 0) {
    return;
  }

  const ahora = aISOConOffset();
  fotos = fotos.map((f) =>
    objetivos.has(f.id) ? { ...f, retirada_en: ahora, retirada_por: sesion.id } : f,
  );
  notificar();
}

export function retirarFoto(id: string): void {
  retirarFotos([id]);
}

export function tengoFotoEnJornada(jornadaId: string): boolean {
  const sesion = obtenerSesionActual();
  if (!sesion) {
    return false;
  }

  return fotos.some(
    (f) => f.jornada_id === jornadaId && f.autor_id === sesion.id && f.retirada_en === null,
  );
}
