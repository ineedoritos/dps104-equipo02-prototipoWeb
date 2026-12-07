import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import type { MiParticipacion } from '@/features/jornadas/participacion';
import { horaCorta } from '@/lib/formato';
import type { EstadoJornada, Jornada } from '@/types/dominio';

export interface AccionesParticipanteProps {
  jornada: Jornada;
  estado: EstadoJornada;
  miParticipacion: MiParticipacion;
  onRegistrar: () => void;
  onVerRegistro: () => void;
}

/**
 * Accion principal del participante (idea 8A, seccion 8): registrar con un
 * toque cuando la jornada esta en curso y es por QR. Despues de completar,
 * la accion principal pasa a "Ver mi registro".
 */
export function AccionesParticipante({
  jornada,
  estado,
  miParticipacion,
  onRegistrar,
  onVerRegistro,
}: AccionesParticipanteProps) {
  const esQR = jornada.modalidad_asistencia === 'qr';
  const puedeMarcar =
    esQR && estado === 'en_curso' && (miParticipacion === 'sin_registrar' || miParticipacion === 'entrada');

  const tituloRegistrar =
    miParticipacion === 'entrada'
      ? 'Registrar salida'
      : jornada.control_horas
        ? 'Registrar entrada'
        : 'Registrar presencia';

  return (
    <>
      {estado === 'programada' ? (
        <Aviso texto={`Podrás registrarte cuando inicie, a las ${horaCorta(jornada.inicio_en)}.`} tipo="info" />
      ) : null}
      {!esQR && estado !== 'programada' && miParticipacion === 'sin_registrar' ? (
        <Aviso texto="En este grupo el responsable registra la asistencia. Si falta tu registro, puedes pedir una revisión." tipo="info" />
      ) : null}

      {puedeMarcar ? <Boton icono="escanear" onPress={onRegistrar} titulo={tituloRegistrar} /> : null}
      <Boton
        icono="reloj"
        onPress={onVerRegistro}
        titulo="Ver detalle de asistencia"
        variante={puedeMarcar ? 'secundario' : 'primario'}
      />
    </>
  );
}
