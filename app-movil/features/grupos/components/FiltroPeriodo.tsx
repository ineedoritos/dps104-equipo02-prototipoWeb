import { StyleSheet, View } from 'react-native';

import { DatePickerField } from '@/components/ui/DatePickerField';
import { Segmentado } from '@/components/ui/Segmentado';
import type { PeriodoReporte } from '@/lib/gruposStore';
import { espaciados } from '@/lib/tema';

const OPCIONES = [
  { valor: '7d', etiqueta: '7 días' },
  { valor: 'mes', etiqueta: 'Este mes' },
  { valor: 'todo', etiqueta: 'Todo' },
  { valor: 'personalizado', etiqueta: 'Fechas' },
] as const;

export interface FiltroPeriodoProps {
  periodo: PeriodoReporte;
  onCambiarPeriodo: (periodo: PeriodoReporte) => void;
  desde: string;
  hasta: string;
  onCambiarDesde: (fecha: string) => void;
  onCambiarHasta: (fecha: string) => void;
}

/** FiltroPeriodo: rango del reporte; "Fechas" muestra Desde y Hasta. */
export function FiltroPeriodo(props: FiltroPeriodoProps) {
  return (
    <View style={estilos.contenedor}>
      <Segmentado
        accessibilityLabel="Período del reporte"
        onChange={props.onCambiarPeriodo}
        opciones={OPCIONES}
        valor={props.periodo}
      />
      {props.periodo === 'personalizado' ? (
        <View style={estilos.fechas}>
          <View style={estilos.columna}>
            <DatePickerField label="Desde" maxDate={props.hasta} onChange={props.onCambiarDesde} value={props.desde} />
          </View>
          <View style={estilos.columna}>
            <DatePickerField label="Hasta" minDate={props.desde} onChange={props.onCambiarHasta} value={props.hasta} />
          </View>
        </View>
      ) : null}
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espaciados.md,
  },
  fechas: {
    flexDirection: 'row',
    gap: espaciados.sm,
  },
  columna: {
    flex: 1,
  },
});
