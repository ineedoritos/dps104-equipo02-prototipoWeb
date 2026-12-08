import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking } from 'react-native';

import { asistenciaDe, tieneFoto } from '@/features/grupos/modelo';
import { usePermisoCamara } from '@/features/jornadas/hooks/usePermisoCamara';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito, hapticaToque } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import { registrarAsistenciaQR } from '@/lib/servicios/qr';
import {
  type CasoUbicacionSimulada,
  distanciaMetros,
  indicacionFueraDeRadio,
  type LecturaUbicacion,
  obtenerUbicacionActual,
  obtenerUbicacionSimulada,
} from '@/lib/ubicacion';
import { ErrorDominio } from '@/types/dominio';

/** Que marca registra el escaneo segun el estado confirmado (HU08 CA03). */
export type MarcaQR = 'presencia' | 'entrada' | 'salida';

export type FaseEscaner = 'visor' | 'comprobando_gps' | 'confirmar_ubicacion' | 'procesando' | 'error';

export interface UbicacionPendienteQR {
  codigo: string;
  ubicacion: LecturaUbicacion;
  distanciaMetros: number | null;
}

/**
 * Escanear QR (14): permiso, lectura real (o fallback por codigo) y registro de la marca.
 * Cancelar o denegar vuelve a la jornada sin registrar nada; confirmar reemplaza el
 * escaner por la confirmacion para que "atras" no lo reabra.
 */
export function useEscanerQR() {
  const router = useRouter();
  const contexto = useContextoJornada();
  const { jornada, estado, grupoId, jornadaId } = contexto;
  const permiso = usePermisoCamara();
  const volver = useVolver(rutas.jornada({ grupoId, jornadaId }));
  const [fase, setFase] = useState<FaseEscaner>('visor');
  const [error, setError] = useState<{ titulo: string; texto: string; requiereAjustes?: boolean } | null>(null);
  const [ubicacionPendiente, setUbicacionPendiente] = useState<UbicacionPendienteQR | null>(null);
  const [camaraFallida, setCamaraFallida] = useState(false);
  const [entradaManual, setEntradaManual] = useState(false);
  const [codigoManual, setCodigoManualEstado] = useState('');

  const miAsistencia = asistenciaDe(contexto.datos, jornadaId, contexto.sesion?.id);
  const envio = useAccion((e: { codigo: string; ubicacion?: LecturaUbicacion }) =>
    registrarAsistenciaQR(e.codigo, e.ubicacion),
  );
  const marca: MarcaQR = !jornada?.control_horas ? 'presencia' : miAsistencia?.hora_entrada ? 'salida' : 'entrada';

  // La foto obligatoria se exige al completar la asistencia: presencia o salida (HU10 CA03).
  const fotoPendiente =
    jornada?.modo_fotos === 'obligatorias' &&
    marca !== 'entrada' &&
    !tieneFoto(contexto.datos, jornadaId, contexto.sesion?.id);

  const motivoBloqueo = !jornada
    ? null
    : jornada.cancelada
      ? 'Esta jornada fue cancelada y no admite registros.'
      : jornada.modalidad_asistencia !== 'qr'
        ? 'En esta jornada el responsable registra la asistencia.'
        : estado !== 'en_curso'
          ? 'Solo puedes escanear mientras la jornada está en curso.'
          : null;

  const registrarMarca = async (codigo: string, ubicacion?: LecturaUbicacion) => {
    if (!jornada) return;
    setFase('procesando');
    const resultado = await envio.mutateAsync({ codigo, ubicacion });
    hapticaExito();
    router.replace(
      rutas.confirmacionQR(
        { grupoId, jornadaId: resultado.asistencia.jornada_id },
        {
          tipo: resultado.tipo,
          horaTexto: resultado.horaTexto,
          duracionMinutos: resultado.duracionMinutos === null ? '' : String(resultado.duracionMinutos),
        },
      ),
    );
  };

  const manejarErrorRegistro = (err: unknown) => {
    hapticaError();
    setFase('error');
    setUbicacionPendiente(null);
    if (err instanceof ErrorDominio && err.codigo === 'ERR_GPS_FUERA_DE_RADIO') {
      setError({
        titulo: 'Estas lejos del lugar de la jornada.',
        texto:
          err.message ||
          'Acercate al punto de encuentro e intenta de nuevo. Si no puedes, pide al responsable que registre tu asistencia.',
      });
    } else if (err instanceof ErrorDominio && err.codigo === 'ERR_GPS_SIN_PRECISION') {
      setError({
        titulo: 'No pudimos ubicarte con precision.',
        texto: 'Sal a un lugar abierto e intenta de nuevo. Si no puedes, pide al responsable que registre tu asistencia.',
      });
    } else {
      setError({
        titulo: 'No se registro la marca.',
        texto: mensajeDeError(err, 'No pudimos validar el codigo. Intenta de nuevo.'),
      });
    }
  };

  const escanear = async (codigo: string, casoGps?: CasoUbicacionSimulada) => {
    if (!jornada || fase === 'procesando' || fase === 'comprobando_gps') return;
    setError(null);
    setUbicacionPendiente(null);
    try {
      if (jornada.gps_habilitado) {
        setFase('comprobando_gps');
        const referencia =
          jornada.ref_latitud != null && jornada.ref_longitud != null
            ? { latitud: jornada.ref_latitud, longitud: jornada.ref_longitud }
            : null;
        const lectura =
          __DEV__ && casoGps
            ? obtenerUbicacionSimulada(casoGps, referencia)
            : await obtenerUbicacionActual();
        if (lectura === 'sin_permiso') {
          hapticaError();
          setFase('error');
          setError({
            titulo: 'Necesitamos tu ubicación para confirmar la marca.',
            texto: 'Actívala en los ajustes del teléfono e intenta de nuevo. Si no puedes, pide al responsable que registre tu asistencia.',
            requiereAjustes: true,
          });
          return;
        }
        if (lectura === 'sin_senal') {
          hapticaError();
          setFase('error');
          setError({
            titulo: 'No pudimos obtener tu ubicación a tiempo.',
            texto: 'Sal a un lugar abierto, verifica que el GPS esté activado e intenta de nuevo. Si no puedes, pide al responsable que registre tu asistencia.',
          });
          return;
        }
        if (lectura.precision_metros > 50) {
          throw new ErrorDominio(
            'ERR_GPS_SIN_PRECISION',
            'No pudimos ubicarte con precisión. Sal a un lugar abierto y vuelve a intentar.',
          );
        }
        const distancia = referencia ? Math.round(distanciaMetros(lectura, referencia)) : null;
        const radio = jornada.radio_metros ?? 100;
        if (referencia && distancia !== null && distancia > radio) {
          const guia = indicacionFueraDeRadio(lectura, referencia, radio);
          throw new ErrorDominio('ERR_GPS_FUERA_DE_RADIO', guia.mensaje);
        }
        hapticaToque();
        setUbicacionPendiente({
          codigo,
          ubicacion: lectura,
          distanciaMetros: distancia,
        });
        setFase('confirmar_ubicacion');
        return;
      }
      await registrarMarca(codigo);
    } catch (err) {
      manejarErrorRegistro(err);
    }
  };

  /** Texto leido por la camara o escrito a mano: lo valida el servidor. */
  const procesarCodigo = (texto: string) => {
    hapticaToque();
    void escanear(texto);
  };

  const setCodigoManual = (texto: string) => {
    setCodigoManualEstado(texto);
    if (error) {
      setError(null);
      setFase('visor');
    }
  };

  const registrarCodigoManual = () => {
    if (!codigoManual.trim()) return;
    procesarCodigo(codigoManual);
  };

  const confirmarConUbicacion = async () => {
    if (!ubicacionPendiente || fase === 'procesando') return;
    try {
      await registrarMarca(ubicacionPendiente.codigo, ubicacionPendiente.ubicacion);
    } catch (err) {
      manejarErrorRegistro(err);
    }
  };

  const abrirAjustesUbicacion = () => {
    void Linking.openSettings().catch(() => undefined);
  };

  return {
    ...contexto,
    permiso,
    marca,
    motivoBloqueo,
    fotoPendiente,
    subirFoto: () => router.push(rutas.evidencias({ grupoId, jornadaId })),
    fase,
    error,
    ubicacionPendiente,
    camaraFallida,
    entradaManual,
    codigoManual,
    setCodigoManual,
    ocupado: fase === 'procesando' || fase === 'comprobando_gps',
    procesarCodigo,
    registrarCodigoManual,
    marcarCamaraFallida: () => setCamaraFallida(true),
    alternarEntradaManual: () => {
      setError(null);
      setFase('visor');
      setEntradaManual((prev) => !prev);
    },
    confirmarConUbicacion,
    abrirAjustesUbicacion,
    reintentar: () => {
      setError(null);
      setUbicacionPendiente(null);
      setFase('visor');
    },
    volver,
  };
}
