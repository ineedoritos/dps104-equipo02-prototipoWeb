import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';

import { useContextoJornada } from '@/hooks/useContexto';
import { useDatosStore } from '@/hooks/useDatosStore';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import {
  generarCodigoQR,
  obtenerCodigoQRVigente,
  obtenerResumenAsistenciaJornada,
} from '@/lib/gruposStore';
import { hapticaError, hapticaToque } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';

/** El codigo vence a los 15 minutos o al terminar la jornada (HU08 CA01). */
const VIGENCIA_MINUTOS = 15;

function segundosHasta(iso: string | undefined, ahora: number): number {
  return iso ? Math.max(0, Math.floor((new Date(iso).getTime() - ahora) / 1000)) : 0;
}

/** Mostrar QR (11): codigo temporal, cuenta regresiva y regeneracion. */
export function useCodigoQR() {
  const contexto = useContextoJornada();
  const { jornadaId, jornada, estado, esResponsable } = contexto;
  const volver = useVolver(rutas.jornada({ grupoId: contexto.grupoId, jornadaId }));
  const [error, setError] = useState('');

  const { codigo, resumen } = useDatosStore(() => ({
    codigo: jornadaId ? obtenerCodigoQRVigente(jornadaId) : undefined,
    resumen: jornadaId ? obtenerResumenAsistenciaJornada(jornadaId) : undefined,
  }));

  const disponible = Boolean(jornada && esResponsable && !jornada.cancelada && estado === 'en_curso');

  // Al abrir la pantalla, si no hay un codigo vigente se genera uno.
  useFocusEffect(
    useCallback(() => {
      if (disponible && jornadaId && !obtenerCodigoQRVigente(jornadaId)) {
        try {
          generarCodigoQR(jornadaId, VIGENCIA_MINUTOS);
        } catch (err) {
          setError(mensajeDeError(err, 'No pudimos generar el código. Intenta de nuevo.'));
        }
      }
    }, [disponible, jornadaId]),
  );

  // Reloj de la cuenta regresiva: solo avanza mientras hay un codigo.
  const [ahora, setAhora] = useState(() => Date.now());
  const expiraEn = codigo?.expira_en;
  useEffect(() => {
    if (!expiraEn) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [expiraEn]);
  const segundos = segundosHasta(expiraEn, ahora);

  const regenerar = () => {
    setError('');
    try {
      generarCodigoQR(jornadaId, VIGENCIA_MINUTOS);
      setAhora(Date.now());
      hapticaToque();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos generar el código. Intenta de nuevo.'));
    }
  };

  return {
    ...contexto,
    volver,
    codigo,
    resumen,
    disponible,
    segundos,
    vencido: !codigo || segundos <= 0,
    error,
    regenerar,
  };
}
