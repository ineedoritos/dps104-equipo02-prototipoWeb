import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { Encabezado } from '@/components/ui/Encabezado';
import { Estado } from '@/components/ui/Estado';
import { HojaAcciones } from '@/components/ui/HojaAcciones';
import { Icono } from '@/components/ui/Icono';
import { ResumenJornada } from '@/components/jornadas/resumen-jornada';
import {
  cancelarJornada,
  contarPendientesValidacion,
  derivarEstadoJornada,
  obtenerGrupoPorId,
  obtenerJornadaPorId,
  obtenerMiRolEnGrupo,
  obtenerResumenAsistenciaJornada,
  suscribirStore,
} from '@/lib/gruposStore';
import {
  contarPendientes,
  obtenerSolicitudesDeJornada,
  suscribirRevisiones,
} from '@/lib/revisionesStore';
import {
  colores,
  espaciados,
  forma,
  fuentes,
  interletrado,
  radios,
  tamanos,
  tipografia,
} from '@/lib/tema';
import {
  type Jornada,
} from '@/types/dominio';

export default function DetalleJornadaScreen() {
  const router = useRouter();
  const { grupoId, jornadaId } = useLocalSearchParams<{
    grupoId: string;
    jornadaId: string;
  }>();

  const [jornada, setJornada] = useState<Jornada | undefined>(() =>
    jornadaId ? obtenerJornadaPorId(jornadaId) : undefined,
  );
  const [resumen, setResumen] = useState(() =>
    jornadaId
      ? obtenerResumenAsistenciaJornada(jornadaId)
      : { presentes: 0, ausentesJustificadas: 0, sinRegistrar: 0, totalParticipantes: 0 },
  );
  const [modalCancelar, setModalCancelar] = useState(false);
  const [hojaAbierta, setHojaAbierta] = useState(false);
  const [totalSolicitudes, setTotalSolicitudes] = useState(() =>
    jornadaId ? obtenerSolicitudesDeJornada(jornadaId).length : 0,
  );
  const [pendientesRevision, setPendientesRevision] = useState(() =>
    jornadaId ? contarPendientes(jornadaId) : 0,
  );
  const grupo = grupoId ? obtenerGrupoPorId(grupoId) : undefined;
  const rol = grupoId ? obtenerMiRolEnGrupo(grupoId) : null;

  const recargar = useCallback(() => {
    if (!jornadaId) {
      return;
    }
    setJornada(obtenerJornadaPorId(jornadaId));
    setResumen(obtenerResumenAsistenciaJornada(jornadaId));
    setTotalSolicitudes(obtenerSolicitudesDeJornada(jornadaId).length);
    setPendientesRevision(contarPendientes(jornadaId));
  }, [jornadaId]);

  useFocusEffect(
    useCallback(() => {
      recargar();
      const desuscribirStore = suscribirStore(recargar);
      const desuscribirRev = suscribirRevisiones(recargar);
      return () => {
        desuscribirStore();
        desuscribirRev();
      };
    }, [recargar]),
  );

  if (!grupo || !jornada || rol !== 'responsable') {
    return (
      <SafeAreaView edges={['bottom']} style={styles.pantalla}>
        <Encabezado
          derecha={
            null
          }
          onVolver={() => router.back()}
          titulo="Detalle de jornada"
        />
        <View style={styles.contenido}>
          <Aviso
            accion={
              <Boton
                onPress={() => router.replace('/(tabs)')}
                tamano="sm"
                titulo="Ir a Mis grupos"
                variante="secundario"
              />
            }
            texto="No tienes permiso para gestionar esta jornada o ya no está disponible."
            tipo="error"
          />
        </View>
      </SafeAreaView>
    );
  }

  const estado = derivarEstadoJornada(jornada);

  const esQR = jornada.modalidad_asistencia === 'qr';
  const pendientesValidacion = contarPendientesValidacion(jornada.id);
  const puedeMostrarQR = esQR && estado === 'en_curso' && !jornada.cancelada;
  const puedePasarLista =
    !jornada.cancelada && (estado === 'en_curso' || estado === 'finalizada');

  const manejarConfirmarCancelacion = () => {
    cancelarJornada(jornada.id);
    setModalCancelar(false);
    recargar();
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.pantalla}>
      <Encabezado
        derecha={
          !jornada.cancelada ? (
            <Pressable
              accessibilityLabel="Más acciones"
              accessibilityRole="button"
              onPress={() => setHojaAbierta(true)}
              style={styles.botonIcono}
            >
              <Icono color={colores.tinta} nombre="mas" tamano={22} />
            </Pressable>
          ) : null
        }
        onVolver={() => router.back()}
        titulo="Detalle de jornada"
      />

      <ScrollView contentContainerStyle={styles.contenido} showsVerticalScrollIndicator={false}>

        <>
          {jornada.cancelada ? (
            <Aviso
              texto="Jornada cancelada: sus registros no cuentan en los totales ni admiten nuevas marcas."
              tipo="error"
            />
          ) : null}

          <ResumenJornada
            jornada={jornada}
            pendientesValidacion={pendientesValidacion}
            resumen={resumen}
          />

          {totalSolicitudes > 0 ? (
            <Pressable
              accessibilityLabel={`Solicitudes de revisión, ${pendientesRevision} ${pendientesRevision === 1 ? 'pendiente' : 'pendientes'}`}
              accessibilityRole="button"
              onPress={() =>
                router.push({
                  pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/revisiones',
                  params: { grupoId: grupo.id, jornadaId: jornada.id },
                })
              }
              style={({ pressed }) => [
                styles.filaRevisiones,
                pressed && styles.filaPresionada,
              ]}
            >
              <View
                style={[
                  styles.iconoRevisiones,
                  {
                    backgroundColor: pendientesRevision > 0 ? forma.peach : forma.mint,
                  },
                ]}
              >
                <Icono
                  color={pendientesRevision > 0 ? forma.peachInk : forma.mintInk}
                  nombre={pendientesRevision > 0 ? 'alerta' : 'hecho'}
                  tamano={20}
                />
              </View>
              <View style={styles.textoRevisiones}>
                <Text style={styles.tituloRevisiones}>Solicitudes de revisión</Text>
                <Text style={styles.subtituloRevisiones}>
                  {pendientesRevision > 0
                    ? 'Reclamos de participantes por revisar'
                    : 'Todas las solicitudes fueron atendidas'}
                </Text>
              </View>
              <Estado
                etiqueta={
                  pendientesRevision > 0
                    ? `${pendientesRevision} ${pendientesRevision === 1 ? 'pendiente' : 'pendientes'}`
                    : 'Al día'
                }
                tono={pendientesRevision > 0 ? 'pendiente' : 'resuelta'}
              />
              <Icono color={forma.muted} nombre="avanzar" tamano={18} />
            </Pressable>
          ) : null}

          <View style={styles.acciones}>
            {puedeMostrarQR ? (
              <Boton
                onPress={() =>
                  router.push({
                    pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/mostrar-qr',
                    params: { grupoId: grupo.id, jornadaId: jornada.id },
                  })
                }
                titulo="Mostrar QR"
              />
            ) : null}

            {puedePasarLista ? (
              <Boton
                onPress={() =>
                  router.push({
                    pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/asistencia',
                    params: { grupoId: grupo.id, jornadaId: jornada.id },
                  })
                }
                titulo={esQR ? 'Ver asistencia y corregir' : 'Pasar lista'}
                variante={puedeMostrarQR ? 'secundario' : 'primario'}
              />
            ) : null}

            {!jornada.cancelada && estado === 'programada' ? (
              <Aviso
                texto="La jornada aún está programada. Podrás registrar asistencia cuando inicie su horario."
                tipo="info"
              />
            ) : null}

          </View>

        </>
      </ScrollView>

      <HojaAcciones
        acciones={[
          {
            etiqueta: 'Editar jornada',
            icono: 'editar',
            onPress: () =>
              router.push({
                pathname: '/grupos/[grupoId]/jornadas/crear',
                params: { grupoId: grupo.id, jornadaId: jornada.id },
              }),
          },
          {
            etiqueta: 'Cancelar jornada',
            icono: 'cancelar',
            peligro: true,
            onPress: () => setModalCancelar(true),
          },
        ]}
        onCerrar={() => setHojaAbierta(false)}
        visible={hojaAbierta}
      />
      <Modal
        animationType="fade"
        onRequestClose={() => setModalCancelar(false)}
        transparent
        visible={modalCancelar}
      >
        <View style={styles.veloModal}>
          <View style={styles.tarjetaModal}>
            <Text style={styles.tituloModal}>¿Cancelar esta jornada?</Text>
            <Text style={styles.cuerpoModal}>
              Sus registros existentes se conservarán como referencia, pero quedarán excluidos de los
              reportes y no se podrán registrar nuevas asistencias.
            </Text>
            <View style={styles.botonesModal}>
              <View style={styles.colBotonModal}>
                <Boton
                  onPress={() => setModalCancelar(false)}
                  titulo="Volver"
                  variante="secundario"
                />
              </View>
              <View style={styles.colBotonModal}>
                <Boton
                  onPress={manejarConfirmarCancelacion}
                  titulo="Sí, cancelar"
                  variante="peligro"
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    backgroundColor: colores.papel,
    flex: 1,
  },
  botonIcono: {
    alignItems: 'center',
    height: tamanos.toque,
    justifyContent: 'center',
    width: tamanos.toque,
  },
  contenido: {
    gap: espaciados.lg,
    padding: espaciados.lg,
    paddingBottom: espaciados.xxxl,
  },
  textoCarga: {
    color: colores.tintaSuave,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
  },
  acciones: {
    gap: espaciados.md,
  },
  filaRevisiones: {
    alignItems: 'center',
    backgroundColor: forma.paper,
    borderRadius: radios.tarjeta,
    flexDirection: 'row',
    gap: espaciados.md,
    minHeight: tamanos.fila,
    paddingHorizontal: espaciados.lg,
    paddingVertical: espaciados.md,
  },
  filaPresionada: {
    transform: [{ scale: 0.98 }],
  },
  iconoRevisiones: {
    alignItems: 'center',
    borderRadius: radios.pill,
    height: tamanos.objetivo,
    justifyContent: 'center',
    width: tamanos.objetivo,
  },
  textoRevisiones: {
    flex: 1,
    gap: 2,
  },
  tituloRevisiones: {
    color: forma.ink,
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.cuerpoSm,
  },
  subtituloRevisiones: {
    color: forma.muted,
    fontFamily: fuentes.normal,
    fontSize: tipografia.micro,
  },
  filaBotonesFoto: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciados.xs,
  },
  veloModal: {
    alignItems: 'center',
    backgroundColor: colores.velo,
    flex: 1,
    justifyContent: 'center',
    padding: espaciados.lg,
  },
  tarjetaModal: {
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    gap: espaciados.md,
    padding: espaciados.lg,
    width: '100%',
  },
  tituloModal: {
    color: colores.tinta,
    fontSize: tipografia.tituloSm,
    letterSpacing: interletrado.tituloSm,
    fontFamily: fuentes.fuerte,
  },
  cuerpoModal: {
    color: colores.tintaSuave,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
    lineHeight: 20,
  },
  botonesModal: {
    flexDirection: 'row',
    gap: espaciados.sm,
    marginTop: espaciados.xs,
  },
  colBotonModal: {
    flex: 1,
  },
});
