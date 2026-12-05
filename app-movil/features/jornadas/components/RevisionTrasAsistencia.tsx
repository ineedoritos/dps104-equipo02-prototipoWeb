import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { Dialogo } from '@/components/ui/Dialogo';
import { EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { useRevisionTrasAsistencia } from '@/features/jornadas/hooks/useRevisionTrasAsistencia';

/** Permite responder la solicitud sin volver a abrir el dialogo de revisiones. */
export function RevisionTrasAsistencia({ alTerminar }: { alTerminar: () => void }) {
  const r = useRevisionTrasAsistencia(alTerminar);
  const { solicitud, decision } = r;

  return (
    <>
      <EstadoConsulta consulta={r.consulta}>
        {() => !solicitud || solicitud.estado !== 'pendiente' || r.cancelada ? (
          <Aviso texto="Esta solicitud ya no está disponible para resolver. Vuelve a solicitudes para consultar su estado." tipo="info" />
        ) : (
          <Tarjeta>
            <Texto variante="subencabezado">Responder solicitud de {solicitud.nombre}</Texto>
            <Texto variante="cuerpoSm">{solicitud.motivo_solicitud}</Texto>
            <CampoTexto
              error={decision.error || undefined}
              etiqueta="Motivo de resolución"
              maxLength={500}
              multilinea
              onChangeText={decision.cambiarMotivo}
              placeholder="Ej. Se corrigió la hora de salida."
              value={decision.motivo}
            />
            {!r.puedeResolver ? (
              <Texto tono="suave" variante="leyenda">
                Para resolver, primero corrige la asistencia de esta persona. También puedes rechazar la solicitud con un motivo.
              </Texto>
            ) : null}
            <Boton cargando={decision.resolviendo} deshabilitado={!r.puedeResolver} onPress={() => decision.resolver('resuelta')} titulo="Resolver solicitud" />
            <Boton deshabilitado={decision.resolviendo} onPress={() => r.setConfirmarRechazo(true)} titulo="Rechazar solicitud" variante="peligro" />
          </Tarjeta>
        )}
      </EstadoConsulta>
      <Boton
        deshabilitado={decision.resolviendo}
        onPress={alTerminar}
        titulo={solicitud?.estado === 'pendiente' ? 'Dejar pendiente' : 'Volver a solicitudes'}
        variante="secundario"
      />
      <Dialogo
        acciones={
          <>
            <Boton cargando={decision.resolviendo} onPress={() => decision.resolver('rechazada')} titulo="Confirmar rechazo" variante="peligro" />
            <Boton deshabilitado={decision.resolviendo} onPress={() => r.setConfirmarRechazo(false)} titulo="Volver" variante="secundario" />
          </>
        }
        descripcion="La asistencia ya guardada no se deshará. La persona verá el motivo de tu decisión."
        onCerrar={() => {
          if (!decision.resolviendo) r.setConfirmarRechazo(false);
        }}
        titulo="¿Rechazar la solicitud?"
        visible={r.confirmarRechazo}
      >
        {decision.error ? <Aviso texto={decision.error} tipo="error" /> : null}
      </Dialogo>
    </>
  );
}
