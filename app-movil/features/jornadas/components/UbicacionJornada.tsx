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
  sinPermiso?: boolean;
  errorFormulario?: string;
  onCapturar: () => void;
  onAbrirAjustes?: () => void;
  /** Solo en desarrollo: elegir el caso de prueba. */
  onCasosPrueba?: () => void;
}

/**
 * 07a · Ubicacion de jornada: GPS puntual de referencia (HU11 CA01). No se
 * muestran mapas ni se guarda la ubicacion fuera de este momento (CA04).
 */
export function UbicacionJornada(props: UbicacionJornadaProps) {
  const { ubicacion } = props;
  const senalDebil = ubicacion?.precision != null && ubicacion.precision > 50;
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
          {ubicacion.lugar ? <Texto variante="cuerpo">{ubicacion.lugar}</Texto> : null}
          <Texto cifras variante="cuerpoSm">
            {ubicacion.precision != null ? `Precisión: ${ubicacion.precision} m · ` : ''}
            Registrada a las {horaCorta(ubicacion.capturadaEn)}
          </Texto>
        </Tarjeta>
      ) : null}
      {senalDebil ? (
        <Aviso
          texto={`La señal es débil (precisión de ${ubicacion.precision} m). Acércate a un lugar abierto y vuelve a capturar.`}
          tipo="info"
        />
      ) : null}
      {props.error ? (
        <Aviso
          accion={
            props.sinPermiso && props.onAbrirAjustes ? (
              <Boton onPress={props.onAbrirAjustes} tamano="sm" titulo="Abrir ajustes" variante="secundario" />
            ) : undefined
          }
          texto={props.error}
          tipo="error"
        />
      ) : null}
      <Boton
        cargando={props.capturando}
        icono="lugar"
        onPress={props.onCapturar}
        titulo={ubicacion ? 'Volver a capturar' : props.error ? 'Reintentar' : 'Capturar ubicación'}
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
