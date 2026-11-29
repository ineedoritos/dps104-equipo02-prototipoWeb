import { useState } from 'react';
import { Image, type LayoutChangeEvent, StyleSheet, View } from 'react-native';
import Svg, { Circle, Line } from 'react-native-svg';

import { Texto } from '@/components/ui/Texto';
import { espaciados, forma, radios } from '@/lib/tema';

export interface VistaMapaRadioProps {
  latitud: number;
  longitud: number;
  radioMetros: number;
}

const ALTO_MAPA = 196;
const TAMANO_MOSAICO = 256;
const CIRCUNFERENCIA_ECUADOR_M = 156543.03392;
const DESPLAZAMIENTOS = [-1, 0, 1] as const;
const CABECERAS_OSM = {
  'User-Agent': 'RegistroActividadesUDB/1.0 (https://github.com/ineedoritos/dps104-equipo02-prototipoWeb)',
};

function elegirZoom(radioMetros: number): number {
  if (radioMetros <= 60) return 17;
  if (radioMetros <= 150) return 16;
  return 15;
}

function envolverIndiceMosaico(indice: number, total: number): number {
  return ((indice % total) + total) % total;
}

/**
 * Vista previa estatica (no interactiva, HU11 CA04) sobre mosaicos de
 * OpenStreetMap centrada en el punto de referencia y con el circulo del radio
 * dibujado a escala real en metros.
 */
export function VistaMapaRadio({ latitud, longitud, radioMetros }: VistaMapaRadioProps) {
  const [ancho, setAncho] = useState(320);

  const alMedir = (evento: LayoutChangeEvent) => {
    const nuevoAncho = Math.round(evento.nativeEvent.layout.width);
    if (nuevoAncho > 0 && nuevoAncho !== ancho) {
      setAncho(nuevoAncho);
    }
  };

  const zoom = elegirZoom(radioMetros);
  const totalMosaicos = 2 ** zoom;
  const latRad = (latitud * Math.PI) / 180;

  const pixelGlobalX = ((longitud + 180) / 360) * totalMosaicos * TAMANO_MOSAICO;
  const pixelGlobalY =
    ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) *
    totalMosaicos *
    TAMANO_MOSAICO;

  const mosaicoCentralX = Math.floor(pixelGlobalX / TAMANO_MOSAICO);
  const mosaicoCentralY = Math.floor(pixelGlobalY / TAMANO_MOSAICO);

  const origenRejillaX = (mosaicoCentralX - 1) * TAMANO_MOSAICO;
  const origenRejillaY = (mosaicoCentralY - 1) * TAMANO_MOSAICO;

  const izquierdaRejilla = ancho / 2 - (pixelGlobalX - origenRejillaX);
  const arribaRejilla = ALTO_MAPA / 2 - (pixelGlobalY - origenRejillaY);

  const metrosPorPixel = (CIRCUNFERENCIA_ECUADOR_M * Math.cos(latRad)) / totalMosaicos;
  const radioPx = Math.max(12, Math.min(ALTO_MAPA * 0.44, radioMetros / metrosPorPixel));

  const centroX = ancho / 2;
  const centroY = ALTO_MAPA / 2;

  return (
    <View
      accessibilityLabel={`Vista previa del punto de referencia con radio de ${radioMetros} metros`}
      accessibilityRole="image"
      onLayout={alMedir}
      pointerEvents="none"
      style={estilos.marco}
    >
      <Svg height={ALTO_MAPA} style={StyleSheet.absoluteFill} width={ancho}>
        <Line stroke={forma.line} strokeWidth={1} x1={0} x2={ancho} y1={centroY} y2={centroY} />
        <Line stroke={forma.line} strokeWidth={1} x1={centroX} x2={centroX} y1={0} y2={ALTO_MAPA} />
      </Svg>

      <View
        style={[
          estilos.rejillaMosaicos,
          {
            left: izquierdaRejilla,
            top: arribaRejilla,
          },
        ]}
      >
        {DESPLAZAMIENTOS.map((dy) => {
          const y = mosaicoCentralY + dy;
          if (y < 0 || y >= totalMosaicos) {
            return null;
          }
          return DESPLAZAMIENTOS.map((dx) => {
            const x = envolverIndiceMosaico(mosaicoCentralX + dx, totalMosaicos);
            const uri = `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
            return (
              <Image
                key={`${zoom}-${x}-${y}`}
                source={{ uri, headers: CABECERAS_OSM }}
                style={[
                  estilos.mosaico,
                  {
                    left: (dx + 1) * TAMANO_MOSAICO,
                    top: (dy + 1) * TAMANO_MOSAICO,
                  },
                ]}
              />
            );
          });
        })}
      </View>

      <Svg height={ALTO_MAPA} style={StyleSheet.absoluteFill} width={ancho}>
        <Circle
          cx={centroX}
          cy={centroY}
          fill={forma.mint}
          fillOpacity={0.42}
          r={radioPx}
          stroke={forma.mintInk}
          strokeWidth={2}
        />
        <Circle cx={centroX} cy={centroY} fill={forma.paper} r={8} />
        <Circle cx={centroX} cy={centroY} fill={forma.mintInk} r={5} />
      </Svg>

      <View style={estilos.pieEtiquetas}>
        <View style={estilos.pastilla}>
          <Texto cifras variante="leyenda">
            Radio: {radioMetros} m
          </Texto>
        </View>
        <View style={estilos.pastilla}>
          <Texto tono="suave" variante="leyenda">
            © OpenStreetMap
          </Texto>
        </View>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  marco: {
    backgroundColor: forma.fill,
    borderColor: forma.line,
    borderRadius: radios.tarjeta,
    borderWidth: 1,
    height: ALTO_MAPA,
    overflow: 'hidden',
    position: 'relative',
  },
  rejillaMosaicos: {
    height: TAMANO_MOSAICO * 3,
    position: 'absolute',
    width: TAMANO_MOSAICO * 3,
  },
  mosaico: {
    height: TAMANO_MOSAICO,
    position: 'absolute',
    width: TAMANO_MOSAICO,
  },
  pieEtiquetas: {
    bottom: espaciados.sm,
    flexDirection: 'row',
    justifyContent: 'space-between',
    left: espaciados.sm,
    position: 'absolute',
    right: espaciados.sm,
  },
  pastilla: {
    backgroundColor: forma.paper,
    borderRadius: radios.pill,
    paddingHorizontal: espaciados.sm,
    paddingVertical: 2,
  },
});
