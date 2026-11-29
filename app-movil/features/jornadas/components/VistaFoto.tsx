import { Image, StyleSheet } from 'react-native';

import { resolverImagenEvidencia } from '@/lib/fotosStore';
import { forma, radios } from '@/lib/tema';

/** Fotografia de evidencia a lo ancho (vista previa y foto guardada). */
export function VistaFoto({ ruta, descripcion }: { ruta: string; descripcion: string }) {
  return (
    <Image
      accessibilityLabel={descripcion}
      accessible
      resizeMode="cover"
      source={resolverImagenEvidencia(ruta)}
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
