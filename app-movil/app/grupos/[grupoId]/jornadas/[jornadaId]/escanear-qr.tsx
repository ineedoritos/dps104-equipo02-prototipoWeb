import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { HojaAcciones } from '@/components/ui/HojaAcciones';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { AvisoPermiso } from '@/features/jornadas/components/AvisoPermiso';
import { VisorCamara } from '@/features/jornadas/components/VisorCamara';
import { useEscanerQR } from '@/features/jornadas/hooks/useEscanerQR';
import { espaciados } from '@/lib/tema';

const TITULO_MARCA = { presencia: 'Registrar presencia', entrada: 'Registrar entrada', salida: 'Registrar salida' };

/**
 * 14 · Escanear QR, con 14a–14d (permiso de camara, su denegacion y fallback por codigo).
 * Cancelar o negar el permiso vuelve a la jornada sin registrar la marca.
 */
export default function EscanearQRScreen() {
  const q = useEscanerQR();
  const [pruebasAbiertas, setPruebasAbiertas] = useState(false);

  if (!q.grupo || !q.jornada || q.rol !== 'participante') {
    return (
      <Pantalla onVolver={q.volver} titulo="Escanear QR">
        <AvisoSinAcceso texto="Solo los participantes del grupo pueden escanear el código de esta jornada." />
      </Pantalla>
    );
  }

  if (q.motivoBloqueo) {
    return (
      <Pantalla onVolver={q.volver} titulo="Escanear QR">
        <Aviso
          accion={<Boton onPress={q.volver} tamano="sm" titulo="Volver a la jornada" variante="secundario" />}
          texto={q.motivoBloqueo}
          tipo="info"
        />
      </Pantalla>
    );
  }

  // Confirmacion de ubicacion GPS (aplica tanto al escaneo con camara como al fallback por codigo).
  if (q.fase === 'confirmar_ubicacion' && q.ubicacionPendiente) {
    return (
      <Pantalla
        onVolver={q.volver}
        pie={
          <>
            <Boton cargando={q.ocupado} icono="hecho" onPress={q.confirmarConUbicacion} titulo={TITULO_MARCA[q.marca]} />
            <Boton
              deshabilitado={q.ocupado}
              onPress={q.reintentar}
              titulo={q.permiso.estado === 'concedido' && !q.camaraFallida ? 'Volver a escanear' : 'Volver'}
              variante="secundario"
            />
          </>
        }
        titulo="Confirmar ubicación"
      >
        <Texto variante="subencabezado">{TITULO_MARCA[q.marca]}</Texto>
        <Tarjeta tinte="mint">
          <Texto tono="exito" variante="etiqueta">
            Tu ubicación actual
          </Texto>
          {q.ubicacionPendiente.ubicacion.lugar ? (
            <Texto variante="cuerpo">{q.ubicacionPendiente.ubicacion.lugar}</Texto>
          ) : null}
          <Texto cifras tono="suave" variante="leyenda">
            Coordenadas: {q.ubicacionPendiente.ubicacion.latitud.toFixed(7)},{' '}
            {q.ubicacionPendiente.ubicacion.longitud.toFixed(7)}
          </Texto>
          <Texto cifras variante="cuerpoSm">
            Precisión: {q.ubicacionPendiente.ubicacion.precision_metros} m
            {q.ubicacionPendiente.distanciaMetros != null
              ? ` · Distancia al punto: ${q.ubicacionPendiente.distanciaMetros} m`
              : ''}
          </Texto>
        </Tarjeta>
      </Pantalla>
    );
  }

  if (q.permiso.estado !== 'concedido') {
    const denegado = q.permiso.estado === 'denegado';
    return (
      <Pantalla onVolver={q.volver} titulo={denegado ? 'Cámara no disponible' : 'Permiso de cámara'}>
        <AvisoPermiso
          codigoManual={q.codigoManual}
          denegado={denegado}
          marca={q.marca}
          ocupado={q.ocupado}
          onAbrirAjustes={q.permiso.abrirAjustes}
          onCambiarCodigoManual={q.setCodigoManual}
          onNoPermitir={q.permiso.denegar}
          onPermitir={q.permiso.solicitar}
          onRegistrarCodigoManual={q.registrarCodigoManual}
          onVolver={q.volver}
        />

        {q.error ? (
          <Aviso
            accion={
              q.error.requiereAjustes ? (
                <View style={estilos.accionesError}>
                  <Boton onPress={q.abrirAjustesUbicacion} tamano="sm" titulo="Abrir ajustes" variante="secundario" />
                  <Boton onPress={q.reintentar} tamano="sm" titulo="Reintentar" variante="secundario" />
                </View>
              ) : (
                <Boton onPress={q.reintentar} tamano="sm" titulo="Intentar de nuevo" variante="secundario" />
              )
            }
            texto={`${q.error.titulo} ${q.error.texto}`}
            tipo="error"
          />
        ) : null}
      </Pantalla>
    );
  }

  const mostrarEntradaManual = q.camaraFallida || q.entradaManual;

  return (
    <Pantalla
      onVolver={q.volver}
      pie={
        <>
          {!q.camaraFallida ? (
            <Boton
              deshabilitado={q.ocupado}
              onPress={q.alternarEntradaManual}
              titulo={q.entradaManual ? 'Usar cámara' : 'Escribir código manualmente'}
              variante="secundario"
            />
          ) : null}
          <Boton deshabilitado={q.ocupado} onPress={q.volver} titulo="Cancelar" variante="secundario" />
          {__DEV__ ? (
            <Boton onPress={() => setPruebasAbiertas(true)} tamano="sm" titulo="Más casos de prueba" variante="fantasma" />
          ) : null}
        </>
      }
      titulo="Escanear QR"
    >
      <Texto variante="subencabezado">{TITULO_MARCA[q.marca]}</Texto>

      {mostrarEntradaManual ? (
        <Tarjeta>
          <Texto variante="etiqueta">{q.camaraFallida ? 'Cámara no disponible' : 'Código manual'}</Texto>
          <Texto tono="suave" variante="cuerpoSm">
            {q.camaraFallida
              ? 'No pudimos iniciar la cámara en este dispositivo. Escribe el código que muestra el responsable para registrar tu asistencia.'
              : 'Escribe el código que muestra el responsable para registrar tu asistencia sin usar la cámara.'}
          </Texto>
          <CampoTexto
            autoCapitalize="none"
            autoCorrect={false}
            editable={!q.ocupado}
            etiqueta="Escribe el código que muestra el responsable"
            onChangeText={q.setCodigoManual}
            onSubmitEditing={q.registrarCodigoManual}
            placeholder="Ej. asistencia-demo"
            returnKeyType="done"
            value={q.codigoManual}
          />
          <Boton
            cargando={q.ocupado}
            deshabilitado={!q.codigoManual.trim() || q.ocupado}
            onPress={q.registrarCodigoManual}
            titulo="Registrar"
          />
        </Tarjeta>
      ) : (
        <VisorCamara
          fase={q.fase}
          onCodigoLeido={q.procesarCodigo}
          onErrorCamara={q.marcarCamaraFallida}
        />
      )}

      {q.error ? (
        <Aviso
          accion={
            q.error.requiereAjustes ? (
              <View style={estilos.accionesError}>
                <Boton onPress={q.abrirAjustesUbicacion} tamano="sm" titulo="Abrir ajustes" variante="secundario" />
                <Boton
                  onPress={q.reintentar}
                  tamano="sm"
                  titulo={mostrarEntradaManual ? 'Reintentar' : 'Volver a escanear'}
                  variante="secundario"
                />
              </View>
            ) : (
              <Boton
                onPress={q.reintentar}
                tamano="sm"
                titulo={mostrarEntradaManual ? 'Intentar de nuevo' : 'Volver a escanear'}
                variante="secundario"
              />
            )
          }
          texto={`${q.error.titulo} ${q.error.texto}`}
          tipo="error"
        />
      ) : null}

      <Texto centrado tono="suave" variante="leyenda">
        Si no puedes escanear, el responsable puede registrar tu asistencia manualmente.
      </Texto>

      {__DEV__ ? (
        <HojaAcciones
          acciones={[
            { etiqueta: 'Código vencido', icono: 'reloj', peligro: true, onPress: () => q.escanear('EXPIRADO') },
            { etiqueta: 'Código revocado', icono: 'cancelar', peligro: true, onPress: () => q.escanear('REVOCADO') },
            { etiqueta: 'Sin permiso de cámara', icono: 'camara', peligro: true, onPress: q.permiso.denegar },
            {
              etiqueta: 'Cámara bloqueada (2 veces · Ajustes)',
              icono: 'alerta',
              peligro: true,
              onPress: q.permiso.simularBloqueado,
            },
            ...(q.jornada.gps_habilitado
              ? [
                  { etiqueta: 'Fuera del radio (350 m)', icono: 'lugar' as const, peligro: true, onPress: () => q.escanear('VALIDO', 'fuera_radio') },
                  { etiqueta: 'Poca precisión (120 m)', icono: 'alerta' as const, peligro: true, onPress: () => q.escanear('VALIDO', 'poca_precision') },
                  { etiqueta: 'Sin señal GPS (tiempo agotado)', icono: 'reloj' as const, peligro: true, onPress: () => q.escanear('VALIDO', 'sin_senal') },
                  { etiqueta: 'Ubicación sin permiso', icono: 'cerrar' as const, peligro: true, onPress: () => q.escanear('VALIDO', 'sin_permiso') },
                ]
              : []),
          ]}
          onCerrar={() => setPruebasAbiertas(false)}
          visible={pruebasAbiertas}
        />
      ) : null}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  accionesError: {
    gap: espaciados.xs,
  },
});
