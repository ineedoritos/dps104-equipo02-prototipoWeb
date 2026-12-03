import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { Pantalla } from '@/components/ui/Pantalla';
import { Segmentado } from '@/components/ui/Segmentado';
import { Texto } from '@/components/ui/Texto';
import { CodigoQR } from '@/features/jornadas/components/CodigoQR';
import { useCodigoQR } from '@/features/jornadas/hooks/useCodigoQR';
import { VIGENCIAS_MINUTOS, type VigenciaMinutos } from '@/lib/servicios/qr';

const OPCIONES_VIGENCIA = VIGENCIAS_MINUTOS.map((minutos) => ({
  valor: String(minutos),
  etiqueta: `${minutos} min`,
}));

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
          <Boton cargando={qr.generando} deshabilitado={!qr.disponible} onPress={qr.regenerar} titulo="Regenerar QR" />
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

      {qr.disponible ? (
        <Segmentado
          accessibilityLabel="Duración del código"
          onChange={(valor) => qr.elegirVigencia(Number(valor) as VigenciaMinutos)}
          opciones={OPCIONES_VIGENCIA}
          valor={String(qr.minutos)}
        />
      ) : null}

      <CodigoQR
        codigo={qr.codigo?.codigo_hash}
        segundos={qr.segundos}
        vencido={qr.vencido || !qr.disponible}
      />

      {resumen ? (
        <Texto centrado cifras tono="suave" variante="cuerpoSm">
          {resumen.presentes} de {resumen.totalParticipantes} participantes ya registraron su presencia.
        </Texto>
      ) : null}
      <Texto centrado tono="suave" variante="leyenda">
        El código vence solo o al terminar la jornada. Cambiar la duración o regenerarlo invalida el anterior.
      </Texto>
    </Pantalla>
  );
}
