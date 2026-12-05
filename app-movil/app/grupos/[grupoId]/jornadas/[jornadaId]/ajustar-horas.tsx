import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { coloresDeEstado, ESTADO_ASISTENCIA } from '@/components/ui/Estado';
import { GaleriaFotos } from '@/components/ui/GaleriaFotos';
import { HoraPickerField } from '@/components/ui/HoraPickerField';
import { InterruptorFila } from '@/components/ui/InterruptorFila';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { SelectorSegmentado } from '@/components/ui/SelectorSegmentado';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { useFichaParticipante } from '@/features/jornadas/hooks/useFichaParticipante';
import { horas } from '@/lib/formato';
import { espaciados } from '@/lib/tema';

const ESTADOS = [
  { valor: 'presente', etiqueta: ESTADO_ASISTENCIA.presente.etiqueta, coloresSeleccion: coloresDeEstado('presente') },
  { valor: 'ausente', etiqueta: ESTADO_ASISTENCIA.ausente.etiqueta, coloresSeleccion: coloresDeEstado('ausente') },
  { valor: 'justificada', etiqueta: ESTADO_ASISTENCIA.justificada.etiqueta, coloresSeleccion: coloresDeEstado('justificada') },
] as const;

/** 10 · Ficha del participante (ruta /ajustar-horas). */
export default function FichaParticipanteScreen() {
  const f = useFichaParticipante();
  const { jornada, participante } = f;

  if (!jornada || !participante || !f.esResponsable) {
    return (
      <Pantalla onVolver={f.volver} titulo="Ficha del participante">
        <AvisoSinAcceso texto="Esta persona ya no participa en el grupo o no tienes permiso para editar su registro." />
      </Pantalla>
    );
  }

  return (
    <Pantalla
      onVolver={f.volver}
      pie={<Boton cargando={f.enviando} deshabilitado={jornada.cancelada} onPress={f.guardar} titulo="Guardar cambios" />}
      titulo="Ficha del participante"
    >
      <Texto tono="suave" variante="cuerpoSm">
        {participante.usuario.nombre} · {jornada.titulo}
        {f.registro?.origen === 'qr' ? ' · registrado por QR' : ''}
      </Texto>
      {f.error ? <Aviso texto={f.error} tipo="error" /> : null}

      <Seccion titulo="Asistencia">
        <Tarjeta>
          <SelectorSegmentado accessibilityLabel="Asistencia" onChange={f.setEstado} opciones={ESTADOS} valor={f.estado} />
        </Tarjeta>
        {f.estado === 'justificada' ? (
          <Tarjeta>
            <CampoTexto
              etiqueta="Motivo de la ausencia"
              onChangeText={f.setMotivoAusencia}
              placeholder="Ej. Cita médica"
              value={f.motivoAusencia}
            />
          </Tarjeta>
        ) : null}
        {f.estado !== 'presente' && f.registro?.hora_entrada ? (
          <Aviso texto="Al guardar como ausencia se quitan las horas registradas." tipo="info" />
        ) : null}
      </Seccion>

      {f.conHoras ? (
        <Seccion titulo="Horas">
          <Tarjeta estilo={estilos.tarjetaHoras}>
            <View style={estilos.fila}>
              <View style={estilos.columna}>
                <HoraPickerField label="Entrada" onChange={f.setEntrada} value={f.entrada} />
              </View>
              <View style={estilos.columna}>
                <HoraPickerField
                  error={f.duracion === null ? 'Debe ser posterior a la entrada.' : undefined}
                  label="Salida"
                  onChange={f.setSalida}
                  value={f.salida}
                />
              </View>
            </View>
            <View style={estilos.duracion}>
              <Texto tono="suave" variante="sobretitulo">
                Duración registrada
              </Texto>
              <Texto cifras variante="metricaSm">
                {f.duracion === null ? '—' : horas(f.duracion)}
              </Texto>
            </View>
            <Texto variante="etiqueta">Tiempo reconocido</Texto>
            <View style={estilos.fila}>
              <View style={estilos.columna}>
                <CampoTexto etiqueta="Horas" keyboardType="number-pad" onChangeText={f.setHorasReconocidas} placeholder="0" value={f.horasReconocidas} />
              </View>
              <View style={estilos.columna}>
                <CampoTexto etiqueta="Minutos" keyboardType="number-pad" onChangeText={f.setMinutosReconocidos} placeholder="0" value={f.minutosReconocidos} />
              </View>
            </View>
            <Texto tono="suave" variante="leyenda">
              Déjalo vacío para reconocer toda la duración registrada.
            </Texto>
            <CampoTexto
              etiqueta={f.exigeMotivoAjuste ? 'Motivo del ajuste' : 'Motivo del ajuste (opcional)'}
              multilinea
              onChangeText={f.setMotivoAjuste}
              placeholder="Ej. Salida anticipada"
              value={f.motivoAjuste}
            />
            <Texto tono="suave" variante="leyenda">
              Si reconoces menos tiempo del registrado, el motivo es obligatorio y {participante.usuario.nombre} lo verá en
              su historial.
            </Texto>
          </Tarjeta>
        </Seccion>
      ) : null}

      {f.sinFotoObligatoria ? (
        <Aviso
          texto={
            f.puedeAprobar
              ? 'No ha subido la foto obligatoria. Si apruebas aquí, queda como excepción tuya.'
              : 'No ha subido la foto obligatoria.'
          }
          tipo="info"
        />
      ) : null}

      {f.puedeAprobar ? (
        <Tarjeta>
          <InterruptorFila
            descripcion="El tiempo se suma a los totales al aprobar."
            onChange={f.setAprobar}
            titulo="Aprobar participación"
            valor={f.aprobar}
          />
        </Tarjeta>
      ) : null}

      {f.fotos.length > 0 ? (
        <Seccion detalle="Puedes retirar una foto no autorizada sin borrar la asistencia." titulo="Evidencias">
          <GaleriaFotos esResponsable fotos={f.fotos} onRetirarFoto={f.retirar} puedeAgregar={false} />
        </Seccion>
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  fila: {
    flexDirection: 'row',
    gap: espaciados.sm,
  },
  columna: {
    flex: 1,
  },
  // Todo el bloque de horas vive en una sola tarjeta: los campos separados por la misma gap.
  tarjetaHoras: {
    gap: espaciados.md,
  },
  duracion: {
    gap: espaciados.xs,
  },
});
