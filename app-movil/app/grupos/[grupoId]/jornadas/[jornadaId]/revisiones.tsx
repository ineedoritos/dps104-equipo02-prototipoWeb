import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { Dialogo } from '@/components/ui/Dialogo';
import { AvisoConsulta, EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { contenidoLista, Pantalla } from '@/components/ui/Pantalla';
import { Texto } from '@/components/ui/Texto';
import { RevisionCard } from '@/features/jornadas/components/RevisionCard';
import { useRevisiones } from '@/features/jornadas/hooks/useRevisiones';
import { fechaCorta } from '@/lib/formato';
import { rutas } from '@/lib/rutas';
import { espaciados } from '@/lib/tema';

/** 20 · Solicitudes de revision y 20a · Resolver revision (dialogo). */
export default function RevisionesScreen() {
  const router = useRouter();
  const r = useRevisiones();
  const { jornada, activa } = r;

  if (!jornada || !r.esResponsable) {
    return (
      <Pantalla onVolver={r.volver} titulo="Solicitudes de revisión">
        <AvisoSinAcceso texto="Solo un responsable puede revisar las solicitudes de esta jornada." />
      </Pantalla>
    );
  }

  const ids = { grupoId: r.grupoId, jornadaId: r.jornadaId };
  const editable = !jornada.cancelada;

  return (
    <Pantalla desplazable={false} onVolver={r.volver} titulo="Solicitudes de revisión">
      <FlatList
        contentContainerStyle={contenidoLista}
        data={r.solicitudes}
        keyExtractor={(s) => s.id}
        ListEmptyComponent={
          <EstadoConsulta consulta={r.consulta}>
            {() => (
              <EstadoVacio
                descripcion="Cuando un participante pida revisar su registro, la solicitud aparecerá aquí."
                icono="hecho"
                titulo="Sin solicitudes"
              />
            )}
          </EstadoConsulta>
        }
        ListHeaderComponent={
          <View style={estilos.cabecera}>
            <Texto tono="suave" variante="cuerpoSm">
              {jornada.titulo} · {fechaCorta(jornada.inicio_en)}
            </Texto>
            {r.solicitudes.length > 0 ? <AvisoConsulta consulta={r.consulta} /> : null}
            {!editable ? <Aviso texto="La jornada fue cancelada; las solicitudes son de solo lectura." tipo="info" /> : null}
          </View>
        }
        renderItem={({ item }) => (
          <RevisionCard
            nombre={item.nombre}
            onPress={editable && item.estado === 'pendiente' ? () => r.abrir(item) : undefined}
            solicitud={item}
          />
        )}
        showsVerticalScrollIndicator={false}
        style={estilos.lista}
      />

      <Dialogo
        acciones={
          <>
            <Boton
              cargando={r.resolviendo}
              deshabilitado={!r.puedeResolver}
              onPress={() => r.resolver('resuelta')}
              titulo="Resolver"
            />
            <Boton deshabilitado={r.resolviendo} onPress={() => r.resolver('rechazada')} titulo="Rechazar" variante="peligro" />
            <Boton onPress={r.cerrar} titulo="Cancelar" variante="fantasma" />
          </>
        }
        descripcion={activa ? `Motivo: ${activa.motivo_solicitud}` : undefined}
        onCerrar={r.cerrar}
        titulo={activa ? `Resolver · ${activa.nombre}` : 'Resolver revisión'}
        visible={Boolean(activa)}
      >
        <Boton
          icono="lista"
          onPress={() => {
            if (!activa) return;
            r.cerrar();
            router.push(
              r.puedeAjustarHoras
                ? rutas.fichaParticipante(ids, activa.participante_id)
                : rutas.asistencia(ids, { solicitudId: activa.id, participanteId: activa.participante_id }),
            );
          }}
          tamano="sm"
          titulo="Corregir asistencia / ajustar horas"
          variante="secundario"
        />
        <CampoTexto
          error={r.error || undefined}
          etiqueta="Motivo de resolución"
          maxLength={500}
          multilinea
          onChangeText={r.cambiarMotivo}
          placeholder="Ej. Se corrigió la hora de salida."
          value={r.motivo}
        />
        {!r.puedeResolver ? (
          <Texto tono="suave" variante="leyenda">
            Para marcarla como resuelta, primero corrige la asistencia o las horas. Si no procede, recházala con un motivo.
          </Texto>
        ) : null}
      </Dialogo>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  lista: {
    flex: 1,
  },
  cabecera: {
    gap: espaciados.sm,
  },
});
