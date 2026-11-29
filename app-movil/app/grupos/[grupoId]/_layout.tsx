import { Stack } from 'expo-router';

import { colores } from '@/lib/tema';

/**
 * GrupoStack (grupoId). Las secciones (Jornadas, Integrantes, Reportes)
 * viven en `(pestanas)`; configuracion, gestion de integrante, reportes
 * individuales, mi reporte, el formulario de jornada y el JornadaStack se
 * abren encima.
 */
export default function GrupoLayout() {
  return (
    <Stack screenOptions={{ contentStyle: { backgroundColor: colores.papel }, headerShown: false }}>
      <Stack.Screen name="(pestanas)" options={{ animation: 'none' }} />
    </Stack>
  );
}
