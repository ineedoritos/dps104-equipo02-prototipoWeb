import { useState } from 'react';

import { asistenciaDe, faltaFoto, integrantesActivos } from '@/features/grupos/modelo';
import { useFotosQuery, useSolicitudesQuery } from '@/features/jornadas/consultas';
import { fueAjustada } from '@/features/jornadas/participacion';
import { miSolicitud } from '@/features/jornadas/revisiones';
import { useAccion } from '@/hooks/useAccion';
import { useContextoJornada } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { mensajeDeError } from '@/lib/errores';
import { hapticaError, hapticaExito } from '@/lib/haptica';
import { nuevoId } from '@/lib/id';
import { rutas } from '@/lib/rutas';
import { crearSolicitud } from '@/lib/servicios/revisiones';

/**
 * Mi registro (17): marcas, duracion, tiempo reconocido y motivo del ajuste.
 * Solicitar revision (17a) es un dialogo; al enviarla se ve como pendiente
 * (17b) y no cambia horas ni asistencia (HU13 CA02).
 */
export function useMiRegistro() {
  const contexto = useContextoJornada();
  const { grupoId, jornadaId, jornada, sesion, rol } = contexto;
  // Se vuelve al origen (jornada o Mi historial); sin historial, a Mi historial.
  const volver = useVolver(rutas.historial(grupoId));

  const solicitudes = useSolicitudesQuery(grupoId, jornadaId);
  const fotos = useFotosQuery(grupoId, jornadaId);
  const envio = useAccion((e: { id: string; jornadaId: string; motivo: string }) =>
    crearSolicitud(e.id, e.jornadaId, e.motivo),
  );
  const datos = {
    solicitud: miSolicitud(solicitudes.data ?? [], sesion?.id),
    consultaSolicitudes: solicitudes,
    misFotos: (fotos.data ?? []).filter((f) => f.autor_id === sesion?.id).length,
    asistencia: asistenciaDe(contexto.datos, jornadaId, sesion?.id),
    responsable: integrantesActivos(contexto.datos).find((i) => i.rol === 'responsable')?.usuario,
  };

  const [dialogoAbierto, setDialogoAbierto] = useState(false);
  const [motivo, setMotivo] = useState('');
  const [errorMotivo, setErrorMotivo] = useState('');
  const [idSolicitud, setIdSolicitud] = useState(nuevoId);

  // Sin saber si ya hay una pendiente no se ofrece pedir otra.
  const puedeSolicitar = Boolean(
    jornada &&
      !jornada.cancelada &&
      rol === 'participante' &&
      solicitudes.data !== undefined &&
      datos.solicitud?.estado !== 'pendiente',
  );

  const enviarSolicitud = async () => {
    if (!jornada || envio.isPending) return;
    const limpio = motivo.trim();
    if (limpio.length < 10) {
      hapticaError();
      setErrorMotivo('Cuenta qué hay que revisar en al menos 10 caracteres. Ej. "Registré cuatro horas".');
      return;
    }
    try {
      await envio.mutateAsync({ id: idSolicitud, jornadaId: jornada.id, motivo: limpio });
      setIdSolicitud(nuevoId());
      hapticaExito();
      setDialogoAbierto(false);
      setMotivo('');
    } catch (err) {
      hapticaError();
      setErrorMotivo(mensajeDeError(err, 'No pudimos enviar tu solicitud. Intenta de nuevo.'));
    }
  };

  return {
    ...contexto,
    ...datos,
    volver,
    faltaMiFoto: faltaFoto(contexto.datos, jornada, datos.asistencia),
    ajustada: jornada ? fueAjustada(jornada, datos.asistencia) : false,
    puedeSolicitar,
    dialogoAbierto,
    abrirDialogo: () => {
      setMotivo('');
      setErrorMotivo('');
      setDialogoAbierto(true);
    },
    cerrarDialogo: () => setDialogoAbierto(false),
    motivo,
    cambiarMotivo: (valor: string) => {
      setMotivo(valor);
      setErrorMotivo('');
    },
    errorMotivo,
    enviarSolicitud,
    enviando: envio.isPending,
  };
}
