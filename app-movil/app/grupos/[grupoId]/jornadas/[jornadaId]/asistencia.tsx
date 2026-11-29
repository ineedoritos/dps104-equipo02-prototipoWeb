import { Encabezado } from '@/components/ui/Encabezado';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FilaAsistencia, type BorradorFila } from '@/components/jornadas/fila-asistencia';
import { obtenerFotosDeJornada, retirarFoto, suscribirFotos } from '@/lib/fotosStore';
import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { PieAccion } from '@/components/ui/PieAccion';
import { horaEnZona } from '@/lib/fecha';
import {
  aprobarAsistencia,
  aprobarCompletos,
  guardarAsistenciasManual,
  obtenerAsistenciasDeJornada,
  obtenerGrupoPorId,
  obtenerJornadaPorId,
  obtenerMiRolEnGrupo,
  obtenerParticipantesActivos,
  obtenerSesionActual,
  suscribirStore,
  tieneHorasIncompletas,
} from '@/lib/gruposStore';
import { cifrasTabulares, colores, espaciados, forma, fuentes, interletrado, radios, tipografia } from '@/lib/tema';
import { ErrorDominio, type Asistencia, type EstadoAsistencia, type IntegranteConUsuario } from '@/types/dominio';


function formatearResumenHoras(registro?: Asistencia): string | null {
  if (!registro || registro.estado !== 'presente' || !registro.hora_entrada) {
    return null;
  }
  const entrada = horaEnZona(registro.hora_entrada).slice(0, 5);
  const salida = registro.hora_salida ? horaEnZona(registro.hora_salida).slice(0, 5) : 'pendiente';
  return `Entrada ${entrada} · Salida ${salida}`;
}

export default function AsistenciaManualScreen() {
  const router = useRouter();
  const { grupoId, jornadaId } = useLocalSearchParams<{
    grupoId: string;
    jornadaId: string;
  }>();

  const [participantes, setParticipantes] = useState<IntegranteConUsuario[]>(() =>
    grupoId ? obtenerParticipantesActivos(grupoId) : [],
  );
  const [borradores, setBorradores] = useState<Record<string, BorradorFila>>({});
  const [registrosMapa, setRegistrosMapa] = useState<Record<string, Asistencia>>({});
  const [fotos, setFotos] = useState(() => obtenerFotosDeJornada(jornadaId));
  useFocusEffect(useCallback(() => {
    const actualizar = () => setFotos(obtenerFotosDeJornada(jornadaId));
    actualizar();
    return suscribirFotos(actualizar);
  }, [jornadaId]));
  const [marcados, setMarcados] = useState<Record<string, true>>({});
  const [errorGuardar, setErrorGuardar] = useState('');
  const [avisoValidacion, setAvisoValidacion] = useState('');
  const [guardando, setGuardando] = useState(false);

  const sesionActual = obtenerSesionActual();
  const grupo = grupoId ? obtenerGrupoPorId(grupoId) : undefined;
  const rol = grupoId ? obtenerMiRolEnGrupo(grupoId) : null;
  const jornada = jornadaId ? obtenerJornadaPorId(jornadaId) : undefined;

  const estadoInicial = jornada?.modalidad_asistencia === 'manual' ? 'presente' : null;

  const sincronizarDesdeStore = useCallback(() => {
    if (!grupoId || !jornadaId) {
      return;
    }
    const lista = obtenerParticipantesActivos(grupoId);
    const registros = obtenerAsistenciasDeJornada(jornadaId);
    const mapa = new Map(registros.map((r) => [r.participante_id, r]));

    const siguiente: Record<string, BorradorFila> = {};
    const siguienteRegistros: Record<string, Asistencia> = {};
    for (const p of lista) {
      const reg = mapa.get(p.usuario_id);
      if (reg) {
        siguienteRegistros[p.usuario_id] = reg;
      }
      siguiente[p.usuario_id] = {
        estado: reg?.estado ?? estadoInicial,
        motivoAusencia: reg?.motivo_ausencia ?? '',
        teniaHorasRegistradas: Boolean(reg?.hora_entrada || reg?.hora_salida),
        resumenHoras: formatearResumenHoras(reg),
      };
    }

    setParticipantes(lista);
    setBorradores(siguiente);
    setMarcados({});
    setRegistrosMapa(siguienteRegistros);
  }, [estadoInicial, grupoId, jornadaId]);

  useFocusEffect(
    useCallback(() => {
      sincronizarDesdeStore();
      return suscribirStore(sincronizarDesdeStore);
    }, [sincronizarDesdeStore]),
  );

  const resumenVivo = useMemo(() => {
    let presentes = 0;
    let ausentes = 0;
    let justificadas = 0;

    for (const p of participantes) {
      const estado = borradores[p.usuario_id]?.estado ?? estadoInicial;
      if (estado === 'presente') {
        presentes += 1;
      } else if (estado === 'ausente') {
        ausentes += 1;
      } else if (estado === 'justificada') {
        justificadas += 1;
      }
    }
    return { presentes, ausentes, justificadas };
  }, [borradores, estadoInicial, participantes]);

  if (!grupo || !jornada || rol !== 'responsable') {
    return (
      <SafeAreaView edges={['bottom']} style={styles.pantalla}>
        <Encabezado onVolver={() => router.back()} titulo="Asistencia" />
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
            texto="Solo un responsable activo puede registrar o corregir asistencias."
            tipo="error"
          />
        </View>
      </SafeAreaView>
    );
  }

  const seleccionarEstado = (usuarioId: string, nuevoEstado: EstadoAsistencia) => {
    setErrorGuardar('');
    setMarcados((prev) => ({ ...prev, [usuarioId]: true }));
    setBorradores((prev) => {
      const actual = prev[usuarioId] ?? {
        estado: estadoInicial,
        motivoAusencia: '',
        teniaHorasRegistradas: false,
        resumenHoras: null,
      };
      const estadoFinal = estadoInicial === null && actual.estado === nuevoEstado ? null : nuevoEstado;
      return {
        ...prev,
        [usuarioId]: {
          ...actual,
          estado: estadoFinal,
          motivoAusencia: estadoFinal === 'justificada' ? actual.motivoAusencia : '',
        },
      };
    });
  };

  const cambiarMotivo = (usuarioId: string, texto: string) => {
    setErrorGuardar('');
    setBorradores((prev) => ({
      ...prev,
      [usuarioId]: {
        ...(prev[usuarioId] ?? {
          estado: 'justificada',
          motivoAusencia: '',
          teniaHorasRegistradas: false,
          resumenHoras: null,
        }),
        motivoAusencia: texto,
      },
    }));
  };

  const construirCambios = (ajustarHorasDe?: string) =>
    participantes.filter(({ usuario_id }) =>
      ajustarHorasDe === undefined ||
      usuario_id === ajustarHorasDe ||
      registrosMapa[usuario_id] ||
      marcados[usuario_id],
    ).map((p) => {
      const b = borradores[p.usuario_id];
      return {
        participanteId: p.usuario_id,
        estado: b ? b.estado : estadoInicial,
        motivoAusencia: b?.motivoAusencia ?? '',
      };
    });

  const manejarGuardar = () => {
    setErrorGuardar('');
    setGuardando(true);
    try {
      guardarAsistenciasManual(jornada.id, construirCambios());
      router.back();
    } catch (error) {
      if (error instanceof ErrorDominio) {
        setErrorGuardar(error.message);
      } else {
        setErrorGuardar('No pudimos guardar los cambios de asistencia. Intenta de nuevo.');
      }
    } finally {
      setGuardando(false);
    }
  };

  const irAAjustarHoras = (participanteId: string) => {
    setErrorGuardar('');
    try {
      guardarAsistenciasManual(jornada.id, construirCambios(participanteId));
      router.push({
        pathname: '/grupos/[grupoId]/jornadas/[jornadaId]/ajustar-horas',
        params: {
          grupoId: grupo.id,
          jornadaId: jornada.id,
          participanteId,
        },
      });
    } catch (error) {
      if (error instanceof ErrorDominio) {
        setErrorGuardar(error.message);
      } else {
        setErrorGuardar('Corrige los motivos pendientes antes de ajustar horas.');
      }
    }
  };

  const subtituloModalidad =
    jornada.modalidad_asistencia === 'qr'
      ? 'Registrada por QR · corrección excepcional'
      : jornada.control_horas
        ? 'Manual · con horas'
        : 'Manual · sin horas';

  const completosAprobables = jornada.requiere_validacion
    ? participantes.filter((p) => {
        const reg = registrosMapa[p.usuario_id];
        return (
          reg &&
          reg.estado_validacion === 'pendiente' &&
          p.usuario_id !== sesionActual?.id &&
          !tieneHorasIncompletas(jornada, reg)
        );
      }).length
    : 0;

  const manejarAprobarUno = (asistenciaId: string) => {
    setErrorGuardar('');
    setAvisoValidacion('');
    try {
      aprobarAsistencia(asistenciaId);
      setAvisoValidacion('Registro aprobado.');
      sincronizarDesdeStore();
    } catch (error) {
      setErrorGuardar(
        error instanceof ErrorDominio
          ? error.message
          : 'No pudimos aprobar el registro. Intenta de nuevo.',
      );
    }
  };

  const manejarAprobarCompletos = () => {
    setErrorGuardar('');
    setAvisoValidacion('');
    try {
      const { aprobados, omitidos } = aprobarCompletos(jornada.id);
      setAvisoValidacion(
        omitidos > 0
          ? `Aprobados: ${aprobados} · Omitidos por horas incompletas o propios: ${omitidos}.`
          : `Se aprobaron ${aprobados} ${aprobados === 1 ? 'registro completo' : 'registros completos'}.`,
      );
      sincronizarDesdeStore();
    } catch (error) {
      setErrorGuardar(
        error instanceof ErrorDominio
          ? error.message
          : 'No pudimos aprobar los registros completos. Intenta de nuevo.',
      );
    }
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.pantalla}>
      <Encabezado onVolver={() => router.back()} titulo="Asistencia y correcciones" />

      <FlatList
        contentContainerStyle={styles.contenido}
        data={participantes}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(integrante) => integrante.id}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.cabeceraLista}>
            <View style={styles.cabecera}>
              <Text style={styles.tituloJornada}>{jornada.titulo}</Text>
              <Text style={[styles.subtituloJornada, cifrasTabulares]}>
                {horaEnZona(jornada.inicio_en).slice(0, 5)} – {horaEnZona(jornada.fin_en).slice(0, 5)} ·{' '}
                {subtituloModalidad}
              </Text>
              <Text style={styles.leyenda}>
                P presente · A ausente · J justificada
                {estadoInicial === 'presente'
                  ? ' · Marca las excepciones y guarda la lista.'
                  : ' · Sin marca = sin registro.'}
              </Text>
              {jornada.requiere_validacion ? (
                <Text style={styles.notaValidacionCabecera}>
                  Validación previa activa: los registros nuevos o modificados quedan pendientes hasta aprobarse.
                </Text>
              ) : (
                <Text style={styles.notaValidacionCabecera}>
                  Esta jornada no exige validación previa.
                </Text>
              )}
            </View>

            {jornada.requiere_validacion && participantes.length > 0 ? (
              <Boton
                deshabilitado={completosAprobables === 0 || jornada.cancelada}
                icono="hecho"
                onPress={manejarAprobarCompletos}
                titulo={`Aprobar los completos (${completosAprobables})`}
                variante="secundario"
              />
            ) : null}

            {avisoValidacion ? <Aviso texto={avisoValidacion} tipo="exito" /> : null}

            {errorGuardar ? <Aviso texto={errorGuardar} tipo="error" /> : null}
          </View>
        }
        ListEmptyComponent={
            <EstadoVacio
              descripcion="Agrega integrantes con rol participante al grupo para poder pasar lista."
              icono="gente"
              titulo="Este grupo no tiene participantes activos"
            />
        }
        renderItem={({ item: integrante }) => (
          <FilaAsistencia
            borrador={borradores[integrante.usuario_id]}
            cambiarMotivo={cambiarMotivo}
            evidencias={fotos.filter((foto) => foto.autor_id === integrante.usuario_id)}
            integrante={integrante}
            irAAjustarHoras={irAAjustarHoras}
            jornada={jornada}
            manejarAprobarUno={manejarAprobarUno}
            onRetirarFoto={(id) => {
              try {
                retirarFoto(id);
              } catch (error) {
                setErrorGuardar(error instanceof ErrorDominio ? error.message : 'No pudimos retirar la foto.');
              }
            }}
            registro={registrosMapa[integrante.usuario_id]}
            seleccionarEstado={seleccionarEstado}
            usuarioActualId={sesionActual?.id}
          />
        )}
      />

      {participantes.length > 0 ? (
        <PieAccion>
          <Text style={[styles.resumenPie, cifrasTabulares]}>
            {resumenVivo.presentes} presentes · {resumenVivo.ausentes} ausentes ·{' '}
            {resumenVivo.justificadas} justificadas
          </Text>
          <Boton
            cargando={guardando}
            deshabilitado={jornada.cancelada}
            onPress={manejarGuardar}
            titulo="Guardar cambios"
          />
        </PieAccion>
      ) : null}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  pantalla: {
    backgroundColor: colores.papel,
    flex: 1,
  },
  contenido: {
    gap: espaciados.md,
    padding: espaciados.lg,
    paddingBottom: espaciados.xxl,
  },
  cabecera: {
    backgroundColor: colores.superficie,
    borderRadius: radios.tarjeta,
    gap: espaciados.xs,
    padding: espaciados.lg,
  },
  tituloJornada: {
    color: colores.tinta,
    fontSize: tipografia.tituloSm,
    letterSpacing: interletrado.tituloSm,
    fontFamily: fuentes.fuerte,
  },
  subtituloJornada: {
    color: colores.tintaSuave,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
  },
  leyenda: {
    color: colores.tintaTenue,
    fontFamily: fuentes.normal,
    fontSize: tipografia.micro,
    marginTop: espaciados.xs,
  },
  textoCarga: {
    color: colores.tintaSuave,
    fontFamily: fuentes.normal,
    fontSize: tipografia.cuerpoSm,
  },
  cabeceraLista: {
    gap: espaciados.md,
  },
  pie: {
    backgroundColor: colores.superficie,
    borderTopColor: colores.borde,
    borderTopWidth: 1,
    gap: espaciados.sm,
    padding: espaciados.lg,
  },
  resumenPie: {
    color: colores.tintaSuave,
    fontSize: tipografia.cuerpoSm,
    fontFamily: fuentes.medio,
    textAlign: 'center',
  },
  notaValidacionCabecera: {
    color: forma.muted,
    fontFamily: fuentes.normal,
    fontSize: tipografia.micro,
    lineHeight: 16,
  },
});
