import * as Haptics from 'expo-haptics';
import { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Dialogo } from '@/components/ui/Dialogo';
import { Icono } from '@/components/ui/Icono';
import { formatearFecha, horaEnZona } from '@/lib/fecha';
import {
  etiquetaOrigenFoto,
  obtenerNombreAutorFoto,
  resolverImagenEvidencia,
} from '@/lib/fotosStore';
import {
  cifrasTabulares,
  espaciados,
  forma,
  fuentes,
  interletrado,
  radios,
  tamanos,
  tipografia,
} from '@/lib/tema';
import type { FotoJornada } from '@/types/dominio';

export interface GaleriaFotosProps {
  fotos: FotoJornada[];
  puedeAgregar: boolean;
  esResponsable: boolean;
  puedeEliminar?: boolean;
  motivoBloqueoAgregar?: string;
  cargandoAgregar?: boolean;
  onAgregarFoto?: () => void;
  onRetirarFoto?: (fotoId: string) => void;
  onEliminarFotos?: (fotoIds: string[]) => void;
}

function vibrarSeleccion(inicial: boolean): void {
  if (Platform.OS === 'web') {
    return;
  }
  if (inicial) {
    const efecto =
      Platform.OS === 'android'
        ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press)
        : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    void efecto.catch(() => undefined);
    return;
  }
  void Haptics.selectionAsync().catch(() => undefined);
}

export function GaleriaFotos({
  fotos,
  puedeAgregar,
  esResponsable,
  puedeEliminar = esResponsable,
  motivoBloqueoAgregar,
  cargandoAgregar = false,
  onAgregarFoto,
  onRetirarFoto,
  onEliminarFotos,
}: GaleriaFotosProps) {
  const [anchoContenedor, setAnchoContenedor] = useState(0);
  const [fotoActiva, setFotoActiva] = useState<FotoJornada | null>(null);
  const [confirmarRetiro, setConfirmarRetiro] = useState(false);
  const [seleccionadas, setSeleccionadas] = useState<string[]>([]);
  const [confirmarLote, setConfirmarLote] = useState(false);

  const anchoCelda = Math.max(1, Math.floor((anchoContenedor - espaciados.xs * 2) / 3));
  const habilitadoEliminar = Boolean(puedeEliminar && (onEliminarFotos || onRetirarFoto));
  const idsDisponibles = new Set(fotos.map((f) => f.id));
  const seleccionVigentes = habilitadoEliminar
    ? seleccionadas.filter((id) => idsDisponibles.has(id))
    : [];
  const enSeleccion = seleccionVigentes.length > 0;
  const todasSeleccionadas = fotos.length > 0 && seleccionVigentes.length === fotos.length;

  const limpiarSeleccion = () => {
    setSeleccionadas([]);
    setConfirmarLote(false);
  };

  const alternarSeleccion = (fotoId: string, inicial = false) => {
    vibrarSeleccion(inicial);
    setSeleccionadas((actual) => {
      const vigentes = actual.filter((id) => idsDisponibles.has(id));
      return vigentes.includes(fotoId)
        ? vigentes.filter((id) => id !== fotoId)
        : [...vigentes, fotoId];
    });
  };

  const alternarTodas = () => {
    vibrarSeleccion(false);
    setSeleccionadas(todasSeleccionadas ? [] : fotos.map((f) => f.id));
  };

  const cerrarModal = () => {
    setFotoActiva(null);
    setConfirmarRetiro(false);
  };

  const confirmarRetirarFoto = () => {
    if (!fotoActiva) {
      return;
    }
    const id = fotoActiva.id;
    cerrarModal();
    if (onEliminarFotos) {
      onEliminarFotos([id]);
    } else {
      onRetirarFoto?.(id);
    }
  };

  const confirmarEliminarLote = () => {
    const ids = [...seleccionVigentes];
    limpiarSeleccion();
    if (ids.length === 0) {
      return;
    }
    if (onEliminarFotos) {
      onEliminarFotos(ids);
      return;
    }
    ids.forEach((id) => onRetirarFoto?.(id));
  };

  return (
    <View style={styles.contenedor} onLayout={(event) => setAnchoContenedor(event.nativeEvent.layout.width)}>
      {enSeleccion ? (
        <View style={styles.barraSeleccion}>
          <View style={styles.cabeceraSeleccion}>
            <Text style={[styles.contadorSeleccion, cifrasTabulares]}>
              {seleccionVigentes.length === 1
                ? '1 fotografía seleccionada'
                : `${seleccionVigentes.length} fotografías seleccionadas`}
            </Text>
            <Pressable
              accessibilityLabel={todasSeleccionadas ? 'Deseleccionar todas' : 'Seleccionar todas'}
              accessibilityRole="button"
              hitSlop={4}
              onPress={alternarTodas}
              style={({ pressed }) => [styles.botonTodas, pressed && styles.presionado]}
            >
              <Text style={styles.textoTodas}>
                {todasSeleccionadas ? 'Ninguna' : 'Todas'}
              </Text>
            </Pressable>
          </View>
          <View style={styles.filaConfirmar}>
            <View style={styles.colConfirmar}>
              <Boton
                icono="cerrar"
                onPress={limpiarSeleccion}
                tamano="sm"
                titulo="Cancelar"
                variante="secundario"
              />
            </View>
            <View style={styles.colConfirmar}>
              <Boton
                icono="eliminar"
                onPress={() => setConfirmarLote(true)}
                tamano="sm"
                titulo={`Eliminar (${seleccionVigentes.length})`}
                variante="peligro"
              />
            </View>
          </View>
        </View>
      ) : null}

      {puedeAgregar || fotos.length > 0 ? (
        <View style={styles.cuadricula}>
          {puedeAgregar && !enSeleccion ? (
            <Pressable
              accessibilityLabel="Agregar foto"
              accessibilityRole="button"
              disabled={cargandoAgregar}
              onPress={onAgregarFoto}
              style={({ pressed }) => [
                styles.celdaAgregar,
                { height: anchoCelda, width: anchoCelda },
                pressed && styles.presionado,
              ]}
            >
              {cargandoAgregar ? (
                <ActivityIndicator color={forma.ink} size="small" />
              ) : (
                <>
                  <View style={styles.iconoAgregar}>
                    <Icono color={forma.ink} nombre="camara" tamano={21} />
                  </View>
                  <Text style={styles.textoAgregar}>Agregar foto</Text>
                </>
              )}
            </Pressable>
          ) : null}

          {fotos.map((foto) => {
            const autor = obtenerNombreAutorFoto(foto.autor_id);
            const fechaCorta = formatearFecha(foto.creado_en, {
              day: 'numeric',
              month: 'short',
            });
            const horaCorta = horaEnZona(foto.creado_en).slice(0, 5);
            const seleccionada = seleccionVigentes.includes(foto.id);

            return (
              <Pressable
                accessibilityHint={
                  habilitadoEliminar && !enSeleccion
                    ? 'Mantén presionado para seleccionar y eliminar'
                    : undefined
                }
                accessibilityLabel={`Ver foto de ${autor}, ${fechaCorta} ${horaCorta}`}
                accessibilityRole="button"
                accessibilityState={enSeleccion ? { selected: seleccionada } : undefined}
                delayLongPress={280}
                key={foto.id}
                onLongPress={() => {
                  if (habilitadoEliminar) {
                    alternarSeleccion(foto.id, !enSeleccion);
                  }
                }}
                onPress={() => {
                  if (enSeleccion) {
                    alternarSeleccion(foto.id);
                    return;
                  }
                  setConfirmarRetiro(false);
                  setFotoActiva(foto);
                }}
                style={({ pressed }) => [
                  styles.celdaFoto,
                  { width: anchoCelda },
                  pressed && styles.presionado,
                ]}
              >
                <View style={styles.marcoMiniatura}>
                  <Image
                    resizeMode="cover"
                    source={resolverImagenEvidencia(foto.ruta_storage)}
                    style={[
                      styles.miniatura,
                      { height: anchoCelda, width: anchoCelda },
                      seleccionada && styles.miniaturaSeleccionada,
                    ]}
                  />
                  {enSeleccion ? (
                    <View
                      style={[
                        styles.insigniaSeleccion,
                        seleccionada ? styles.insigniaActiva : styles.insigniaInactiva,
                      ]}
                    >
                      {seleccionada ? (
                        <Icono color={forma.onAction} nombre="marca" tamano={14} trazo={2.4} />
                      ) : null}
                    </View>
                  ) : null}
                </View>
                <Text numberOfLines={1} style={styles.autorMini}>
                  {autor}
                </Text>
                <Text numberOfLines={1} style={[styles.fechaMini, cifrasTabulares]}>
                  {fechaCorta} · {horaCorta}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {fotos.length === 0 ? (
        <View style={styles.tarjetaVacia}>
          <Text style={styles.textoVacio}>Todavía no hay fotos de esta jornada.</Text>
        </View>
      ) : null}

      {!puedeAgregar && motivoBloqueoAgregar ? (
        <Text style={styles.motivoBloqueo}>{motivoBloqueoAgregar}</Text>
      ) : null}

      <Dialogo
        acciones={
          <>
            <Boton
              icono="eliminar"
              onPress={confirmarEliminarLote}
              titulo={
                seleccionVigentes.length === 1
                  ? 'Sí, eliminar fotografía'
                  : `Sí, eliminar ${seleccionVigentes.length} fotografías`
              }
              variante="peligro"
            />
            <Boton
              onPress={() => setConfirmarLote(false)}
              titulo="Cancelar"
              variante="secundario"
            />
          </>
        }
        descripcion={
          esResponsable
            ? 'Las fotografías seleccionadas dejarán de verse para el grupo. Las asistencias no cambian.'
            : 'Las fotografías seleccionadas se quitarán de tus evidencias. Tu asistencia no cambia.'
        }
        onCerrar={() => setConfirmarLote(false)}
        titulo={
          seleccionVigentes.length === 1
            ? '¿Eliminar esta fotografía?'
            : `¿Eliminar ${seleccionVigentes.length} fotografías?`
        }
        visible={confirmarLote}
      />

      <Modal
        animationType="fade"
        onRequestClose={cerrarModal}
        transparent
        visible={Boolean(fotoActiva)}
      >
        <View style={styles.veloModal}>
          <View style={styles.tarjetaModal}>
            <View style={styles.cabeceraModal}>
              <Text style={styles.tituloModal}>Foto de evidencia</Text>
              <Pressable
                accessibilityLabel="Cerrar"
                accessibilityRole="button"
                onPress={cerrarModal}
                style={({ pressed }) => [styles.botonCerrar, pressed && styles.presionado]}
              >
                <Icono color={forma.ink} nombre="cerrar" tamano={20} />
              </Pressable>
            </View>

            {fotoActiva ? (
              <>
                <Image
                  resizeMode="cover"
                  source={resolverImagenEvidencia(fotoActiva.ruta_storage)}
                  style={styles.imagenAmpliada}
                />
                <View style={styles.metaModal}>
                  <Text style={styles.autorModal}>
                    {obtenerNombreAutorFoto(fotoActiva.autor_id)}
                  </Text>
                  <Text style={[styles.fechaModal, cifrasTabulares]}>
                    {formatearFecha(fotoActiva.creado_en, {
                      weekday: 'short',
                      day: 'numeric',
                      month: 'short',
                    })}{' '}
                    · {horaEnZona(fotoActiva.creado_en).slice(0, 5)}
                    {esResponsable ? ` · ${etiquetaOrigenFoto(fotoActiva.origen)}` : ''}
                  </Text>
                </View>

                {habilitadoEliminar ? (
                  confirmarRetiro ? (
                    <View style={styles.cajaConfirmar}>
                      <Text style={styles.textoConfirmar}>
                        {esResponsable
                          ? 'La foto deja de verse para el grupo. Las asistencias no cambian.'
                          : 'La fotografía se quitará de tus evidencias. Tu asistencia no cambia.'}
                      </Text>
                      <View style={styles.filaConfirmar}>
                        <View style={styles.colConfirmar}>
                          <Boton
                            onPress={() => setConfirmarRetiro(false)}
                            tamano="sm"
                            titulo="Cancelar"
                            variante="secundario"
                          />
                        </View>
                        <View style={styles.colConfirmar}>
                          <Boton
                            onPress={confirmarRetirarFoto}
                            tamano="sm"
                            titulo={esResponsable ? 'Sí, retirar' : 'Sí, eliminar'}
                            variante="peligro"
                          />
                        </View>
                      </View>
                    </View>
                  ) : (
                    <Boton
                      icono={esResponsable ? 'cancelar' : 'eliminar'}
                      onPress={() => setConfirmarRetiro(true)}
                      titulo={esResponsable ? 'Retirar foto' : 'Eliminar foto'}
                      variante="peligro"
                    />
                  )
                ) : null}
              </>
            ) : null}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  contenedor: {
    gap: espaciados.sm,
  },
  barraSeleccion: {
    backgroundColor: forma.paper,
    borderRadius: radios.tarjeta,
    gap: espaciados.sm,
    padding: espaciados.md,
  },
  cabeceraSeleccion: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: espaciados.sm,
  },
  contadorSeleccion: {
    color: forma.ink,
    flex: 1,
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.cuerpoSm,
  },
  botonTodas: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: tamanos.objetivo,
    paddingHorizontal: espaciados.sm,
  },
  textoTodas: {
    color: forma.blueInk,
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.cuerpoSm,
  },
  cuadricula: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: espaciados.xs,
  },
  celdaAgregar: {
    alignItems: 'center',
    backgroundColor: forma.paper,
    borderRadius: radios.md,
    gap: espaciados.xs,
    justifyContent: 'center',
    padding: espaciados.sm,
  },
  iconoAgregar: {
    alignItems: 'center',
    backgroundColor: forma.fill,
    borderRadius: radios.pill,
    height: tamanos.objetivo,
    justifyContent: 'center',
    width: tamanos.objetivo,
  },
  textoAgregar: {
    color: forma.ink,
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.micro,
    textAlign: 'center',
  },
  celdaFoto: {
    gap: 2,
    marginBottom: espaciados.xs,
  },
  marcoMiniatura: {
    position: 'relative',
  },
  miniatura: {
    backgroundColor: forma.fill,
    borderRadius: radios.md,
  },
  miniaturaSeleccionada: {
    borderColor: forma.action,
    borderWidth: 2,
  },
  insigniaSeleccion: {
    alignItems: 'center',
    borderRadius: radios.pill,
    height: tamanos.indicador,
    justifyContent: 'center',
    position: 'absolute',
    right: espaciados.xs + 2,
    top: espaciados.xs + 2,
    width: tamanos.indicador,
  },
  insigniaActiva: {
    backgroundColor: forma.action,
  },
  insigniaInactiva: {
    backgroundColor: forma.scrim,
    borderColor: forma.paper,
    borderWidth: 1.5,
  },
  autorMini: {
    color: forma.ink,
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.micro,
    marginTop: 2,
  },
  fechaMini: {
    color: forma.muted,
    fontFamily: fuentes.normal,
    fontSize: tipografia.micro,
  },
  presionado: {
    transform: [{ scale: 0.98 }],
  },
  tarjetaVacia: {
    backgroundColor: forma.paper,
    borderRadius: radios.tarjeta,
    padding: espaciados.lg,
  },
  textoVacio: {
    color: forma.muted,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
  },
  motivoBloqueo: {
    color: forma.muted,
    fontFamily: fuentes.normal,
    fontSize: tipografia.micro,
    lineHeight: 16,
  },
  veloModal: {
    alignItems: 'center',
    backgroundColor: forma.scrim,
    flex: 1,
    justifyContent: 'center',
    padding: espaciados.lg,
  },
  tarjetaModal: {
    backgroundColor: forma.paper,
    borderRadius: radios.modal,
    gap: espaciados.md,
    padding: espaciados.xl,
    width: '100%',
  },
  cabeceraModal: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  tituloModal: {
    color: forma.ink,
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.tituloSm,
    letterSpacing: interletrado.tituloSm,
  },
  botonCerrar: {
    alignItems: 'center',
    backgroundColor: forma.fill,
    borderRadius: radios.pill,
    height: tamanos.toque,
    justifyContent: 'center',
    width: tamanos.toque,
  },
  imagenAmpliada: {
    aspectRatio: 1,
    backgroundColor: forma.fill,
    borderRadius: radios.lg,
    width: '100%',
  },
  metaModal: {
    gap: 2,
  },
  autorModal: {
    color: forma.ink,
    fontFamily: fuentes.fuerte,
    fontSize: tipografia.cuerpo,
  },
  fechaModal: {
    color: forma.muted,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
  },
  cajaConfirmar: {
    backgroundColor: forma.rose,
    borderRadius: radios.lg,
    gap: espaciados.md,
    padding: espaciados.md,
  },
  textoConfirmar: {
    color: forma.roseInk,
    fontFamily: fuentes.medio,
    fontSize: tipografia.cuerpoSm,
    lineHeight: 20,
  },
  filaConfirmar: {
    flexDirection: 'row',
    gap: espaciados.sm,
  },
  colConfirmar: {
    flex: 1,
  },
});
