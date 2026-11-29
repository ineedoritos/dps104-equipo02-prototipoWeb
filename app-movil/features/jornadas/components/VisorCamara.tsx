import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { Icono } from '@/components/ui/Icono';
import { Texto } from '@/components/ui/Texto';
import type { FaseEscaner } from '@/features/jornadas/hooks/useEscanerQR';
import { espaciados, forma, radios } from '@/lib/tema';

const TEXTO_FASE: Record<FaseEscaner, string> = {
  visor: 'Enfoca el código que muestra el responsable.',
  comprobando_gps: 'Comprobando tu ubicación…',
  confirmar_ubicacion: 'Revisa tu ubicación antes de confirmar.',
  procesando: 'Verificando el código…',
  error: 'Enfoca el código que muestra el responsable.',
};

/**
 * VisorCamara: area de escaneo con esquinas guia. La siguiente tarea coloca
 * aqui la vista de `expo-camera`; el resto del flujo no cambia.
 */
export function VisorCamara({ fase }: { fase: FaseEscaner }) {
  const ocupado = fase === 'procesando' || fase === 'comprobando_gps';
  return (
    <View accessibilityLabel={TEXTO_FASE[fase]} accessible style={estilos.visor}>
      <View style={[estilos.esquina, estilos.supIzq]} />
      <View style={[estilos.esquina, estilos.supDer]} />
      <View style={[estilos.esquina, estilos.infIzq]} />
      <View style={[estilos.esquina, estilos.infDer]} />
      {ocupado ? (
        <ActivityIndicator color={forma.onAction} size="large" />
      ) : (
        <Icono color={forma.onAction} nombre="escanear" tamano={40} />
      )}
      <Texto centrado estilo={estilos.texto} variante="cuerpoSm">
        {TEXTO_FASE[fase]}
      </Texto>
    </View>
  );
}

const LADO = 28;

const estilos = StyleSheet.create({
  visor: {
    alignItems: 'center',
    aspectRatio: 1,
    backgroundColor: forma.ink,
    borderRadius: radios.superficie,
    gap: espaciados.md,
    justifyContent: 'center',
    padding: espaciados.xl,
    width: '100%',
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
  infIzq: { borderBottomLeftRadius: 12, borderBottomWidth: 3, borderLeftWidth: 3, bottom: 32, left: 32 },
  infDer: { borderBottomRightRadius: 12, borderBottomWidth: 3, borderRightWidth: 3, bottom: 32, right: 32 },
});
