import { useQuery } from '@tanstack/react-query';
import { useEffect, useState } from 'react';

import { useGrupoQuery } from '@/features/grupos/consultas';
import { resumenAsistencia } from '@/features/grupos/modelo';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useRecargarAlEnfocar } from '@/hooks/useRecargarAlEnfocar';
import { useVolver } from '@/hooks/useVolver';
import { claves } from '@/lib/claves';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaToque } from '@/lib/haptica';
import { rutas } from '@/lib/rutas';
import {
  generarCodigo,
  obtenerCodigoVigente,
  VIGENCIA_PREDETERMINADA,
  type VigenciaMinutos,
} from '@/lib/servicios/qr';

function segundosHasta(iso: string | undefined, ahora: number): number {
  return iso ? Math.max(0, Math.floor((new Date(iso).getTime() - ahora) / 1000)) : 0;
}

/** Mostrar QR (11): codigo temporal, cuenta regresiva y regeneracion. */
export function useCodigoQR() {
  const contexto = useContextoJornada();
  const { jornadaId, jornada, estado, esResponsable } = contexto;
  const volver = useVolver(rutas.jornada({ grupoId: contexto.grupoId, jornadaId }));
  const [error, setError] = useState('');

  // Al volver a la pantalla se refrescan los escaneos que ya llegaron.
  useRecargarAlEnfocar(useGrupoQuery(contexto.grupoId).refetch);
  const resumen = jornada ? resumenAsistencia(contexto.datos, jornadaId) : undefined;

  const disponible = Boolean(jornada && esResponsable && !jornada.cancelada && estado === 'en_curso');

  // Al abrir la pantalla, si no hay un codigo vigente se genera uno.
  const consulta = useQuery({
    queryKey: claves.codigoQR(contexto.grupoId, jornadaId),
    queryFn: async () =>
      jornada
        ? ((await obtenerCodigoVigente(jornada.id)) ?? (await generarCodigo(jornada, VIGENCIA_PREDETERMINADA)))
        : null,
    enabled: disponible,
    staleTime: 0,
    gcTime: 0,
  });
  const codigo = consulta.data ?? undefined;
  const [minutos, setMinutos] = useState<VigenciaMinutos>(VIGENCIA_PREDETERMINADA);
  const nuevoCodigo = useAccion(async (vigencia: VigenciaMinutos) => {
    if (jornada) await generarCodigo(jornada, vigencia);
  });

  // Reloj de la cuenta regresiva: solo avanza mientras hay un codigo.
  const [ahora, setAhora] = useState(() => Date.now());
  const expiraEn = codigo?.expira_en;
  useEffect(() => {
    if (!expiraEn) return undefined;
    const intervalo = setInterval(() => setAhora(Date.now()), 1000);
    return () => clearInterval(intervalo);
  }, [expiraEn]);
  const segundos = segundosHasta(expiraEn, ahora);

  const generar = async (vigencia: VigenciaMinutos) => {
    if (nuevoCodigo.isPending) return;
    setError('');
    try {
      await nuevoCodigo.mutateAsync(vigencia);
      setAhora(Date.now());
      hapticaToque();
    } catch (err) {
      hapticaError();
      setError(mensajeDeError(err, 'No pudimos generar el código. Intenta de nuevo.'));
    }
  };

  /** Elegir otra duracion genera de una vez un codigo nuevo con ella. */
  const elegirVigencia = (vigencia: VigenciaMinutos) => {
    setMinutos(vigencia);
    void generar(vigencia);
  };

  return {
    ...contexto,
    volver,
    codigo,
    resumen,
    disponible,
    segundos,
    vencido: !codigo || segundos <= 0,
    consulta,
    generando: nuevoCodigo.isPending || consulta.isLoading,
    error: error || (consulta.error ? mensajeDeError(consulta.error, 'No pudimos cargar el código.') : ''),
    minutos,
    elegirVigencia,
    regenerar: () => generar(minutos),
  };
}
