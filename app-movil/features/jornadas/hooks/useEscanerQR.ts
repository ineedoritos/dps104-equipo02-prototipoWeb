import { useRouter } from 'expo-router';
import { useState } from 'react';

import { usePermisoCamara } from '@/features/jornadas/hooks/usePermisoCamara';
import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { obtenerMiAsistenciaEnJornada, registrarAsistenciaQR } from '@/lib/gruposStore';
import { rutas } from '@/lib/rutas';
import { type CasoUbicacionSimulada, obtenerUbicacionActual } from '@/lib/ubicacionSimulada';
import { ErrorDominio } from '@/types/dominio';

/** Que marca registra el escaneo segun el estado confirmado (HU08 CA03). */
export type MarcaQR = 'presencia' | 'entrada' | 'salida';

export type FaseEscaner = 'visor' | 'comprobando_gps' | 'procesando' | 'error';

export type CodigoSimulado = 'VALIDO' | 'EXPIRADO' | 'REVOCADO' | 'INVALIDO';

/**
 * Escanear QR (14): permiso, lectura y registro de la marca. Cancelar o
 * denegar vuelve a la jornada sin registrar nada; confirmar reemplaza el
 * escaner por la confirmacion para que "atras" no lo reabra.
 */
export function useEscanerQR() {
  const router = useRouter();
  const contexto = useContextoJornada();
  const { jornada, estado, grupoId, jornadaId } = contexto;
  const permiso = usePermisoCamara();
  const volver = useVolver(rutas.jornada({ grupoId, jornadaId }));
  const [fase, setFase] = useState<FaseEscaner>('visor');
  const [error, setError] = useState<{ titulo: string; texto: string } | null>(null);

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

  const escanear = async (codigo: CodigoSimulado = 'VALIDO', casoGps: CasoUbicacionSimulada = 'dentro_radio') => {
    if (!jornada || fase === 'procesando' || fase === 'comprobando_gps') return;
    setError(null);
    try {
      let ubicacion;
      if (jornada.gps_habilitado && codigo === 'VALIDO') {
        setFase('comprobando_gps');
        const referencia =
          jornada.ref_latitud != null && jornada.ref_longitud != null
            ? { latitud: jornada.ref_latitud, longitud: jornada.ref_longitud }
            : null;
        const lectura = await obtenerUbicacionActual(casoGps, referencia);
        if (lectura === 'sin_permiso') {
          setFase('error');
          setError({
            titulo: 'Necesitamos tu ubicación para confirmar la marca.',
            texto: 'Actívala en los ajustes del teléfono o pide al responsable que te registre.',
          });
          return;
        }
        ubicacion = lectura;
      }
      setFase('procesando');
      const resultado = registrarAsistenciaQR(jornada.id, codigo, ubicacion);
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
    } catch (err) {
      setFase('error');
      if (err instanceof ErrorDominio && err.codigo === 'ERR_GPS_FUERA_DE_RADIO') {
        setError({ titulo: 'Estás lejos del lugar de la jornada.', texto: 'Acércate al punto de encuentro e intenta de nuevo.' });
      } else if (err instanceof ErrorDominio && err.codigo === 'ERR_GPS_SIN_PRECISION') {
        setError({ titulo: 'No pudimos ubicarte con precisión.', texto: 'Sal a un lugar abierto e intenta de nuevo.' });
      } else {
        setError({
          titulo: 'No se registró la marca.',
          texto: mensajeDeError(err, 'No pudimos validar el código. Intenta de nuevo.'),
        });
      }
    }
  };

  return {
    ...contexto,
    permiso,
    marca,
    motivoBloqueo,
    fase,
    error,
    ocupado: fase === 'procesando' || fase === 'comprobando_gps',
    escanear,
    reintentar: () => {
      setError(null);
      setFase('visor');
    },
    volver,
  };
}
