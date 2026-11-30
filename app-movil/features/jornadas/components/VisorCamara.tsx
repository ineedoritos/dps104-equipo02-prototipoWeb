import { CameraView, type BarcodeScanningResult } from 'expo-camera';
import { useEffect, useRef } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/ui/Texto';
import type { FaseEscaner } from '@/features/jornadas/hooks/useEscanerQR';
import { espaciados, forma, radios } from '@/lib/tema';

const TEXTO_FASE: Record<FaseEscaner, string> = {
  visor: 'Enfoca el código que muestra el responsable.',
  comprobando_gps: 'Comprobando tu ubicación…',
  confirmar_ubicacion: 'Revisa tu ubicación antes de confirmar.',
  procesando: 'Verificando el código…',
  error: 'Toca «Volver a escanear» para intentar de nuevo.',
};

export interface VisorCamaraProps {
  fase: FaseEscaner;
  onCodigoLeido: (datos: string) => void;
  onErrorCamara: () => void;
}

/**
 * VisorCamara: vista en vivo de `expo-camera` con lectura de QR y esquinas guia.
 * Bloquea lecturas duplicadas mientras se procesa un escaneo (HU08 CA04).
 */
export function VisorCamara({ fase, onCodigoLeido, onErrorCamara }: VisorCamaraProps) {
  const bloqueadoRef = useRef(false);
  const activo = fase === 'visor';
  const ocupado = fase === 'procesando' || fase === 'comprobando_gps';

  useEffect(() => {
    if (activo) {
      bloqueadoRef.current = false;
    }
  }, [activo]);

  const manejarEscaneo = (resultado: BarcodeScanningResult) => {
    if (!activo || bloqueadoRef.current) return;
    bloqueadoRef.current = true;
    onCodigoLeido(resultado.data);
  };

  return (
    <View accessibilityLabel={TEXTO_FASE[fase]} accessible style={estilos.visor}>
      <CameraView
        barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
        facing="back"
        onBarcodeScanned={activo ? manejarEscaneo : undefined}
        onMountError={onErrorCamara}
        style={StyleSheet.absoluteFill}
      />

      <View pointerEvents="none" style={[StyleSheet.absoluteFill, estilos.superposicion]}>
        <View style={[estilos.esquina, estilos.supIzq]} />
        <View style={[estilos.esquina, estilos.supDer]} />
        <View style={[estilos.esquina, estilos.infIzq]} />
        <View style={[estilos.esquina, estilos.infDer]} />

        {ocupado ? <ActivityIndicator color={forma.onAction} size="large" /> : null}

        <View style={estilos.bandaTexto}>
          <Texto centrado estilo={estilos.texto} variante="cuerpoSm">
            {TEXTO_FASE[fase]}
          </Texto>
        </View>
      </View>
    </View>
  );
}

const LADO = 28;

const estilos = StyleSheet.create({
  visor: {
    aspectRatio: 1,
    backgroundColor: forma.ink,
    borderRadius: radios.superficie,
    overflow: 'hidden',
    width: '100%',
  },
  superposicion: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: espaciados.xl,
  },
  bandaTexto: {
    backgroundColor: 'rgba(17, 17, 17, 0.72)',
    borderRadius: radios.campo,
    bottom: espaciados.md,
    left: espaciados.md,
    paddingHorizontal: espaciados.md,
    paddingVertical: espaciados.xs,
    position: 'absolute',
    right: espaciados.md,
  },
  texto: {
    color: forma.onAction,
  },
  esquina: {
    borderColor: forma.onAction,
    height: LADO,
    position: 'absolute',
    width: LADO,
  },
  supIzq: { borderLeftWidth: 3, borderTopLeftRadius: 12, borderTopWidth: 3, left: 32, top: 32 },
  supDer: { borderRightWidth: 3, borderTopRightRadius: 12, borderTopWidth: 3, right: 32, top: 32 },
  infIzq: { borderBottomLeftRadius: 12, borderBottomWidth: 3, borderLeftWidth: 3, bottom: 56, left: 32 },
  infDer: { borderBottomRightRadius: 12, borderBottomWidth: 3, borderRightWidth: 3, bottom: 56, right: 32 },
});
