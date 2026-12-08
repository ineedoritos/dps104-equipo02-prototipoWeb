import * as Clipboard from 'expo-clipboard';
import { useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { Icono } from '@/components/ui/Icono';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import type { UbicacionReferencia } from '@/features/jornadas/hooks/useFormularioJornada';
import { horaCorta } from '@/lib/formato';
import type { SugerenciaLugar } from '@/lib/lugares';
import { espaciados, forma, radios } from '@/lib/tema';

export interface UbicacionJornadaProps {
  ubicacion: UbicacionReferencia | null;
  capturando: boolean;
  error: string;
  sinPermiso?: boolean;
  errorFormulario?: string;
  consultaLugar: string;
  onCambiarConsultaLugar: (texto: string) => void;
  buscandoLugares: boolean;
  sugerenciasLugar: SugerenciaLugar[];
  errorBusquedaLugar: string;
  sinResultadosLugar: boolean;
  onSeleccionarLugar: (sugerencia: SugerenciaLugar) => void;
  onCapturar: () => void;
  onAbrirAjustes?: () => void;
  radioMetros?: number;
  /** Solo en desarrollo: elegir el caso de prueba. */
  onCasosPrueba?: () => void;
}

/**
 * 07a · Ubicacion de jornada: busqueda por texto (Photon, El Salvador) o GPS
 * puntual de referencia (HU11 CA01). No se muestran mapas ni se guarda la
 * ubicacion fuera de este momento (CA04).
 */
export function UbicacionJornada(props: UbicacionJornadaProps) {
  const { ubicacion } = props;
  const [copiado, setCopiado] = useState(false);
  const esAproximada = ubicacion?.origen === 'busqueda';
  const senalDebil = ubicacion?.origen === 'gps' && ubicacion.precision != null && ubicacion.precision > 50;

  const copiarCoordenadas = async () => {
    if (!ubicacion) return;
    const texto = `${ubicacion.latitud.toFixed(7)}, ${ubicacion.longitud.toFixed(7)}`;
    await Clipboard.setStringAsync(texto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  return (
    <>
      <Texto tono="suave" variante="cuerpoSm">
        Los participantes deben estar a {props.radioMetros ?? 100} m o menos de este punto al escanear el QR.
      </Texto>

      <Tarjeta>
        <CampoTexto
          etiqueta="Buscar lugar en El Salvador"
          onChangeText={props.onCambiarConsultaLugar}
          placeholder="Ej. Universidad Don Bosco, FUSALMO"
          value={props.consultaLugar}
        />
      </Tarjeta>

      {props.buscandoLugares ? (
        <View style={estilos.estadoBusqueda}>
          <ActivityIndicator color={forma.muted} size="small" />
          <Texto tono="suave" variante="leyenda">
            Buscando lugares...
          </Texto>
        </View>
      ) : null}

      {props.errorBusquedaLugar ? <Aviso texto={props.errorBusquedaLugar} tipo="error" /> : null}

      {props.sinResultadosLugar ? (
        <Aviso
          texto="No encontramos ese lugar. Prueba con el nombre completo, por ejemplo Universidad Don Bosco."
          tipo="info"
        />
      ) : null}

      {props.sugerenciasLugar.length > 0 ? (
        <View style={estilos.listaSugerencias}>
          {props.sugerenciasLugar.map((sugerencia) => (
            <Pressable
              accessibilityRole="button"
              key={sugerencia.id}
              onPress={() => props.onSeleccionarLugar(sugerencia)}
              style={({ pressed }) => [estilos.sugerencia, pressed && estilos.sugerenciaPresionada]}
            >
              <Icono color={forma.muted} nombre="lugar" tamano={18} />
              <View style={estilos.textoSugerencia}>
                <Texto variante="cuerpoSm">{sugerencia.nombre}</Texto>
                {sugerencia.detalle ? (
                  <Texto tono="suave" variante="leyenda">
                    {sugerencia.detalle}
                  </Texto>
                ) : null}
              </View>
            </Pressable>
          ))}
          <Texto tono="suave" variante="leyenda">
            Datos © OpenStreetMap
          </Texto>
        </View>
      ) : null}

      {ubicacion ? (
        <Tarjeta tinte="mint">
          <Texto tono="exito" variante="etiqueta">
            {esAproximada ? 'Lugar seleccionado' : 'Ubicación obtenida'}
          </Texto>
          {ubicacion.lugar ? <Texto variante="cuerpo">{ubicacion.lugar}</Texto> : null}
          <Pressable
            accessibilityLabel="Copiar coordenadas"
            accessibilityRole="button"
            onPress={() => void copiarCoordenadas()}
            style={({ pressed }) => [estilos.filaCoordenadas, pressed && estilos.sugerenciaPresionada]}
          >
            <Texto cifras tono="suave" variante="leyenda">
              Coordenadas: {ubicacion.latitud.toFixed(7)}, {ubicacion.longitud.toFixed(7)}
            </Texto>
            <Texto tono={copiado ? 'exito' : 'suave'} variante="leyenda">
              {copiado ? '· Copiado' : '· Copiar'}
            </Texto>
          </Pressable>
          <Texto cifras variante="cuerpoSm">
            {ubicacion.precision != null ? `Precisión: ${ubicacion.precision} m · ` : ''}
            Registrada a las {horaCorta(ubicacion.capturadaEn)}
          </Texto>
        </Tarjeta>
      ) : null}

      {esAproximada ? (
        <Aviso
          texto="Ubicación aproximada. Cuando inicie la jornada, confírmala en el lugar."
          tipo="info"
        />
      ) : null}

      {senalDebil ? (
        <Aviso
          texto={`La señal es débil (precisión de ${ubicacion.precision} m). Acércate a un lugar abierto y vuelve a capturar.`}
          tipo="info"
        />
      ) : null}

      {props.error ? (
        <Aviso
          accion={
            props.sinPermiso && props.onAbrirAjustes ? (
              <Boton onPress={props.onAbrirAjustes} tamano="sm" titulo="Abrir ajustes" variante="secundario" />
            ) : undefined
          }
          texto={props.error}
          tipo="error"
        />
      ) : null}

      <Boton
        cargando={props.capturando}
        icono="lugar"
        onPress={props.onCapturar}
        titulo={
          props.error
            ? 'Reintentar'
            : ubicacion?.origen === 'gps'
              ? 'Volver a capturar'
              : 'Usar mi ubicación actual'
        }
        variante="secundario"
      />
      {props.errorFormulario ? (
        <Texto accessibilityLiveRegion="polite" tono="error" variante="leyenda">
          {props.errorFormulario}
        </Texto>
      ) : null}
      {props.onCasosPrueba ? (
        <Boton onPress={props.onCasosPrueba} tamano="sm" titulo="Más casos de prueba" variante="fantasma" />
      ) : null}
    </>
  );
}

const estilos = StyleSheet.create({
  estadoBusqueda: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.xs,
  },
  listaSugerencias: {
    gap: espaciados.xs,
  },
  sugerencia: {
    alignItems: 'center',
    backgroundColor: forma.fill,
    borderRadius: radios.md,
    flexDirection: 'row',
    gap: espaciados.sm,
    minHeight: 48,
    paddingHorizontal: espaciados.md,
    paddingVertical: espaciados.sm,
  },
  sugerenciaPresionada: {
    backgroundColor: forma.fillHover,
  },
  textoSugerencia: {
    flex: 1,
    gap: 2,
  },
  filaCoordenadas: {
    alignItems: 'center',
    borderRadius: radios.sm,
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciados.xs,
    paddingVertical: 2,
  },
});
