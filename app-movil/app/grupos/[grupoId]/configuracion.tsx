import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { Dialogo } from '@/components/ui/Dialogo';
import { InterruptorFila } from '@/components/ui/InterruptorFila';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { type OpcionSelector, SelectorSegmentado } from '@/components/ui/SelectorSegmentado';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { SalirDelGrupo } from '@/features/grupos/components/SalirDelGrupo';
import { useConfiguracionGrupo } from '@/features/grupos/hooks/useConfiguracionGrupo';
import { useEliminarGrupo } from '@/features/grupos/hooks/useEliminarGrupo';
import type { ModalidadAsistencia, ModoFotos } from '@/types/dominio';

const MODALIDADES: readonly OpcionSelector<ModalidadAsistencia>[] = [
  { valor: 'manual', etiqueta: 'Manual', descripcion: 'El responsable pasa lista: presente, ausente o justificada.' },
  { valor: 'qr', etiqueta: 'Por QR', descripcion: 'Cada participante escanea un código temporal; el responsable puede corregir.' },
];

const MODOS_FOTO: readonly OpcionSelector<ModoFotos>[] = [
  { valor: 'no_permitidas', etiqueta: 'Sin fotografías', descripcion: 'Nadie agrega fotos en las jornadas.' },
  { valor: 'opcionales', etiqueta: 'Opcionales', descripcion: 'Los integrantes pueden agregar fotos como evidencia.' },
  { valor: 'obligatorias', etiqueta: 'Obligatorias', descripcion: 'Se pide al menos una foto por integrante.' },
];

/** 05 · Configuracion del grupo. */
export default function ConfiguracionGrupoScreen() {
  const datos = useConfiguracionGrupo();
  const borrado = useEliminarGrupo(datos.grupoId);
  const { valores } = datos;

  if (!datos.esResponsable || !valores) {
    return (
      <Pantalla onVolver={datos.volver} titulo="Configuración">
        <AvisoSinAcceso texto="Solo un responsable puede cambiar la configuración del grupo." />
      </Pantalla>
    );
  }

  const esQR = valores.modalidad_asistencia === 'qr';

  return (
    <Pantalla
      onVolver={datos.volver}
      titulo="Configuración"
    >
      {datos.fallo ? (
        <Aviso
          accion={
            Object.keys(datos.fallo.cambio).length > 0 ? (
              <Boton onPress={datos.reintentar} tamano="sm" titulo="Reintentar" variante="secundario" />
            ) : undefined
          }
          texto={datos.fallo.mensaje}
          tipo="error"
        />
      ) : null}

      <Seccion titulo="Asistencia">
        <SelectorSegmentado
          accessibilityLabel="Cómo se registra la asistencia"
          onChange={(valor) => datos.cambiar('modalidad_asistencia', valor)}
          opciones={MODALIDADES}
          valor={valores.modalidad_asistencia}
        />
        <Tarjeta>
          <InterruptorFila
            descripcion="Entrada, salida y tiempo reconocido. Funciona en manual y por QR."
            onChange={(valor) => datos.cambiar('control_horas', valor)}
            titulo="Control de horas"
            valor={valores.control_horas}
          />
        </Tarjeta>
      </Seccion>

      <Seccion titulo="Funciones opcionales">
        <Tarjeta>
          <InterruptorFila
            descripcion="Los registros cuentan cuando un responsable los aprueba."
            onChange={(valor) => datos.cambiar('requiere_validacion', valor)}
            titulo="Validación de participación"
            valor={valores.requiere_validacion}
          />
          <InterruptorFila
            deshabilitado={!esQR}
            descripcion={
              esQR
                ? 'Al escanear, el participante debe estar a 100 m o menos del lugar.'
                : 'Disponible cuando la asistencia es por QR.'
            }
            onChange={(valor) => datos.cambiar('gps_habilitado', valor)}
            titulo="Ubicación (solo con QR)"
            valor={esQR && valores.gps_habilitado}
          />
          <InterruptorFila
            descripcion="Avisa cambios de asistencia, horas y solicitudes de revisión."
            onChange={(valor) => datos.cambiar('notificaciones_habilitadas', valor)}
            titulo="Notificaciones"
            valor={valores.notificaciones_habilitadas}
          />
        </Tarjeta>
        <Texto variante="etiqueta">Evidencia fotográfica</Texto>
        <SelectorSegmentado
          accessibilityLabel="Evidencia fotográfica"
          onChange={(valor) => datos.cambiar('modo_fotos', valor)}
          opciones={MODOS_FOTO}
          valor={valores.modo_fotos}
        />
      </Seccion>

      <Texto centrado tono="suave" variante="leyenda">
        Los cambios se guardan al instante y aplican a jornadas nuevas. Los registros anteriores no cambian.
      </Texto>

      <SalirDelGrupo
        hayOtroResponsable={datos.hayOtroResponsable}
        onElegirSucesor={datos.setSucesorId}
        onSalir={datos.pedirSalida}
        otros={datos.otros}
        puedeSalir={datos.puedeSalir}
        sucesorId={datos.sucesorId}
      />

      <Seccion detalle="Se borra para todos sus integrantes. No se puede deshacer." titulo="Eliminar grupo">
        <Boton icono="cancelar" onPress={borrado.pedirEliminacion} titulo="Eliminar grupo" variante="peligro" />
      </Seccion>

      <Dialogo
        acciones={
          <>
            <Boton cargando={borrado.eliminando} onPress={borrado.eliminar} titulo="Sí, eliminar todo" variante="peligro" />
            <Boton onPress={borrado.cancelarEliminacion} titulo="Volver" variante="secundario" />
          </>
        }
        descripcion={
          borrado.error ||
          `Se borrarán «${datos.grupo?.nombre}», sus jornadas, asistencias, fotos y reportes, también del historial de cada participante. No se puede deshacer.`
        }
        onCerrar={borrado.cancelarEliminacion}
        titulo="¿Eliminar el grupo?"
        visible={borrado.confirmando}
      />

      <Dialogo
        acciones={
          <>
            <Boton cargando={datos.saliendo} onPress={datos.salir} titulo="Salir del grupo" variante="peligro" />
            <Boton onPress={datos.cancelarSalida} titulo="Volver" variante="secundario" />
          </>
        }
        descripcion={
          datos.sucesor
            ? `${datos.sucesor.usuario.nombre} quedará como responsable. Tu historial se conserva.`
            : 'Tu historial se conserva. Dejarás de ver las jornadas nuevas de este grupo.'
        }
        onCerrar={datos.cancelarSalida}
        titulo="¿Salir del grupo?"
        visible={datos.confirmarSalida}
      />
    </Pantalla>
  );
}
