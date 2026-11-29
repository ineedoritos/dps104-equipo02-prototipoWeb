import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { GaleriaFotos } from '@/components/ui/GaleriaFotos';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { AvisoPermisoFoto } from '@/features/jornadas/components/AvisoPermisoFoto';
import { VistaFoto } from '@/features/jornadas/components/VistaFoto';
import { useEvidencias } from '@/features/jornadas/hooks/useEvidencias';
import { formatearFecha } from '@/lib/fecha';
import { horaCorta } from '@/lib/formato';

/**
 * 21 · Evidencia fotografica, 21a · Confirmar fotografia y 21b · Evidencia guardada.
 * Responsable: consulta y retira fotos sin borrar asistencias (HU10 CA04).
 */
export default function EvidenciasScreen() {
  const e = useEvidencias();
  const { jornada } = e;

  if (!jornada || !e.rol) {
    return (
      <Pantalla onVolver={e.volver} titulo="Evidencias">
        <AvisoSinAcceso texto="Estas fotografías no están disponibles." />
      </Pantalla>
    );
  }

  if (e.fase === 'permiso') {
    return (
      <Pantalla onVolver={e.verGaleria} titulo="Permiso de cámara">
        <AvisoPermisoFoto onNoPermitir={e.noPermitir} onPermitir={e.permitir} />
      </Pantalla>
    );
  }

  if (e.fase === 'confirmar' && e.vistaPrevia) {
    return (
      <Pantalla
        onVolver={e.cancelarCaptura}
        pie={
          <>
            <Boton onPress={e.guardar} titulo="Guardar evidencia" />
            <Boton onPress={e.cancelarCaptura} titulo="Cancelar" variante="secundario" />
          </>
        }
        titulo="Confirmar fotografía"
      >
        <VistaFoto descripcion="Vista previa de la fotografía" ruta={e.vistaPrevia} />
        <Texto tono="suave" variante="cuerpoSm">
          Revisa la fotografía antes de guardarla. Evita rostros o datos de personas que no lo autorizaron.
        </Texto>
        {e.error ? <Aviso texto={e.error} tipo="error" /> : null}
      </Pantalla>
    );
  }

  if (e.fase === 'guardada' && e.guardada) {
    return (
      <Pantalla onVolver={e.volver} pie={<Boton onPress={e.volver} titulo="Volver a la jornada" />} titulo="Evidencia guardada">
        <Tarjeta tinte="mint">
          <Texto tono="exito" variante="etiqueta">
            Fotografía guardada
          </Texto>
          <Texto variante="cuerpoSm">{e.fotos.length === 1 ? '1 fotografía adjunta' : `${e.fotos.length} fotografías adjuntas`}</Texto>
        </Tarjeta>
        <VistaFoto descripcion="Fotografía guardada" ruta={e.guardada.ruta_storage} />
        <Texto cifras tono="suave" variante="leyenda">
          {formatearFecha(e.guardada.creado_en, { day: 'numeric', month: 'short' })} · {horaCorta(e.guardada.creado_en)}
        </Texto>
        <Boton onPress={e.verGaleria} titulo="Ver todas mis fotografías" variante="secundario" />
      </Pantalla>
    );
  }

  return (
    <Pantalla
      onVolver={e.volver}
      pie={
        e.puedeAgregar ? (
          <>
            <Boton icono="camara" onPress={e.tomarFotografia} titulo="Tomar fotografía" />
            <Boton onPress={e.volver} titulo="Volver a la jornada" variante="secundario" />
          </>
        ) : undefined
      }
      titulo="Evidencia fotográfica"
    >
      <Texto tono="suave" variante="cuerpoSm">
        {jornada.titulo} · {jornada.modo_fotos === 'obligatorias' ? 'Se pide al menos una fotografía' : 'Opcional'}
      </Texto>
      {e.motivoBloqueo && !e.esResponsable ? <Aviso texto={e.motivoBloqueo} tipo="info" /> : null}
      {e.error ? <Aviso texto={e.error} tipo="info" /> : null}

      {e.fotos.length === 0 ? (
        <EstadoVacio
          descripcion={
            e.esResponsable
              ? 'Cuando los participantes agreguen fotografías, aparecerán aquí.'
              : 'Agrega una fotografía de la actividad como respaldo de tu participación.'
          }
          icono="imagen"
          titulo="Sin fotografías"
        />
      ) : (
        <GaleriaFotos
          esResponsable={e.esResponsable}
          fotos={e.fotos}
          onRetirarFoto={e.esResponsable ? e.retirar : undefined}
          puedeAgregar={false}
        />
      )}
    </Pantalla>
  );
}
