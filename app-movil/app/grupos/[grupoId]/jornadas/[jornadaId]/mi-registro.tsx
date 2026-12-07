import { useRouter } from 'expo-router';

import { AvisoConsulta } from '@/components/ui/EstadoConsulta';
import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { Dialogo } from '@/components/ui/Dialogo';
import { FilaLista } from '@/components/ui/FilaLista';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { AvisoFaltaFoto } from '@/features/jornadas/components/AvisoFaltaFoto';
import { MiParticipacionCard } from '@/features/jornadas/components/MiParticipacionCard';
import { ResumenHoras } from '@/features/jornadas/components/ResumenHoras';
import { RevisionCard } from '@/features/jornadas/components/RevisionCard';
import { useMiRegistro } from '@/features/jornadas/hooks/useMiRegistro';
import { fechaLarga } from '@/lib/formato';
import { rutas } from '@/lib/rutas';

/** 17 · Mi registro, 17a · Solicitar revision (dialogo) y 17b · solicitud pendiente. */
export default function MiRegistroScreen() {
  const router = useRouter();
  const r = useMiRegistro();
  const { jornada, grupo, asistencia, solicitud } = r;

  if (!jornada || !grupo || !r.sesion) {
    return (
      <Pantalla onVolver={r.volver} titulo="Detalle de asistencia">
        <AvisoSinAcceso texto="Este registro no está disponible." />
      </Pantalla>
    );
  }

  const ids = { grupoId: grupo.id, jornadaId: jornada.id };

  return (
    <Pantalla
      onVolver={r.volver}
      pie={r.puedeSolicitar ? <Boton onPress={r.abrirDialogo} titulo="Solicitar revisión" /> : undefined}
      titulo="Detalle de asistencia"
    >
      <Texto variante="subencabezado">{jornada.titulo}</Texto>
      <Texto tono="suave" variante="cuerpoSm">
        {grupo.nombre} · {fechaLarga(jornada.inicio_en)}
      </Texto>

      {jornada.cancelada ? (
        <Aviso texto="Esta jornada fue cancelada. Su registro no cuenta en tus totales." tipo="info" />
      ) : null}

      <MiParticipacionCard asistencia={asistencia} jornada={jornada} />

      {r.faltaMiFoto && !jornada.cancelada ? (
        <AvisoFaltaFoto onSubir={r.estado === 'en_curso' ? () => router.push(rutas.evidencias(ids)) : undefined} />
      ) : null}

      {asistencia && jornada.control_horas && asistencia.estado === 'presente' ? (
        <ResumenHoras asistencia={asistencia} />
      ) : null}

      {r.ajustada && asistencia?.motivo_ajuste ? (
        <Tarjeta tinte="peach">
          <Texto tono="pendiente" variante="etiqueta">
            Motivo del ajuste
          </Texto>
          <Texto variante="cuerpoSm">{asistencia.motivo_ajuste}</Texto>
        </Tarjeta>
      ) : null}

      {jornada.requiere_validacion && asistencia ? (
        <Texto tono="suave" variante="leyenda">
          {asistencia.estado_validacion === 'aprobado'
            ? 'Este registro fue aprobado y cuenta en tus totales.'
            : 'Tus horas se suman cuando el responsable las apruebe.'}
        </Texto>
      ) : null}

      {jornada.modo_fotos !== 'no_permitidas' && r.rol === 'participante' ? (
        <FilaLista
          icono="camara"
          onPress={() => router.push(rutas.evidencias(ids))}
          subtitulo={r.misFotos === 0 ? 'Sin fotografías' : `${r.misFotos} fotografía${r.misFotos === 1 ? '' : 's'}`}
          tinte="lilac"
          titulo="Evidencias"
        />
      ) : null}

      <Seccion titulo="Revisión">
        <AvisoConsulta consulta={r.consultaSolicitudes} />
        {solicitud ? (
          <RevisionCard solicitud={solicitud} />
        ) : (
          <Texto tono="suave" variante="cuerpoSm">
            ¿Falta una marca o tus horas no coinciden? Pide una revisión
            {r.responsable ? ` a ${r.responsable.nombre}` : ''}. Tu registro no cambia hasta que la resuelva.
          </Texto>
        )}
      </Seccion>

      <Dialogo
        acciones={
          <>
            <Boton cargando={r.enviando} onPress={r.enviarSolicitud} titulo="Enviar solicitud" />
            <Boton onPress={r.cerrarDialogo} titulo="Cancelar" variante="secundario" />
          </>
        }
        descripcion="Describe qué se debe revisar."
        onCerrar={r.cerrarDialogo}
        titulo="Solicitar revisión"
        visible={r.dialogoAbierto}
      >
        <CampoTexto
          error={r.errorMotivo || undefined}
          etiqueta="Motivo"
          maxLength={500}
          multilinea
          onChangeText={r.cambiarMotivo}
          placeholder="Ej. Registré cuatro horas y aparecen tres."
          value={r.motivo}
        />
      </Dialogo>
    </Pantalla>
  );
}
