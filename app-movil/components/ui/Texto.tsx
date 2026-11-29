import type { ReactNode } from 'react';
import { StyleSheet, Text, type StyleProp, type TextProps, type TextStyle } from 'react-native';

import { cifrasTabulares, forma, fuentes, interletrado, interlineado, tipografia } from '@/lib/tema';

/** Estilos de texto de Forma (seccion Tipografia de DESIGN.md). */
export type VarianteTexto =
  | 'titulo'
  | 'encabezado'
  | 'subencabezado'
  | 'metrica'
  | 'metricaSm'
  | 'cuerpo'
  | 'cuerpoSm'
  | 'etiqueta'
  | 'leyenda'
  | 'sobretitulo';

export type TonoTexto = 'tinta' | 'suave' | 'error' | 'exito' | 'info' | 'pendiente';

const COLOR_TONO: Record<TonoTexto, string> = {
  tinta: forma.ink,
  suave: forma.muted,
  error: forma.roseInk,
  exito: forma.mintInk,
  info: forma.blueInk,
  pendiente: forma.peachInk,
};

export interface TextoProps extends Omit<TextProps, 'style'> {
  variante?: VarianteTexto;
  tono?: TonoTexto;
  /** Cifras de ancho fijo para horas, tasas y contadores. */
  cifras?: boolean;
  centrado?: boolean;
  estilo?: StyleProp<TextStyle>;
  children: ReactNode;
}

export function Texto({
  variante = 'cuerpo',
  tono = 'tinta',
  cifras = false,
  centrado = false,
  estilo,
  children,
  ...propiedades
}: TextoProps) {
  const esTitulo = variante === 'titulo' || variante === 'encabezado' || variante === 'subencabezado';
  return (
    <Text
      accessibilityRole={esTitulo ? 'header' : undefined}
      {...propiedades}
      style={[
        estilos[variante],
        { color: COLOR_TONO[tono] },
        cifras && cifrasTabulares,
        centrado && estilos.centrado,
        estilo,
      ]}
    >
      {children}
    </Text>
  );
}

const estilos = StyleSheet.create({
  titulo: {
    fontFamily: fuentes.medio,
    fontSize: tipografia.display,
    letterSpacing: interletrado.display,
    lineHeight: interlineado.display,
  },
  encabezado: {
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.titulo,
    letterSpacing: interletrado.titulo,
    lineHeight: interlineado.titulo,
  },
  subencabezado: {
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.tituloSm,
    letterSpacing: interletrado.tituloSm,
    lineHeight: interlineado.tituloSm,
  },
  metrica: {
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.metrica,
    letterSpacing: interletrado.metrica,
    lineHeight: interlineado.metrica,
  },
  metricaSm: {
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.metricaSm,
    letterSpacing: interletrado.metricaSm,
    lineHeight: interlineado.metricaSm,
  },
  cuerpo: {
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpo,
    lineHeight: interlineado.cuerpo,
  },
  cuerpoSm: {
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
    lineHeight: interlineado.cuerpoSm,
  },
  etiqueta: {
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.cuerpoSm,
    lineHeight: 18,
  },
  leyenda: {
    fontFamily: fuentes.normal,
    fontSize: 13,
    lineHeight: 18,
  },
  sobretitulo: {
    fontFamily: fuentes.fuerte,
    fontSize: 11,
    letterSpacing: 1.3,
    lineHeight: 14,
    textTransform: 'uppercase',
  },
  centrado: {
    textAlign: 'center',
  },
});
