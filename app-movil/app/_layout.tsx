import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
  useFonts,
} from '@expo-google-fonts/instrument-sans';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

import { store } from '@/lib/store';
import { colores } from '@/lib/tema';

import { KeyboardProvider } from 'react-native-keyboard-controller';


// La splash se mantiene hasta cargar Instrument Sans, para no mostrar la fuente del sistema.
SplashScreen.preventAutoHideAsync().catch(() => {});

/**
 * RootStack (seccion 11.2): AuthStack, MainTabs, Notificaciones, Crear grupo
 * y GrupoStack. Ver el mapa completo en `lib/rutas.ts`.
 */
export default function RootLayout() {
  const [fuentesListas, errorFuentes] = useFonts({
    InstrumentSans_400Regular,
    InstrumentSans_500Medium,
    InstrumentSans_600SemiBold,
    InstrumentSans_700Bold,
  });
  const listo = fuentesListas || errorFuentes != null;

  useEffect(() => {
    if (listo) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [listo]);

  if (!listo) {
    return null;
  }

  return (
     <Provider store={store}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: colores.papel }}>
        <KeyboardProvider>
          <Stack
            screenOptions={{
              contentStyle: { backgroundColor: colores.papel },
              headerShown: false,
            }}
          >
            <Stack.Screen name="index" options={{ animation: 'none' }} />
            <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
            <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
            <Stack.Screen name="notificaciones" />
            <Stack.Screen name="grupos/crear" />
            <Stack.Screen name="grupos/[grupoId]" />
          </Stack>
        </KeyboardProvider>
        <StatusBar style="dark" />
      </SafeAreaProvider>
    </Provider>
  );
}
