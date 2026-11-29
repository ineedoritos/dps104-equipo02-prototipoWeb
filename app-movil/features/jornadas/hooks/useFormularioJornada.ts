import { useRouter } from 'expo-router';
import { useState } from 'react';

import { useContextoGrupo, useParametro } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { aISOConOffset, fechaEnZona } from '@/lib/fecha';
import { horaCorta } from '@/lib/formato';
import {
  crearJornada,
  editarJornada,
  jornadaTieneRegistros,
  obtenerJornadaPorId,
} from '@/lib/gruposStore';
import { rutas } from '@/lib/rutas';
import { type CasoUbicacionSimulada, obtenerUbicacionActual } from '@/lib/ubicacionSimulada';

export type CampoJornada = 'titulo' | 'descripcion' | 'fecha' | 'horaFin' | 'ubicacion';

export interface UbicacionReferencia {
  latitud: number;
  longitud: number;
  capturadaEn: string;
  precision: number | null;
}

/**
 * Crear o editar jornada (07) y su ubicacion de referencia (07a). Si ya hay
 * registros, el horario queda fijo (HU05 CA03). Guardar reemplaza el
 * formulario por el detalle de la jornada.
 */
export function useFormularioJornada() {
  const router = useRouter();
  const contexto = useContextoGrupo();
  const { grupoId, grupo } = contexto;
  const jornadaId = useParametro('jornadaId');
  const volver = useVolver(rutas.grupo(grupoId));

  const existente = useDatosStore(() => (jornadaId ? obtenerJornadaPorId(jornadaId) : undefined));
  const esEdicion = Boolean(jornadaId && existente);
  const horarioFijo = Boolean(existente && jornadaTieneRegistros(existente.id));

  const [titulo, setTitulo] = useState(existente?.titulo ?? '');
  const [descripcion, setDescripcion] = useState(existente?.descripcion ?? '');
  const [fecha, setFecha] = useState(() => fechaEnZona(existente?.inicio_en ?? new Date()));
  const [horaInicio, setHoraInicio] = useState(existente ? horaCorta(existente.inicio_en) : '08:00');
  const [horaFin, setHoraFin] = useState(existente ? horaCorta(existente.fin_en) : '12:00');
  const [ubicacion, setUbicacion] = useState<UbicacionReferencia | null>(() =>
    existente?.ref_latitud != null && existente.ref_longitud != null && existente.ref_ubicacion_en
      ? {
          latitud: existente.ref_latitud,
          longitud: existente.ref_longitud,
          capturadaEn: existente.ref_ubicacion_en,
          precision: null,
        }
      : null,
  );
  const [capturando, setCapturando] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState('');
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);

  const usaUbicacion = Boolean(existente ? existente.gps_habilitado : grupo?.gps_habilitado);

  const errores: Partial<Record<CampoJornada, string>> = {};
  if (!titulo.trim()) errores.titulo = 'Escribe un título para la jornada.';
  if (!descripcion.trim()) errores.descripcion = 'Describe brevemente la actividad.';
  if (!fecha) errores.fecha = 'Elige la fecha de la jornada.';
  if (!horarioFijo && horaFin <= horaInicio) errores.horaFin = 'El fin debe ser posterior al inicio.';
  if (usaUbicacion && !ubicacion) errores.ubicacion = 'Captura la ubicación de la jornada antes de guardar.';

  const capturarUbicacion = async (caso: CasoUbicacionSimulada = 'dentro_radio') => {
    setErrorUbicacion('');
    setCapturando(true);
    try {
      const lectura = await obtenerUbicacionActual(caso);
      if (lectura === 'sin_permiso') {
        setErrorUbicacion('Sin permiso de ubicación no se puede fijar el punto. Actívalo en los ajustes del teléfono.');
        return;
      }
      setUbicacion({
        latitud: lectura.latitud,
        longitud: lectura.longitud,
        capturadaEn: aISOConOffset(),
        precision: lectura.precision_metros,
      });
    } finally {
      setCapturando(false);
    }
  };

  const guardar = () => {
    setErrorGeneral('');
    if (Object.keys(errores).length > 0) {
      setMostrarErrores(true);
      return;
    }
    if (!grupo) return;
    setEnviando(true);
    try {
      const datos = {
        titulo,
        descripcion,
        fecha,
        horaInicio,
        horaFin,
        refLatitud: ubicacion?.latitud ?? null,
        refLongitud: ubicacion?.longitud ?? null,
        refUbicacionEn: ubicacion?.capturadaEn ?? null,
      };
      const jornada = existente ? editarJornada(existente.id, datos) : crearJornada(grupo.id, datos);
      router.replace(rutas.jornada({ grupoId: grupo.id, jornadaId: jornada.id }));
    } catch (err) {
      setErrorGeneral(mensajeDeError(err, 'No pudimos guardar la jornada. Intenta de nuevo.'));
    } finally {
      setEnviando(false);
    }
  };

  return {
    ...contexto,
    volver,
    esEdicion,
    jornadaInvalida: Boolean(jornadaId && !existente),
    horarioFijo,
    titulo,
    setTitulo,
    descripcion,
    setDescripcion,
    fecha,
    setFecha,
    horaInicio,
    setHoraInicio,
    horaFin,
    setHoraFin,
    usaUbicacion,
    ubicacion,
    capturando,
    errorUbicacion,
    capturarUbicacion,
    errores: mostrarErrores ? errores : {},
    errorHorario: errores.horaFin,
    errorGeneral,
    enviando,
    guardar,
  };
}
