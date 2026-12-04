import {
  InstrumentSans_400Regular,
  InstrumentSans_500Medium,
  InstrumentSans_600SemiBold,
  InstrumentSans_700Bold,
  useFonts,
} from '@expo-google-fonts/instrument-sans';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useSyncExternalStore } from 'react';
import { View } from 'react-native';
import { KeyboardAvoidingView, KeyboardProvider } from 'react-native-keyboard-controller';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';

import { AvisoFlotante } from '@/components/ui/AvisoFlotante';
import { BarraConexion } from '@/components/ui/BarraConexion';
import { AvisosDelTelefono } from '@/features/notificaciones/hooks/usePush';
import { consultaCliente } from '@/lib/consultaCliente';
import { arrancarSesion } from '@/lib/sesion';
import { store } from '@/lib/store';
import { colores } from '@/lib/tema';

// La splash se mantiene hasta cargar Instrument Sans y leer la sesion guardada (HU01).
SplashScreen.preventAutoHideAsync().catch(() => {});

const leerSesionLista = () => store.getState().cuenta.sesionLista;
const leerHaySesion = () => store.getState().cuenta.sesionActual !== null;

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
  const sesionLista = useSyncExternalStore(store.subscribe, leerSesionLista);
  const haySesion = useSyncExternalStore(store.subscribe, leerHaySesion);
  const listo = (fuentesListas || errorFuentes != null) && sesionLista;

  // Escucha Supabase Auth durante toda la vida de la app.
  useEffect(() => arrancarSesion(), []);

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
      <QueryClientProvider client={consultaCliente}>
      <SafeAreaProvider style={{ flex: 1, backgroundColor: colores.papel }}>
        <KeyboardProvider>
        <KeyboardAvoidingView behavior="padding" style={{ flex: 1 }}>
          <View style={{ flex: 1 }}>
            <Stack screenOptions={{ contentStyle: { backgroundColor: colores.papel }, headerShown: false }}>
              <Stack.Screen name="index" options={{ animation: 'none' }} />
              {/* Guardia de rutas (HU01 CA03): sin sesion solo existe (auth). */}
              <Stack.Protected guard={!haySesion}>
                <Stack.Screen name="(auth)" options={{ animation: 'fade' }} />
              </Stack.Protected>
              <Stack.Protected guard={haySesion}>
                <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
                <Stack.Screen name="notificaciones" />
                <Stack.Screen name="grupos/crear" />
                <Stack.Screen name="grupos/[grupoId]" />
              </Stack.Protected>
            </Stack>
          </View>
          <BarraConexion />
        </KeyboardAvoidingView>
        <AvisoFlotante />
        <AvisosDelTelefono />
        </KeyboardProvider>
        <StatusBar style="dark" />
      </SafeAreaProvider>
      </QueryClientProvider>
    </Provider>
  );
}
