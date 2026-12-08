import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { HojaAcciones } from '@/components/ui/HojaAcciones';
import { HoraPickerField } from '@/components/ui/HoraPickerField';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { describirConfiguracion } from '@/features/grupos/components/EncabezadoGrupo';
import { UbicacionJornada } from '@/features/jornadas/components/UbicacionJornada';
import { useFormularioJornada } from '@/features/jornadas/hooks/useFormularioJornada';
import { fechaEnZona } from '@/lib/fecha';
import { espaciados } from '@/lib/tema';

/** 07 · Crear / editar jornada y 07a · Ubicacion de jornada. */
export default function FormularioJornadaScreen() {
  const f = useFormularioJornada();
  const [casosAbiertos, setCasosAbiertos] = useState(false);
  const titulo = f.esEdicion ? 'Editar jornada' : 'Nueva jornada';

  if (!f.grupo || !f.esResponsable || f.jornadaInvalida) {
    return (
      <Pantalla onVolver={f.volver} titulo={titulo}>
        <AvisoSinAcceso texto="Solo un responsable puede crear o editar las jornadas de este grupo." />
      </Pantalla>
    );
  }

  return (
    <Pantalla
      onVolver={f.volver}
      pie={<Boton cargando={f.enviando} onPress={f.guardar} titulo={f.esEdicion ? 'Guardar cambios' : 'Guardar jornada'} />}
      titulo={titulo}
    >
      <Texto tono="suave" variante="cuerpoSm">
        Usa la configuración actual del grupo: {describirConfiguracion(f.grupo).toLowerCase()}.
      </Texto>
      {f.horarioFijo ? (
        <Aviso texto="Ya hay registros en esta jornada; el horario quedó fijo." tipo="info" />
      ) : null}
      {f.errorGeneral ? <Aviso texto={f.errorGeneral} tipo="error" /> : null}

      <Tarjeta estilo={estilos.tarjeta}>
        <CampoTexto
          error={f.errores.titulo}
          etiqueta="Título"
          onChangeText={f.setTitulo}
          placeholder="Ej. Entrenamiento"
          value={f.titulo}
        />
        <CampoTexto
          error={f.errores.descripcion}
          etiqueta="Descripción"
          multilinea
          onChangeText={f.setDescripcion}
          placeholder="Actividad del grupo"
          value={f.descripcion}
        />

        <View style={estilos.cabeceraFecha}>
          <Texto variante="subencabezado">Fecha y horario</Texto>
          <Texto tono="suave" variante="leyenda">
            Una jornada dura un solo día.
          </Texto>
        </View>
        <View pointerEvents={f.horarioFijo ? 'none' : 'auto'} style={[estilos.horario, f.horarioFijo && estilos.fijo]}>
          <DatePickerField
            error={f.errores.fecha}
            label="Fecha"
            minDate={f.esEdicion ? undefined : fechaEnZona()}
            onChange={f.setFecha}
            value={f.fecha}
          />
          <View style={estilos.fila}>
            <View style={estilos.columna}>
              <HoraPickerField deshabilitado={f.horarioFijo} label="Inicio" onChange={f.setHoraInicio} value={f.horaInicio} />
            </View>
            <View style={estilos.columna}>
              <HoraPickerField
                deshabilitado={f.horarioFijo}
                error={f.errorHorario}
                label="Fin"
                onChange={f.setHoraFin}
                value={f.horaFin}
              />
            </View>
          </View>
        </View>
      </Tarjeta>

      {f.usaUbicacion ? (
        <Seccion titulo="Ubicación de jornada">
          <UbicacionJornada
            buscandoLugares={f.buscandoLugares}
            capturando={f.capturando}
            consultaLugar={f.consultaLugar}
            error={f.errorUbicacion}
            errorBusquedaLugar={f.errorBusquedaLugar}
            errorFormulario={f.errores.ubicacion}
            onAbrirAjustes={f.abrirAjustesUbicacion}
            onCambiarConsultaLugar={f.setConsultaLugar}
            onCapturar={() => f.capturarUbicacion()}
            onCasosPrueba={__DEV__ ? () => setCasosAbiertos(true) : undefined}
            onSeleccionarLugar={f.seleccionarLugar}
            radioMetros={f.grupo.radio_metros}
            sinPermiso={f.sinPermisoUbicacion}
            sinResultadosLugar={f.sinResultadosLugar}
            sugerenciasLugar={f.sugerenciasLugar}
            ubicacion={f.ubicacion}
          />
        </Seccion>
      ) : null}

      {__DEV__ ? (
        <HojaAcciones
          acciones={[
            { etiqueta: 'Ubicación precisa (12 m)', icono: 'lugar', onPress: () => f.capturarUbicacion('dentro_radio') },
            { etiqueta: 'Señal débil (120 m)', icono: 'alerta', onPress: () => f.capturarUbicacion('poca_precision') },
            { etiqueta: 'Sin señal GPS (tiempo agotado)', icono: 'reloj', peligro: true, onPress: () => f.capturarUbicacion('sin_senal') },
            { etiqueta: 'Permiso de ubicación negado', icono: 'alerta', peligro: true, onPress: () => f.capturarUbicacion('sin_permiso') },
          ]}
          onCerrar={() => setCasosAbiertos(false)}
          visible={casosAbiertos}
        />
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  // Todo el formulario vive en una sola tarjeta: datos, fecha y horario.
  tarjeta: {
    gap: espaciados.md,
  },
  cabeceraFecha: {
    gap: espaciados.xs,
  },
  horario: {
    gap: espaciados.md,
  },
  fijo: {
    opacity: 0.42,
  },
  fila: {
    flexDirection: 'row',
    gap: espaciados.sm,
  },
  columna: {
    flex: 1,
  },
});
