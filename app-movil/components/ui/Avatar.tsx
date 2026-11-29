import { StyleSheet, View } from 'react-native';

import { Texto } from '@/components/ui/Texto';
import { forma, radios } from '@/lib/tema';

export interface AvatarProps {
  nombre: string;
  tamano?: number;
}

/** Avatar de Forma: inicial sobre el tinte `blue`. Es decorativo. */
export function Avatar({ nombre, tamano = 44 }: AvatarProps) {
  const inicial = nombre.trim().charAt(0).toUpperCase() || '?';
  return (
    <View
      accessible={false}
      importantForAccessibility="no-hide-descendants"
      style={[estilos.circulo, { height: tamano, width: tamano }]}
    >
      <Texto estilo={{ color: forma.blueInk, fontSize: tamano * 0.42 }} variante="etiqueta">
        {inicial}
      </Texto>
    </View>
  );
}

const estilos = StyleSheet.create({
  circulo: {
    alignItems: 'center',
    backgroundColor: forma.blue,
    borderRadius: radios.pill,
    justifyContent: 'center',
  },
});
