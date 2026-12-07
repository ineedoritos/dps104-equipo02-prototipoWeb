import { Tabs } from 'expo-router';

import { BarraTabs } from '@/components/ui/BarraTabs';
import { Encabezado } from '@/components/ui/Encabezado';
import { BotonNotificaciones } from '@/features/notificaciones/components/BotonNotificaciones';
import { colores } from '@/lib/tema';

/** MainTabs: Mis grupos · Mi historial · Cuenta. Notificaciones se abre encima. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        animation: 'shift',
        header: ({ options }) => (
          <Encabezado derecha={<BotonNotificaciones />} titulo={options.title ?? ''} />
        ),
        sceneStyle: { backgroundColor: colores.papel },
      }}
      tabBar={(props) => <BarraTabs {...props} />}
    >
      <Tabs.Screen name="index" options={{ title: 'Mis grupos' }} />
      <Tabs.Screen name="historial" options={{ title: 'Mis asistencias' }} />
      <Tabs.Screen name="cuenta" options={{ title: 'Cuenta' }} />
    </Tabs>
  );
}
