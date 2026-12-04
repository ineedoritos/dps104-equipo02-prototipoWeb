import { Image, StyleSheet } from 'react-native';

import { forma, radios } from '@/lib/tema';

/** Fotografia de evidencia a lo ancho (vista previa y foto guardada). */
export function VistaFoto({ uri, descripcion }: { uri: string; descripcion: string }) {
  return (
    <Image
      accessibilityLabel={descripcion}
      accessible
      resizeMode="cover"
      source={{ uri }}
      style={estilos.foto}
    />
  );
}

const estilos = StyleSheet.create({
  foto: {
    aspectRatio: 4 / 3,
    backgroundColor: forma.fill,
    borderRadius: radios.superficie,
    width: '100%',
  },
});
