import { Stack } from 'expo-router';

import { colores } from '@/lib/tema';

/** AuthStack: Iniciar sesion y Crear cuenta. Se alternan con `replace`. */
export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        animation: 'fade',
        contentStyle: { backgroundColor: colores.papel },
        headerShown: false,
      }}
    />
  );
}
