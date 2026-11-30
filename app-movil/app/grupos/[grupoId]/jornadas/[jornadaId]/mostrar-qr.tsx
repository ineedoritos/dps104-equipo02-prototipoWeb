import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { Pantalla } from '@/components/ui/Pantalla';
import { Texto } from '@/components/ui/Texto';
import { CodigoQR } from '@/features/jornadas/components/CodigoQR';
import { useCodigoQR } from '@/features/jornadas/hooks/useCodigoQR';
import { CODIGO_QR_DEMO } from '@/lib/qrDemo';

/** 11 · Mostrar QR. */
export default function MostrarQRScreen() {
  const qr = useCodigoQR();
  const { jornada, resumen } = qr;

  if (!jornada || !qr.esResponsable) {
    return (
      <Pantalla onVolver={qr.volver} titulo="Mostrar QR">
        <AvisoSinAcceso texto="Solo un responsable puede mostrar el código de la jornada." />
      </Pantalla>
    );
  }

  return (
    <Pantalla
      onVolver={qr.volver}
      pie={
        <>
          <Boton deshabilitado={!qr.disponible} onPress={qr.regenerar} titulo="Regenerar QR" />
          <Boton onPress={qr.volver} titulo="Volver a la jornada" variante="secundario" />
        </>
      }
      titulo="Mostrar QR"
    >
      <Texto tono="suave" variante="cuerpoSm">
        {jornada.titulo} ·{' '}
        {jornada.control_horas
          ? 'cada participante lo escanea al llegar y al irse.'
          : 'cada participante lo escanea para registrar su presencia.'}
      </Texto>

      {!qr.disponible ? (
        <Aviso texto="El código solo funciona mientras la jornada está en curso." tipo="info" />
      ) : null}
      {qr.error ? <Aviso texto={qr.error} tipo="error" /> : null}

      <CodigoQR
        codigo={qr.codigo ? CODIGO_QR_DEMO : undefined}
        segundos={qr.segundos}
        vencido={qr.vencido || !qr.disponible}
      />

      {resumen ? (
        <Texto centrado cifras tono="suave" variante="cuerpoSm">
          {resumen.presentes} de {resumen.totalParticipantes} participantes ya registraron su presencia.
        </Texto>
      ) : null}
      <Texto centrado tono="suave" variante="leyenda">
        Vence a los 15 minutos o al terminar la jornada. Regenerarlo invalida el anterior.
      </Texto>
    </Pantalla>
  );
}
