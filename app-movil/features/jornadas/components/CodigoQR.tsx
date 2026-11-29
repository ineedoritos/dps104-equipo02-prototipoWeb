import { StyleSheet, View } from 'react-native';

import { MatrizQR } from '@/components/ui/MatrizQR';
import { Texto } from '@/components/ui/Texto';
import { espaciados, forma, radios } from '@/lib/tema';

export interface CodigoQRProps {
  codigo: string | undefined;
  segundos: number;
  vencido: boolean;
}

function mmss(segundos: number): string {
  return `${String(Math.floor(segundos / 60)).padStart(2, '0')}:${String(segundos % 60).padStart(2, '0')}`;
}

/** CodigoQR: matriz, cuenta regresiva y texto del codigo para dictarlo si hace falta. */
export function CodigoQR({ codigo, segundos, vencido }: CodigoQRProps) {
  return (
    <View style={estilos.panel}>
      <MatrizQR atenuado={vencido} tamano={220} valor={codigo ?? 'RA-VENCIDO'} />
      <Texto accessibilityLiveRegion="polite" centrado cifras tono={vencido ? 'error' : 'tinta'} variante="metricaSm">
        {vencido ? 'Código vencido' : `Vence en ${mmss(segundos)}`}
      </Texto>
      {codigo && !vencido ? (
        <Texto centrado cifras selectable tono="suave" variante="leyenda">
          {codigo}
        </Texto>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  panel: {
    backgroundColor: forma.paper,
    borderRadius: radios.superficie,
    gap: espaciados.sm,
    paddingVertical: espaciados.xl,
  },
});
