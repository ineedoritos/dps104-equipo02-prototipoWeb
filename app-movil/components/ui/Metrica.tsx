import { StyleSheet, View } from 'react-native';

import { Texto } from '@/components/ui/Texto';
import { espaciados, forma, radios } from '@/lib/tema';

export interface MetricaProps {
  etiqueta: string;
  valor: string;
  detalle?: string;
  /** `sm` para indicadores integrados en una fila de varios. */
  tamano?: 'md' | 'sm';
}

/** Metric de Forma: cifra principal con cifras tabulares sobre `paper`. */
export function Metrica({ etiqueta, valor, detalle, tamano = 'md' }: MetricaProps) {
  return (
    <View
      accessibilityLabel={[etiqueta, valor, detalle].filter(Boolean).join('. ')}
      accessible
      style={[estilos.tarjeta, tamano === 'sm' && estilos.tarjetaSm]}
    >
      <Texto tono="suave" variante="sobretitulo">
        {etiqueta}
      </Texto>
      <Texto cifras variante={tamano === 'sm' ? 'metricaSm' : 'metrica'}>
        {valor}
      </Texto>
      {detalle ? (
        <Texto cifras tono="suave" variante="leyenda">
          {detalle}
        </Texto>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    backgroundColor: forma.paper,
    borderRadius: radios.tarjeta,
    gap: espaciados.xs,
    padding: espaciados.lg,
  },
  tarjetaSm: {
    flex: 1,
    padding: espaciados.md,
  },
});
