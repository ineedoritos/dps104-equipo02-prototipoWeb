import { Redirect, useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { Pantalla } from '@/components/ui/Pantalla';
import { Texto } from '@/components/ui/Texto';
import { useContextoJornada, useParametro } from '@/hooks/useContexto';
import { useVolver } from '@/hooks/useVolver';
import { horas } from '@/lib/formato';
import { rutas } from '@/lib/rutas';
import { espaciados, forma, radios } from '@/lib/tema';
import type { TipoConfirmacionQR } from '@/types/dominio';

const TITULOS: Record<TipoConfirmacionQR, string> = {
  presencia: 'Presencia registrada',
  entrada: 'Entrada registrada',
  salida: 'Salida registrada',
  ya_completa: 'Tu registro ya estaba completo',
};

/**
 * Confirmacion del QR (estado auxiliar de 15b y 15c). Conserva la marca
 * confirmada y vuelve al detalle de la jornada sin reabrir el escaner.
 */
export default function ConfirmacionQRScreen() {
  const router = useRouter();
  const { grupo, jornada, grupoId, jornadaId } = useContextoJornada();
  const tipo = useParametro('tipo') as TipoConfirmacionQR;
  const horaTexto = useParametro('horaTexto');
  const duracion = Number(useParametro('duracionMinutos'));
  const ids = { grupoId, jornadaId };
  const volver = useVolver(rutas.jornada(ids));

  if (!grupo || !jornada || !(tipo in TITULOS)) {
    return <Redirect href={rutas.historial()} />;
  }

  const informativa = tipo === 'ya_completa';
  let detalle = horaTexto ? `Hora de registro: ${horaTexto}` : '';
  if (tipo === 'entrada') detalle = `Entrada ${horaTexto}. Al irte, escanea de nuevo para registrar tu salida.`;
  if (tipo === 'salida') detalle = `Salida ${horaTexto}${duracion ? ` · ${horas(duracion)} registradas` : ''}.`;
  if (informativa) detalle = 'No se creó otro registro. Puedes revisarlo en tu registro.';

  return (
    <Pantalla
      pie={
        <>
          <Boton onPress={volver} titulo="Volver a la jornada" />
          <Boton
            icono="reloj"
            onPress={() => router.replace(rutas.miRegistro(ids))}
            titulo="Ver detalle de asistencia"
            variante="secundario"
          />
        </>
      }
      titulo={jornada.titulo}
    >
      <View style={estilos.tarjeta}>
        <View style={[estilos.circulo, { backgroundColor: informativa ? forma.blue : forma.mint }]}>
          <Icono color={informativa ? forma.blueInk : forma.mintInk} nombre={informativa ? 'info' : 'hecho'} tamano={32} />
        </View>
        <Texto accessibilityLiveRegion="polite" centrado variante="encabezado">
          {TITULOS[tipo]}
        </Texto>
        <Texto centrado cifras tono="suave" variante="cuerpoSm">
          {detalle}
        </Texto>
        <Texto centrado tono="suave" variante="leyenda">
          {grupo.nombre}
        </Texto>
      </View>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    alignItems: 'center',
    backgroundColor: forma.paper,
    borderRadius: radios.superficie,
    gap: espaciados.sm,
    paddingHorizontal: espaciados.xl,
    paddingVertical: espaciados.xxl,
  },
  circulo: {
    alignItems: 'center',
    borderRadius: radios.pill,
    height: 72,
    justifyContent: 'center',
    marginBottom: espaciados.sm,
    width: 72,
  },
});
