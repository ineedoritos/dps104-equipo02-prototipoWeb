import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { Icono, type NombreIcono } from '@/components/ui/Icono';
import { Texto } from '@/components/ui/Texto';
import { espaciados, forma, radios, tamanos } from '@/lib/tema';

type Tinte = 'blue' | 'mint' | 'peach' | 'lilac' | 'rose';

export interface FilaListaProps {
  titulo: string;
  subtitulo?: string;
  /** Icono en un circulo de tinte (el icono toma el `*Ink` del tinte). */
  icono?: NombreIcono;
  tinte?: Tinte;
  /** Elemento a la derecha (por ejemplo, un `Estado`). */
  derecha?: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  /** Contenido extra debajo del titulo. */
  children?: ReactNode;
}

/**
 * ListRow de Forma: fila `paper` de 64 dp minimo. Con `onPress` muestra el
 * chevron y toda la fila es el area tactil.
 */
export function FilaLista({
  titulo,
  subtitulo,
  icono,
  tinte = 'blue',
  derecha,
  onPress,
  accessibilityLabel,
  children,
}: FilaListaProps) {
  const contenido = (
    <>
      {icono ? (
        <View style={[estilos.circulo, { backgroundColor: forma[tinte] }]}>
          <Icono color={forma[`${tinte}Ink`]} nombre={icono} tamano={20} />
        </View>
      ) : null}
      <View style={estilos.textos}>
        <Texto variante="etiqueta">{titulo}</Texto>
        {subtitulo ? (
          <Texto cifras tono="suave" variante="leyenda">
            {subtitulo}
          </Texto>
        ) : null}
        {children}
      </View>
      {derecha}
      {onPress ? <Icono color={forma.muted} nombre="avanzar" tamano={18} /> : null}
    </>
  );

  if (!onPress) {
    return <View style={estilos.fila}>{contenido}</View>;
  }

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? [titulo, subtitulo].filter(Boolean).join('. ')}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [estilos.fila, pressed && estilos.presionada]}
    >
      {contenido}
    </Pressable>
  );
}

const estilos = StyleSheet.create({
  fila: {
    alignItems: 'center',
    backgroundColor: forma.paper,
    borderRadius: radios.tarjeta,
    flexDirection: 'row',
    gap: espaciados.md,
    minHeight: tamanos.fila,
    paddingHorizontal: espaciados.lg,
    paddingVertical: espaciados.md,
  },
  presionada: {
    transform: [{ scale: 0.98 }],
  },
  circulo: {
    alignItems: 'center',
    borderRadius: radios.pill,
    height: tamanos.objetivo,
    justifyContent: 'center',
    width: tamanos.objetivo,
  },
  textos: {
    flex: 1,
    gap: 2,
  },
});
