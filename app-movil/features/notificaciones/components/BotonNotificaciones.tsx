import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icono } from '@/components/ui/Icono';
import { useDatosStore } from '@/hooks/useDatosStore';
import { contarNoLeidas } from '@/lib/notificacionesStore';
import { rutas } from '@/lib/rutas';
import { forma, radios, tamanos } from '@/lib/tema';

/** Campana del encabezado de las pestañas; el punto indica avisos sin leer. */
export function BotonNotificaciones() {
  const router = useRouter();
  const sinLeer = useDatosStore(contarNoLeidas, ['notificaciones', 'grupos']);

  return (
    <Pressable
      accessibilityLabel={sinLeer ? `Notificaciones, ${sinLeer} sin leer` : 'Notificaciones'}
      accessibilityRole="button"
      hitSlop={4}
      onPress={() => router.push(rutas.notificaciones)}
      style={estilos.boton}
    >
      <Icono color={forma.ink} nombre="notificaciones" tamano={22} />
      {sinLeer > 0 ? <View style={estilos.punto} /> : null}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  boton: {
    alignItems: 'center',
    height: tamanos.objetivo,
    justifyContent: 'center',
    width: tamanos.objetivo,
  },
  punto: {
    backgroundColor: forma.roseInk,
    borderRadius: radios.pill,
    height: 8,
    position: 'absolute',
    right: 10,
    top: 10,
    width: 8,
  },
});
