import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import type { UbicacionReferencia } from '@/features/jornadas/hooks/useFormularioJornada';
import { horaCorta } from '@/lib/formato';

export interface UbicacionJornadaProps {
  ubicacion: UbicacionReferencia | null;
  capturando: boolean;
  error: string;
  errorFormulario?: string;
  onCapturar: () => void;
  /** Solo en desarrollo: elegir el caso de prueba. */
  onCasosPrueba?: () => void;
}

/**
 * 07a · Ubicacion de jornada: GPS puntual de referencia (HU11 CA01). No se
 * muestran mapas ni se guarda la ubicacion fuera de este momento (CA04).
 */
export function UbicacionJornada(props: UbicacionJornadaProps) {
  const { ubicacion } = props;
  return (
    <>
      <Texto tono="suave" variante="cuerpoSm">
        Los participantes deben estar a 100 m o menos de este punto al escanear el QR.
      </Texto>
      {ubicacion ? (
        <Tarjeta tinte="mint">
          <Texto tono="exito" variante="etiqueta">
            Ubicación obtenida
          </Texto>
          <Texto cifras variante="cuerpoSm">
            {ubicacion.precision != null ? `Precisión: ${ubicacion.precision} m · ` : ''}
            Registrada a las {horaCorta(ubicacion.capturadaEn)}
          </Texto>
        </Tarjeta>
      ) : null}
      {props.error ? <Aviso texto={props.error} tipo="error" /> : null}
      <Boton
        cargando={props.capturando}
        icono="lugar"
        onPress={props.onCapturar}
        titulo={ubicacion ? 'Volver a capturar' : 'Capturar ubicación'}
        variante="secundario"
      />
      {props.errorFormulario ? (
        <Texto accessibilityLiveRegion="polite" tono="error" variante="leyenda">
          {props.errorFormulario}
        </Texto>
      ) : null}
      {props.onCasosPrueba ? (
        <Boton onPress={props.onCasosPrueba} tamano="sm" titulo="Más casos de prueba" variante="fantasma" />
      ) : null}
    </>
  );
}
