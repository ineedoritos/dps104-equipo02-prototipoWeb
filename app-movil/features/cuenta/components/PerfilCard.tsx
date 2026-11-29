import { StyleSheet, View } from 'react-native';

import { Avatar } from '@/components/ui/Avatar';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { espaciados } from '@/lib/tema';
import type { UsuarioCuenta } from '@/types/dominio';

/** Perfil de la sesion: avatar, nombre y correo. */
export function PerfilCard({ usuario }: { usuario: UsuarioCuenta }) {
  return (
    <Tarjeta estilo={estilos.fila}>
      <Avatar nombre={usuario.nombre} tamano={56} />
      <View style={estilos.textos}>
        <Texto variante="subencabezado">{usuario.nombre}</Texto>
        <Texto tono="suave" variante="cuerpoSm">
          {usuario.correo}
        </Texto>
      </View>
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  fila: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: espaciados.md,
  },
  textos: {
    flex: 1,
    gap: 2,
  },
});
