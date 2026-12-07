import { useRef } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { CampoTexto, type CampoTextoRef } from '@/components/ui/CampoTexto';
import { ESTADO_ASISTENCIA, coloresDeEstado } from '@/components/ui/Estado';
import { Icono } from '@/components/ui/Icono';
import { Texto } from '@/components/ui/Texto';
import { horaCorta } from '@/lib/formato';
import { hapticaSeleccion } from '@/lib/haptica';
import { espaciados, forma, fuentes, radios, tamanos, tipografia } from '@/lib/tema';
import type { Asistencia, EstadoAsistencia, Jornada } from '@/types/dominio';

const OPCIONES: Array<{ codigo: string; estado: EstadoAsistencia }> = [
  { codigo: 'P', estado: 'presente' },
  { codigo: 'A', estado: 'ausente' },
  { codigo: 'J', estado: 'justificada' },
];

export interface AsistenciaItemProps {
  nombre: string;
  jornada: Jornada;
  estado: EstadoAsistencia | null;
  motivo: string;
  registro?: Asistencia;
  /** No subio la foto obligatoria de la jornada. */
  faltaFoto: boolean;
  deshabilitado: boolean;
  onEstado: (estado: EstadoAsistencia) => void;
  onMotivo: (motivo: string) => void;
  onAbrirFicha: () => void;
}

function resumen({ jornada, estado, registro, faltaFoto }: AsistenciaItemProps): string {
  if (!estado) return 'Sin registrar';
  const partes: string[] = [ESTADO_ASISTENCIA[estado].etiqueta];
  if (faltaFoto && estado === 'presente') partes.push('Falta foto');
  if (estado === 'presente' && jornada.control_horas && registro?.hora_entrada) {
    partes.push(`${horaCorta(registro.hora_entrada)} – ${registro.hora_salida ? horaCorta(registro.hora_salida) : 'sin salida'}`);
  }
  if (jornada.requiere_validacion && registro) {
    partes.push(registro.estado_validacion === 'aprobado' ? 'Aprobado' : 'Pendiente');
  }
  return partes.join(' · ');
}

/**
 * AsistenciaItem: marca rapida P/A/J y acceso a la ficha. La seleccion se
 * comunica con letra, relleno y estado accesible, no solo con color.
 */
export function AsistenciaItem(props: AsistenciaItemProps) {
  const { nombre, estado } = props;
  // Se marca al tocar "J" y se consume cuando el campo de motivo aparece. Es un
  // ref (no estado) porque no debe provocar otro render ni reenfocar despues.
  const enfocarMotivo = useRef(false);
  const texto = resumen(props);

  /**
   * Callback ref: corre justo cuando el campo se monta. `autoFocus` no basta en
   * Android dentro de una FlatList, asi que se enfoca a mano un frame despues,
   * cuando el campo ya esta en pantalla y el teclado puede abrirse.
   */
  const alMontarMotivo = (campo: CampoTextoRef | null) => {
    if (!campo || !enfocarMotivo.current) return;
    enfocarMotivo.current = false;
    requestAnimationFrame(() => campo.focus());
  };
  return (
    <View style={estilos.tarjeta}>
      <View style={estilos.fila}>
        <Pressable
          accessibilityHint="Abre la ficha con horas y validación"
          accessibilityLabel={`${nombre}. ${texto}`}
          accessibilityRole="button"
          onPress={props.onAbrirFicha}
          style={estilos.persona}
        >
          <Texto numberOfLines={1} variante="etiqueta">
            {nombre}
          </Texto>
          <View style={estilos.resumen}>
            <Texto cifras estilo={estilos.flex} numberOfLines={1} tono="suave" variante="leyenda">
              {texto}
            </Texto>
            <Icono color={forma.muted} nombre="avanzar" tamano={16} />
          </View>
        </Pressable>

        <View accessibilityLabel={`Asistencia de ${nombre}`} accessibilityRole="radiogroup" style={estilos.opciones}>
          {OPCIONES.map((opcion) => {
            const activa = estado === opcion.estado;
            const colores = coloresDeEstado(ESTADO_ASISTENCIA[opcion.estado].tono);
            return (
              <Pressable
                accessibilityLabel={`${ESTADO_ASISTENCIA[opcion.estado].etiqueta} para ${nombre}`}
                accessibilityRole="radio"
                accessibilityState={{ checked: activa, disabled: props.deshabilitado }}
                disabled={props.deshabilitado}
                hitSlop={4}
                key={opcion.codigo}
                onPress={() => {
                  hapticaSeleccion();
                  // Solo al pasar a "justificada": el motivo es obligatorio, se escribe enseguida.
                  enfocarMotivo.current = opcion.estado === 'justificada' && !activa;
                  props.onEstado(opcion.estado);
                }}
                style={[estilos.opcion, activa && { backgroundColor: colores.fondo }]}
              >
                <Text style={[estilos.letra, activa && { color: colores.texto, fontFamily: fuentes.negrita }]}>
                  {opcion.codigo}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {estado === 'justificada' ? (
        <CampoTexto
          ref={alMontarMotivo}
          etiqueta="Motivo de la ausencia (obligatorio)"
          onChangeText={props.onMotivo}
          placeholder="Ej. Cita médica"
          value={props.motivo}
        />
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: forma.paper,
    borderRadius: radios.tarjeta,
    gap: espaciados.md,
    padding: espaciados.md,
  },
  fila: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.sm,
  },
  persona: {
    flex: 1,
    gap: 2,
    justifyContent: 'center',
    minHeight: tamanos.toque,
    paddingLeft: espaciados.xs,
  },
  resumen: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.xs,
  },
  flex: {
    flexShrink: 1,
  },
  opciones: {
    flexDirection: 'row',
    gap: espaciados.xs,
  },
  opcion: {
    alignItems: 'center',
    backgroundColor: forma.fill,
    borderRadius: radios.pill,
    height: tamanos.controlCompacto,
    justifyContent: 'center',
    width: tamanos.controlCompacto,
  },
  letra: {
    color: forma.muted,
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.cuerpoSm,
  },
});
