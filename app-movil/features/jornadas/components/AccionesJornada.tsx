import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { Estado } from '@/components/ui/Estado';
import { FilaLista } from '@/components/ui/FilaLista';
import { horaCorta } from '@/lib/formato';
import { espaciados } from '@/lib/tema';
import type { EstadoJornada, Jornada } from '@/types/dominio';

export interface AccionesJornadaProps {
  jornada: Jornada;
  estado: EstadoJornada;
  pendientesRevision: number;
  solicitudes: number;
  totalFotos: number;
  confirmandoUbicacion?: boolean;
  errorUbicacion?: string;
  sinPermisoUbicacion?: boolean;
  avisoUbicacion?: string;
  onConfirmarUbicacionGPS?: () => void;
  onAbrirAjustesUbicacion?: () => void;
  onPasarLista: () => void;
  onMostrarQR: () => void;
  onRevisiones: () => void;
  onEvidencias: () => void;
  onEditar: () => void;
  onCancelar: () => void;
}

/**
 * AccionesJornada del responsable (08 manual, 08q QR). Una sola accion
 * primaria: "Pasar lista" en manual o "Mostrar QR" en QR; corregir queda
 * como secundaria. Editar y revisar son filas para que se vean sin menus.
 */
export function AccionesJornada(props: AccionesJornadaProps) {
  const { jornada, estado } = props;
  const esQR = jornada.modalidad_asistencia === 'qr';
  const iniciada = estado === 'en_curso' || estado === 'finalizada';
  const ubicacionAproximada = jornada.gps_habilitado && jornada.ref_origen === 'busqueda';

  return (
    <View style={estilos.contenedor}>
      {estado === 'programada' ? (
        <Aviso
          texto={`Podrás registrar asistencia cuando inicie, a las ${horaCorta(jornada.inicio_en)}.`}
          tipo="info"
        />
      ) : null}

      {ubicacionAproximada && estado === 'en_curso' && props.onConfirmarUbicacionGPS ? (
        <Aviso
          accion={
            <Boton
              cargando={props.confirmandoUbicacion}
              icono="lugar"
              onPress={props.onConfirmarUbicacionGPS}
              tamano="sm"
              titulo="Confirmar ubicacion con GPS"
              variante="secundario"
            />
          }
          texto={`Ubicacion aproximada. Confirmala en el lugar con GPS para validar el radio de ${jornada.radio_metros ?? 100} m.`}
          tipo="info"
        />
      ) : null}

      {ubicacionAproximada && estado === 'programada' ? (
        <Aviso
          texto="Ubicación aproximada. Cuando inicie la jornada, confírmala en el lugar."
          tipo="info"
        />
      ) : null}

      {props.avisoUbicacion ? <Aviso texto={props.avisoUbicacion} tipo="info" /> : null}

      {props.errorUbicacion ? (
        <Aviso
          accion={
            props.sinPermisoUbicacion && props.onAbrirAjustesUbicacion ? (
              <Boton
                onPress={props.onAbrirAjustesUbicacion}
                tamano="sm"
                titulo="Abrir ajustes"
                variante="secundario"
              />
            ) : undefined
          }
          texto={props.errorUbicacion}
          tipo="error"
        />
      ) : null}

      {esQR && estado === 'en_curso' ? <Boton icono="qr" onPress={props.onMostrarQR} titulo="Mostrar QR" /> : null}
      {iniciada && !esQR ? (
        <Boton
          icono="lista"
          onPress={props.onPasarLista}
          titulo={esQR ? 'Ver asistencia y corregir' : 'Pasar lista'}
          variante={esQR && estado === 'en_curso' ? 'secundario' : 'primario'}
        />
      ) : null}

      <View style={estilos.filas}>
        <FilaLista
          derecha={
            props.pendientesRevision > 0 ? (
              <Estado etiqueta={`${props.pendientesRevision} pendiente${props.pendientesRevision === 1 ? '' : 's'}`} tono="pendiente" />
            ) : undefined
          }
          icono="alerta"
          onPress={props.onRevisiones}
          subtitulo={props.solicitudes === 0 ? 'Sin solicitudes' : 'Reclamos de participantes'}
          tinte="peach"
          titulo="Solicitudes de revisión"
        />
        {jornada.modo_fotos !== 'no_permitidas' ? (
          <FilaLista
            icono="camara"
            onPress={props.onEvidencias}
            subtitulo={props.totalFotos === 0 ? 'Sin fotografías' : `${props.totalFotos} fotografía${props.totalFotos === 1 ? '' : 's'}`}
            tinte="lilac"
            titulo="Evidencias"
          />
        ) : null}
        <FilaLista
          icono="editar"
          onPress={props.onEditar}
          subtitulo="Título, descripción y horario"
          titulo="Editar jornada"
        />
      </View>

      <Boton icono="cancelar" onPress={props.onCancelar} titulo="Cancelar jornada" variante="peligro" />
    </View>
  );
}

const estilos = StyleSheet.create({
  contenedor: {
    gap: espaciados.md,
  },
  filas: {
    gap: espaciados.sm,
  },
});
