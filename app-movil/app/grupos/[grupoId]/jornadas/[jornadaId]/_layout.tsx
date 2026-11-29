import { Stack } from 'expo-router';

import { colores } from '@/lib/tema';

/**
 * JornadaStack (jornadaId): detalle por rol y sus pantallas auxiliares.
 * La confirmacion del QR reemplaza al escaner, asi "atras" nunca lo reabre.
 */
export default function JornadaLayout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colores.papel }, headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="confirmacion-qr" options={{ animation: 'fade', gestureEnabled: false }} />
    </Stack>
  );
}
