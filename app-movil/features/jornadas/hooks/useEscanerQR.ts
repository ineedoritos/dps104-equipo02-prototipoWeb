import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { Linking } from 'react-native';

import { usePermisoCamara } from '@/features/jornadas/hooks/usePermisoCamara';
import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { obtenerMiAsistenciaEnJornada, registrarAsistenciaQR } from '@/lib/gruposStore';
import { hapticaError, hapticaExito, hapticaToque } from '@/lib/haptica';
import { CODIGO_QR_DEMO, esCodigoQRDemoValido, MENSAJE_QR_INVALIDO_DEMO } from '@/lib/qrDemo';
import { rutas } from '@/lib/rutas';
import {
  type CasoUbicacionSimulada,
  distanciaMetros,
  type LecturaUbicacion,
  obtenerUbicacionActual,
  obtenerUbicacionSimulada,
} from '@/lib/ubicacion';
import { ErrorDominio } from '@/types/dominio';

/** Que marca registra el escaneo segun el estado confirmado (HU08 CA03). */
export type MarcaQR = 'presencia' | 'entrada' | 'salida';

export type FaseEscaner = 'visor' | 'comprobando_gps' | 'confirmar_ubicacion' | 'procesando' | 'error';

export type CodigoSimulado = 'VALIDO' | 'EXPIRADO' | 'REVOCADO' | 'INVALIDO';

export interface UbicacionPendienteQR {
  codigo: CodigoSimulado;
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

  useEffect(() => {
    if (__DEV__ && jornadaId) {
      console.log(`[QR] Código para registrar asistencia (${jornadaId}): ${CODIGO_QR_DEMO}`);
    }
  }, [jornadaId]);

  const miAsistencia = useDatosStore(() => (jornadaId ? obtenerMiAsistenciaEnJornada(jornadaId) : undefined));
  const marca: MarcaQR = !jornada?.control_horas ? 'presencia' : miAsistencia?.hora_entrada ? 'salida' : 'entrada';

  const motivoBloqueo = !jornada
    ? null
    : jornada.cancelada
      ? 'Esta jornada fue cancelada y no admite registros.'
      : jornada.modalidad_asistencia !== 'qr'
        ? 'En esta jornada el responsable registra la asistencia.'
        : estado !== 'en_curso'
          ? 'Solo puedes escanear mientras la jornada está en curso.'
          : null;

  const registrarMarca = (codigo: CodigoSimulado, ubicacion?: LecturaUbicacion) => {
    if (!jornada) return;
    setFase('procesando');
    const resultado = registrarAsistenciaQR(jornada.id, codigo, ubicacion);
    hapticaExito();
    router.replace(
      rutas.confirmacionQR(
        { grupoId, jornadaId },
        {
          tipo: resultado.tipo,
          horaTexto: resultado.horaTexto,
          duracionMinutos: resultado.duracionMinutos === null ? '' : String(resultado.duracionMinutos),
        },
      ),
    );
  };

  const manejarErrorRegistro = (err: unknown, codigo?: CodigoSimulado) => {
    hapticaError();
    setFase('error');
    setUbicacionPendiente(null);
    if (codigo === 'INVALIDO') {
      setError({
        titulo: 'Código no válido.',
        texto: MENSAJE_QR_INVALIDO_DEMO,
      });
      return;
    }
    if (err instanceof ErrorDominio && err.codigo === 'ERR_GPS_FUERA_DE_RADIO') {
      setError({
        titulo: 'Estás lejos del lugar de la jornada.',
        texto: 'Acércate al punto de encuentro e intenta de nuevo. Si no puedes, pide al responsable que registre tu asistencia.',
      });
    } else if (err instanceof ErrorDominio && err.codigo === 'ERR_GPS_SIN_PRECISION') {
      setError({
        titulo: 'No pudimos ubicarte con precisión.',
        texto: 'Sal a un lugar abierto e intenta de nuevo. Si no puedes, pide al responsable que registre tu asistencia.',
      });
    } else {
      setError({
        titulo: 'No se registró la marca.',
        texto: mensajeDeError(err, 'No pudimos validar el código. Intenta de nuevo.'),
      });
    }
  };

  const escanear = async (codigo: CodigoSimulado = 'VALIDO', casoGps?: CasoUbicacionSimulada) => {
    if (!jornada || fase === 'procesando' || fase === 'comprobando_gps') return;
    setError(null);
    setUbicacionPendiente(null);
    try {
      if (jornada.gps_habilitado && codigo === 'VALIDO') {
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
        if (distancia !== null && distancia > 100) {
          throw new ErrorDominio(
            'ERR_GPS_FUERA_DE_RADIO',
            'Estás lejos del lugar de la jornada. Acércate al punto de encuentro e intenta de nuevo.',
          );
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
      registrarMarca(codigo);
    } catch (err) {
      manejarErrorRegistro(err, codigo);
    }
  };

  /** Valida el texto leido por camara o escrito en el fallback con la misma regla de demo. */
  const procesarCodigo = (texto: string) => {
    hapticaToque();
    const codigo: CodigoSimulado = esCodigoQRDemoValido(texto) ? 'VALIDO' : 'INVALIDO';
    void escanear(codigo);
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

  const confirmarConUbicacion = () => {
    if (!ubicacionPendiente || fase === 'procesando') return;
    try {
      registrarMarca(ubicacionPendiente.codigo, ubicacionPendiente.ubicacion);
    } catch (err) {
      manejarErrorRegistro(err, ubicacionPendiente.codigo);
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
    fase,
    error,
    ubicacionPendiente,
    camaraFallida,
    entradaManual,
    codigoManual,
    setCodigoManual,
    ocupado: fase === 'procesando' || fase === 'comprobando_gps',
    escanear,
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
