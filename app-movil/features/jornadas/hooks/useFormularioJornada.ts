import { useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';

import { asistenciasDeJornada } from '@/features/grupos/modelo';
import { useAccion } from '@/hooks/useAccion';
import { useContextoGrupo, useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { aISOConOffset, fechaEnZona, horaEnZona } from '@/lib/fecha';
import { horaCorta } from '@/lib/formato';
import { hapticaError, hapticaExito, hapticaSeleccion } from '@/lib/haptica';
import { nuevoId } from '@/lib/id';
import { esErrorCancelacionHttp } from '@/lib/httpCliente';
import {
  buscarLugares,
  ESPERA_BUSQUEDA_MS,
  formatearDireccionLugar,
  MIN_CARACTERES_BUSQUEDA,
  type SugerenciaLugar,
} from '@/lib/lugares';
import { rutas } from '@/lib/rutas';
import { crearJornada, editarJornada } from '@/lib/servicios/jornadas';
import {
  type CasoUbicacionSimulada,
  obtenerUbicacionActual,
  obtenerUbicacionSimulada,
} from '@/lib/ubicacion';
import type { OrigenUbicacion } from '@/types/dominio';

export type CampoJornada = 'titulo' | 'descripcion' | 'fecha' | 'horaFin' | 'ubicacion';

export interface UbicacionReferencia {
  latitud: number;
  longitud: number;
  capturadaEn: string;
  precision: number | null;
  lugar: string | null;
  origen: OrigenUbicacion;
}

/** Una sugerencia editable, dentro de un solo dia en la zona de la jornada. */
function horarioSugerido() {
  const intervalo = 15 * 60_000;
  let inicio = new Date(Math.ceil(Date.now() / intervalo) * intervalo);
  let fin = new Date(inicio.getTime() + 60 * 60_000);
  if (fechaEnZona(inicio) !== fechaEnZona(fin)) {
    inicio = new Date(fin.getTime());
    fin = new Date(inicio.getTime() + 60 * 60_000);
  }
  return { fecha: fechaEnZona(inicio), inicio: horaEnZona(inicio).slice(0, 5), fin: horaEnZona(fin).slice(0, 5) };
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

  const existente = contexto.datos?.jornadas.find((j) => j.id === jornadaId);
  const esEdicion = Boolean(jornadaId && existente);
  const horarioFijo = Boolean(existente && asistenciasDeJornada(contexto.datos, existente.id).length > 0);

  const [sugerencia] = useState(horarioSugerido);
  const [titulo, setTitulo] = useState(existente?.titulo ?? '');
  const [descripcion, setDescripcion] = useState(existente?.descripcion ?? '');
  const [fecha, setFecha] = useState(() => existente ? fechaEnZona(existente.inicio_en) : sugerencia.fecha);
  const [horaInicio, setHoraInicio] = useState(existente ? horaCorta(existente.inicio_en) : sugerencia.inicio);
  const [horaFin, setHoraFin] = useState(existente ? horaCorta(existente.fin_en) : sugerencia.fin);
  const [ubicacion, setUbicacion] = useState<UbicacionReferencia | null>(() =>
    existente?.ref_latitud != null && existente.ref_longitud != null && existente.ref_ubicacion_en
      ? {
          latitud: existente.ref_latitud,
          longitud: existente.ref_longitud,
          capturadaEn: existente.ref_ubicacion_en,
          precision: existente.ref_precision_metros ?? null,
          lugar: existente.ref_direccion ?? null,
          origen: existente.ref_origen ?? 'gps',
        }
      : null,
  );
  const [capturando, setCapturando] = useState(false);
  const [errorUbicacion, setErrorUbicacion] = useState('');
  const [sinPermisoUbicacion, setSinPermisoUbicacion] = useState(false);
  const [consultaLugar, setConsultaLugarState] = useState('');
  const [buscandoLugares, setBuscandoLugares] = useState(false);
  const [sugerenciasLugar, setSugerenciasLugar] = useState<SugerenciaLugar[]>([]);
  const [errorBusquedaLugar, setErrorBusquedaLugar] = useState('');
  const [sinResultadosLugar, setSinResultadosLugar] = useState(false);
  const temporizadorBusqueda = useRef<ReturnType<typeof setTimeout> | null>(null);
  const controladorBusqueda = useRef<AbortController | null>(null);
  const [mostrarErrores, setMostrarErrores] = useState(false);
  const [errorGeneral, setErrorGeneral] = useState('');
  const [idNueva] = useState(nuevoId);
  const envio = useAccion((datos: Parameters<typeof crearJornada>[2]) =>
    existente ? editarJornada(existente, datos) : crearJornada(idNueva, grupoId, datos),
  );

  const usaUbicacion = Boolean(existente ? existente.gps_habilitado : grupo?.gps_habilitado);

  useEffect(() => {
    return () => {
      if (temporizadorBusqueda.current !== null) {
        clearTimeout(temporizadorBusqueda.current);
      }
      controladorBusqueda.current?.abort();
    };
  }, []);

  const setConsultaLugar = (nuevoTexto: string) => {
    setConsultaLugarState(nuevoTexto);
    if (temporizadorBusqueda.current !== null) {
      clearTimeout(temporizadorBusqueda.current);
      temporizadorBusqueda.current = null;
    }
    controladorBusqueda.current?.abort();

    const texto = nuevoTexto.trim();
    if (!usaUbicacion || texto.length < MIN_CARACTERES_BUSQUEDA) {
      setBuscandoLugares(false);
      setSugerenciasLugar([]);
      setErrorBusquedaLugar('');
      setSinResultadosLugar(false);
      return;
    }

    setBuscandoLugares(true);
    setErrorBusquedaLugar('');
    setSinResultadosLugar(false);

    temporizadorBusqueda.current = setTimeout(() => {
      const controlador = new AbortController();
      controladorBusqueda.current = controlador;

      buscarLugares(texto, controlador.signal)
        .then((resultados) => {
          if (controlador.signal.aborted) return;
          setSugerenciasLugar(resultados);
          setSinResultadosLugar(resultados.length === 0);
        })
        .catch((err) => {
          if (controlador.signal.aborted || esErrorCancelacionHttp(err)) return;
          setSugerenciasLugar([]);
          setSinResultadosLugar(false);
          setErrorBusquedaLugar('No pudimos buscar lugares. Usa tu ubicación actual o intenta de nuevo.');
        })
        .finally(() => {
          if (!controlador.signal.aborted) {
            setBuscandoLugares(false);
          }
        });
    }, ESPERA_BUSQUEDA_MS);
  };

  const seleccionarLugar = (sugerencia: SugerenciaLugar) => {
    hapticaSeleccion();
    if (temporizadorBusqueda.current !== null) {
      clearTimeout(temporizadorBusqueda.current);
      temporizadorBusqueda.current = null;
    }
    controladorBusqueda.current?.abort();
    setBuscandoLugares(false);
    setErrorUbicacion('');
    setSinPermisoUbicacion(false);
    setErrorBusquedaLugar('');
    setSinResultadosLugar(false);
    setSugerenciasLugar([]);
    setConsultaLugarState('');
    setUbicacion({
      latitud: sugerencia.latitud,
      longitud: sugerencia.longitud,
      capturadaEn: aISOConOffset(),
      precision: null,
      lugar: formatearDireccionLugar(sugerencia),
      origen: 'busqueda',
    });
  };

  const errores: Partial<Record<CampoJornada, string>> = {};
  if (!titulo.trim()) errores.titulo = 'Escribe un título para la jornada.';
  if (!descripcion.trim()) errores.descripcion = 'Describe brevemente la actividad.';
  if (!fecha) errores.fecha = 'Elige la fecha de la jornada.';
  if (!horarioFijo && horaFin <= horaInicio) errores.horaFin = 'El fin debe ser posterior al inicio.';
  if (usaUbicacion && !ubicacion) errores.ubicacion = 'Captura la ubicación de la jornada antes de guardar.';

  const capturarUbicacion = async (casoSimulado?: CasoUbicacionSimulada) => {
    setErrorUbicacion('');
    setSinPermisoUbicacion(false);
    setCapturando(true);
    try {
      const lectura =
        __DEV__ && casoSimulado
          ? obtenerUbicacionSimulada(casoSimulado)
          : await obtenerUbicacionActual();
      if (lectura === 'sin_permiso') {
        hapticaError();
        setUbicacion(null);
        setSinPermisoUbicacion(true);
        setErrorUbicacion('Sin permiso de ubicación no se puede fijar el punto. Actívalo en los ajustes del teléfono.');
        return;
      }
      if (lectura === 'sin_senal') {
        hapticaError();
        setUbicacion(null);
        setErrorUbicacion('No pudimos obtener tu ubicación a tiempo. Sal a un lugar abierto, verifica que el GPS esté activado e intenta de nuevo.');
        return;
      }
      hapticaExito();
      setUbicacion({
        latitud: lectura.latitud,
        longitud: lectura.longitud,
        capturadaEn: aISOConOffset(),
        precision: lectura.precision_metros,
        lugar: lectura.lugar ?? null,
        origen: 'gps',
      });
    } finally {
      setCapturando(false);
    }
  };

  const abrirAjustesUbicacion = () => {
    void Linking.openSettings().catch(() => undefined);
  };

  const guardar = async () => {
    if (envio.isPending) return;
    setErrorGeneral('');
    if (Object.keys(errores).length > 0) {
      hapticaError();
      setMostrarErrores(true);
      return;
    }
    if (!grupo) return;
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
        refPrecisionMetros: ubicacion?.precision ?? null,
        refOrigen: ubicacion?.origen ?? null,
        refDireccion: ubicacion?.lugar ?? null,
      };
      const jornada = await envio.mutateAsync(datos);
      hapticaExito();
      router.replace(rutas.jornada({ grupoId: grupo.id, jornadaId: jornada.id }));
    } catch (err) {
      hapticaError();
      setErrorGeneral(mensajeDeError(err, 'No pudimos guardar la jornada. Intenta de nuevo.'));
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
    sinPermisoUbicacion,
    capturarUbicacion,
    abrirAjustesUbicacion,
    consultaLugar,
    setConsultaLugar,
    buscandoLugares,
    sugerenciasLugar,
    errorBusquedaLugar,
    sinResultadosLugar,
    seleccionarLugar,
    errores: mostrarErrores ? errores : {},
    errorHorario: errores.horaFin,
    errorGeneral,
    enviando: envio.isPending,
    guardar,
  };
}
