import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { AvisoConsulta } from '@/components/ui/EstadoConsulta';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { GaleriaFotos } from '@/components/ui/GaleriaFotos';
import { HojaAcciones } from '@/components/ui/HojaAcciones';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { AvisoPermisoFoto } from '@/features/jornadas/components/AvisoPermisoFoto';
import { VistaFoto } from '@/features/jornadas/components/VistaFoto';
import { useEvidencias } from '@/features/jornadas/hooks/useEvidencias';
import { formatearFecha } from '@/lib/fecha';
import { etiquetaOrigenFoto, horaCorta } from '@/lib/formato';
import { espaciados } from '@/lib/tema';

/**
 * 21 · Evidencia fotografica, 21a · Confirmar fotografia y 21b · Evidencia guardada.
 * Responsable: consulta origen y retira fotos sin borrar asistencias (HU10 CA04).
 */
export default function EvidenciasScreen() {
  const e = useEvidencias();
  const { jornada } = e;
  const [pruebasAbiertas, setPruebasAbiertas] = useState(false);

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
        <AvisoPermisoFoto
          obligatoria={e.esObligatoria}
          onNoPermitir={e.noPermitir}
          onPermitir={e.permitir}
        />
      </Pantalla>
    );
  }

  if (e.fase === 'confirmar' && e.vistaPrevia) {
    return (
      <Pantalla
        onVolver={e.cancelarCaptura}
        pie={
          <>
            <Boton cargando={e.guardando} onPress={e.guardar} titulo="Guardar evidencia" />
            <Boton deshabilitado={e.guardando} onPress={e.cancelarCaptura} titulo="Cancelar" variante="secundario" />
          </>
        }
        titulo="Confirmar fotografía"
      >
        <VistaFoto descripcion="Vista previa de la fotografía" uri={e.vistaPrevia.uri} />
        <Texto tono="suave" variante="etiqueta">
          {etiquetaOrigenFoto(e.vistaPrevia.origen)}
        </Texto>
        <Texto tono="suave" variante="cuerpoSm">
          Revisa la fotografía antes de guardarla. Evita rostros o datos de personas que no lo autorizaron.
        </Texto>
        {e.error ? <Aviso texto={e.error.texto} tipo="error" /> : null}
      </Pantalla>
    );
  }

  if (e.fase === 'guardada' && e.guardada) {
    return (
      <Pantalla
        onVolver={e.volver}
        pie={<Boton onPress={e.volver} titulo="Volver a la jornada" />}
        titulo="Evidencia guardada"
      >
        <Tarjeta tinte="mint">
          <Texto tono="exito" variante="etiqueta">
            Fotografía guardada
          </Texto>
          {e.fotos.length > 0 ? (
            <Texto variante="cuerpoSm">
              {e.fotos.length === 1 ? '1 fotografía adjunta' : `${e.fotos.length} fotografías adjuntas`}
            </Texto>
          ) : null}
        </Tarjeta>
        <VistaFoto descripcion="Fotografía guardada" uri={e.guardada.uri} />
        <Texto cifras tono="suave" variante="leyenda">
          {formatearFecha(e.guardada.creadoEn, { day: 'numeric', month: 'short' })} ·{' '}
          {horaCorta(e.guardada.creadoEn)} · {etiquetaOrigenFoto(e.guardada.origen)}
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
            <Boton
              cargando={e.ocupado === 'camara'}
              deshabilitado={e.ocupado !== null}
              icono="camara"
              onPress={e.tomarFotografia}
              titulo="Tomar foto"
            />
            <Boton
              cargando={e.ocupado === 'galeria'}
              deshabilitado={e.ocupado !== null}
              icono="imagen"
              onPress={e.elegirDeGaleria}
              titulo="Elegir de galería"
              variante="secundario"
            />
            {__DEV__ ? (
              <Boton
                onPress={() => setPruebasAbiertas(true)}
                tamano="sm"
                titulo="Casos de prueba"
                variante="fantasma"
              />
            ) : null}
          </>
        ) : undefined
      }
      titulo="Evidencia fotográfica"
    >
      <Texto tono="suave" variante="cuerpoSm">
        {jornada.titulo} · {e.esObligatoria ? 'Se pide al menos una fotografía' : 'Opcional'}
      </Texto>
      {e.motivoBloqueo && !e.esResponsable ? <Aviso texto={e.motivoBloqueo} tipo="info" /> : null}
      {e.puedeAgregar && e.esObligatoria && e.fotos.length === 0 && !e.error ? (
        <Aviso texto="Esta jornada pide al menos una fotografía como respaldo de tu asistencia." tipo="info" />
      ) : null}
      {e.error ? (
        <Aviso
          accion={
            <View style={estilos.accionesError}>
              {e.error.requiereAjustes ? (
                <Boton
                  onPress={e.permiso.abrirAjustes}
                  tamano="sm"
                  titulo="Abrir ajustes"
                  variante="secundario"
                />
              ) : null}
              <Boton
                onPress={e.reintentarError}
                tamano="sm"
                titulo="Reintentar"
                variante="secundario"
              />
            </View>
          }
          texto={e.error.texto}
          tipo={e.error.tipo}
        />
      ) : null}

      {e.retirando ? (
        <View accessibilityLiveRegion="polite">
          <Aviso texto="Retirando fotografías y actualizando la galería…" tipo="info" />
        </View>
      ) : null}
      <AvisoConsulta consulta={e.consulta} />
      {e.consulta.data === undefined ? (
        e.consulta.isLoading ? <ActivityIndicator accessibilityLabel="Cargando" /> : null
      ) : e.fotos.length === 0 ? (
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
          onEliminarFotos={e.puedeEliminar ? e.retirarVarias : undefined}
          onRetirarFoto={e.puedeEliminar ? e.retirar : undefined}
          puedeAgregar={false}
          puedeEliminar={e.puedeEliminar}
        />
      )}

      {__DEV__ ? (
        <HojaAcciones
          acciones={[
            {
              etiqueta: 'Simular sin permiso de cámara',
              icono: 'camara',
              onPress: e.simularSinPermisoCamara,
            },
            {
              etiqueta: 'Simular permiso bloqueado (Ajustes)',
              icono: 'ajustes',
              onPress: e.simularPermisoBloqueado,
            },
            {
              etiqueta: 'Simular error al abrir cámara',
              icono: 'alerta',
              onPress: () => e.simularErrorCaptura('camara'),
            },
            {
              etiqueta: 'Simular error al abrir galería',
              icono: 'imagen',
              onPress: () => e.simularErrorCaptura('galeria'),
            },
          ]}
          onCerrar={() => setPruebasAbiertas(false)}
          visible={pruebasAbiertas}
        />
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  accionesError: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciados.sm,
  },
});
