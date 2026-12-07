import { FlatList, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { ESTADO_ASISTENCIA, Estado } from '@/components/ui/Estado';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { FilaLista } from '@/components/ui/FilaLista';
import { contenidoLista, Pantalla } from '@/components/ui/Pantalla';
import { Texto } from '@/components/ui/Texto';
import { AsistenciaItem } from '@/features/jornadas/components/AsistenciaItem';
import { RevisionTrasAsistencia } from '@/features/jornadas/components/RevisionTrasAsistencia';
import { useAsistencia } from '@/features/jornadas/hooks/useAsistencia';
import { fechaCorta } from '@/lib/formato';
import { espaciados } from '@/lib/tema';

/** 09 · Asistencia y 09u · Asistencia actualizada. */
export default function AsistenciaScreen() {
  const a = useAsistencia();
  const { jornada, conteo } = a;

  if (!jornada || !a.esResponsable) {
    return (
      <Pantalla onVolver={a.volver} titulo="Asistencia">
        <AvisoSinAcceso texto="Solo un responsable puede registrar o corregir la asistencia." />
      </Pantalla>
    );
  }

  // 09u: confirma lo guardado; "Finalizar" vuelve a la jornada.
  if (a.guardado) {
    return (
      <Pantalla
        onVolver={a.enviando ? undefined : a.volver}
        pie={a.solicitudId ? undefined : <Boton deshabilitado={a.enviando} onPress={a.volver} titulo="Finalizar" />}
        titulo="Asistencia actualizada"
      >
        <Aviso
          texto={
            a.enviando
              ? 'Guardando los cambios…'
              : 'Cambios guardados. Cada participante ya ve su registro actualizado.'
          }
          tipo={a.enviando ? 'info' : 'exito'}
        />
        <View style={estilos.lista}>
          {a.visibles.map((p) => {
            const estado = a.estadoDe(p.usuario_id);
            const meta = estado ? ESTADO_ASISTENCIA[estado] : null;
            return (
              <FilaLista
                derecha={<Estado etiqueta={meta?.etiqueta ?? 'Sin registro'} tono={meta?.tono ?? 'sinRegistro'} />}
                key={p.id}
                onPress={() => a.abrirFicha(p.usuario_id)}
                subtitulo={a.faltaFotoDe(p.usuario_id) ? 'Falta foto' : undefined}
                titulo={p.usuario.nombre}
              />
            );
          })}
        </View>
        {a.solicitudId && !a.enviando ? <RevisionTrasAsistencia alTerminar={a.volver} /> : null}
      </Pantalla>
    );
  }

  const modalidad = jornada.modalidad_asistencia === 'qr' ? 'Registrada por QR; corrige solo excepciones.' : 'Marca las excepciones y guarda la lista.';

  return (
    <Pantalla
      desplazable={false}
      onVolver={a.volver}
      pie={
        a.visibles.length > 0 ? (
          <>
            <Texto centrado cifras tono="suave" variante="leyenda">
              {conteo.presentes} presentes · {conteo.ausentes + conteo.justificadas} ausentes · {conteo.sinRegistro} sin registrar
            </Texto>
            <Boton deshabilitado={jornada.cancelada} onPress={a.guardar} titulo="Guardar asistencia" />
            {jornada.requiere_validacion ? (
              <Boton
                deshabilitado={a.aprobables === 0 || jornada.cancelada || a.hayCambios}
                cargando={a.aprobando}
                onPress={a.aprobarRegistros}
                titulo={`Aprobar registros (${a.aprobables})`}
                variante="secundario"
              />
            ) : (
              <Texto centrado tono="suave" variante="leyenda">
                Esta jornada no pide validación: los registros cuentan al guardarse.
              </Texto>
            )}
          </>
        ) : undefined
      }
      titulo="Asistencia"
    >
      <FlatList
        contentContainerStyle={contenidoLista}
        data={a.visibles}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(p) => p.id}
        ListEmptyComponent={
          <EstadoVacio
            descripcion="Agrega participantes al grupo para poder pasar lista."
            icono="gente"
            titulo="No hay participantes activos"
          />
        }
        ListHeaderComponent={
          <View style={estilos.cabecera}>
            <Texto tono="suave" variante="cuerpoSm">
              {jornada.titulo} · {fechaCorta(jornada.inicio_en)}. {modalidad}
            </Texto>
            <Texto tono="suave" variante="leyenda">
              P presente · A ausente · J justificada. Toca un nombre para ver horas y validación.
            </Texto>
            {a.puedeVerTodos ? (
              // Viene de una solicitud de revision: solo se muestra a quien la pidio.
              <>
                <Aviso
                  texto={
                    a.nombreEnRevision
                      ? `Corrigiendo la asistencia de ${a.nombreEnRevision} por su solicitud de revisión.`
                      : 'La persona de esta solicitud ya no está activa en el grupo.'
                  }
                  tipo="info"
                />
                <Boton icono="gente" onPress={a.verTodos} tamano="sm" titulo="Ver toda la lista" variante="fantasma" />
              </>
            ) : null}
            {a.aviso ? <Aviso texto={a.aviso} tipo="exito" /> : null}
            {a.error ? <Aviso texto={a.error} tipo="error" /> : null}
          </View>
        }
        renderItem={({ item: p }) => (
          <AsistenciaItem
            deshabilitado={jornada.cancelada}
            estado={a.estadoDe(p.usuario_id)}
            faltaFoto={a.faltaFotoDe(p.usuario_id)}
            jornada={jornada}
            motivo={a.motivoDe(p.usuario_id)}
            nombre={p.usuario.nombre}
            onAbrirFicha={() => a.abrirFicha(p.usuario_id)}
            onEstado={(estado) => a.seleccionarEstado(p.usuario_id, estado)}
            onMotivo={(motivo) => a.cambiarMotivo(p.usuario_id, motivo)}
            registro={a.registros.get(p.usuario_id)}
          />
        )}
        showsVerticalScrollIndicator={false}
      />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cabecera: {
    gap: espaciados.sm,
  },
  lista: {
    gap: espaciados.sm,
  },
});
