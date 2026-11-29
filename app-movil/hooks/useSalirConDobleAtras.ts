import { useFocusEffect } from 'expo-router';
import { useCallback, useRef } from 'react';
import { BackHandler, Platform, ToastAndroid } from 'react-native';

/** En la pantalla raiz de Android, pide un segundo "atras" para salir de la app. */
export function useSalirConDobleAtras() {
  const ultimaVez = useRef(0);

  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return undefined;
      const suscripcion = BackHandler.addEventListener('hardwareBackPress', () => {
        const ahora = Date.now();
        if (ahora - ultimaVez.current < 2000) return false;
        ultimaVez.current = ahora;
        ToastAndroid.show('Presiona atrás de nuevo para salir', ToastAndroid.SHORT);
        return true;
      });
      return () => suscripcion.remove();
    }, []),
  );
}
