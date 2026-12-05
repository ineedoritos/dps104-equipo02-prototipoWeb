import { useRouter } from 'expo-router';

import { AvisoConsulta } from '@/components/ui/EstadoConsulta';
import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { Dialogo } from '@/components/ui/Dialogo';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { Texto } from '@/components/ui/Texto';
import { AvisoFaltaFoto } from '@/features/jornadas/components/AvisoFaltaFoto';
import { AccionesJornada } from '@/features/jornadas/components/AccionesJornada';
import { AccionesParticipante } from '@/features/jornadas/components/AccionesParticipante';
import { CabeceraJornada } from '@/features/jornadas/components/CabeceraJornada';
import { JornadaCancelada } from '@/features/jornadas/components/JornadaCancelada';
import { MiParticipacionCard } from '@/features/jornadas/components/MiParticipacionCard';
import { ResumenAsistencia } from '@/features/jornadas/components/ResumenAsistencia';
import { useDetalleJornada } from '@/features/jornadas/hooks/useDetalleJornada';
import { rutas } from '@/lib/rutas';

/**
 * Detalle de jornada por rol.
 * Responsable: 08 (manual), 08q (QR), 08c (cancelar) y 08x (cancelada).
 * Participante: 15a (sin registrar), 15b (entrada registrada) y 15c (completo).
 */
export default function DetalleJornadaScreen() {
  const router = useRouter();
  const d = useDetalleJornada();
  const { grupo, jornada, estado, ids } = d;

  if (!grupo || !jornada || !estado || !d.rol) {
    return (
      <Pantalla onVolver={d.volver} titulo="Jornada">
        <AvisoSinAcceso
          grupoIdHistorial={d.grupoId || undefined}
          texto="Esta jornada ya no está disponible o ya no perteneces al grupo."
        />
      </Pantalla>
    );
  }

  const volverAlGrupo = () => router.dismissTo(rutas.grupo(grupo.id));
  const permiteFotos = jornada.modo_fotos !== 'no_permitidas';

  return (
    <Pantalla onRefrescar={d.consulta.refetch} onVolver={d.volver} refrescable titulo={jornada.titulo}>
      <AvisoConsulta consulta={d.consulta} />
      <CabeceraJornada estado={estado} grupo={grupo} jornada={jornada} />
      {d.error ? <Aviso texto={d.error} tipo="error" /> : null}

      {d.esResponsable ? (
        <>
          {d.resumen ? (
            <ResumenAsistencia
              ausentes={d.resumen.ausentesJustificadas}
              pendientes={d.pendientesValidacion}
              presentes={d.resumen.presentes}
              sinRegistro={d.resumen.sinRegistrar}
            />
          ) : null}
          {!jornada.cancelada && jornada.modalidad_asistencia === 'qr' && (estado === 'en_curso' || estado === 'finalizada') ? (
            <Boton
              icono="lista"
              onPress={() => router.push(rutas.asistencia(ids))}
              titulo="Ver asistencia y corregir"
              variante="secundario"
            />
          ) : null}
          {jornada.cancelada ? (
            <JornadaCancelada onVolverAlGrupo={volverAlGrupo} />
          ) : (
            <AccionesJornada
              avisoUbicacion={d.avisoUbicacion}
              confirmandoUbicacion={d.confirmandoUbicacion}
              errorUbicacion={d.errorUbicacion}
              estado={estado}
              jornada={jornada}
              onAbrirAjustesUbicacion={d.abrirAjustesUbicacion}
              onCancelar={d.pedirCancelacion}
              onConfirmarUbicacionGPS={d.confirmarUbicacionConGPS}
              onEditar={() => router.push(rutas.editarJornada(ids))}
              onEvidencias={() => router.push(rutas.evidencias(ids))}
              onMostrarQR={() => router.push(rutas.mostrarQR(ids))}
              onPasarLista={() => router.push(rutas.asistencia(ids))}
              onRevisiones={() => router.push(rutas.revisiones(ids))}
              pendientesRevision={d.pendientesRevision}
              sinPermisoUbicacion={d.sinPermisoUbicacion}
              solicitudes={d.solicitudes}
              totalFotos={d.totalFotos}
            />
          )}
        </>
      ) : (
        <>
          <Seccion titulo="Mi participación">
            <MiParticipacionCard asistencia={d.miAsistencia} jornada={jornada} />
          </Seccion>
          {d.faltaMiFoto && !jornada.cancelada ? (
            <AvisoFaltaFoto
              onSubir={estado === 'en_curso' ? () => router.push(rutas.evidencias(ids)) : undefined}
            />
          ) : null}
          {jornada.cancelada ? (
            <JornadaCancelada onVolverAlGrupo={volverAlGrupo} />
          ) : (
            <>
              <AccionesParticipante
                estado={estado}
                jornada={jornada}
                miParticipacion={d.miParticipacion}
                onRegistrar={() => router.push(rutas.escanearQR(ids))}
                onVerRegistro={() => router.push(rutas.miRegistro(ids))}
              />
              {permiteFotos ? (
                <Seccion
                  detalle={jornada.modo_fotos === 'obligatorias' ? 'Se pide al menos una fotografía.' : 'Opcional'}
                  titulo={d.misFotos > 0 ? `Evidencias (${d.misFotos})` : 'Evidencias'}
                >
                  {estado === 'en_curso' ? (
                    <Boton
                      icono="camara"
                      onPress={() => router.push(rutas.evidencias(ids))}
                      titulo={d.misFotos > 0 ? 'Ver o añadir fotografías' : 'Añadir fotografía'}
                      variante="secundario"
                    />
                  ) : d.misFotos > 0 ? (
                    <Boton
                      icono="imagen"
                      onPress={() => router.push(rutas.evidencias(ids))}
                      titulo="Ver fotografías"
                      variante="secundario"
                    />
                  ) : (
                    <Texto tono="suave" variante="cuerpoSm">
                      {estado === 'finalizada'
                        ? 'Esta jornada ya finalizó y no admite nuevas fotografías.'
                        : 'Podrás añadir fotografías cuando la jornada inicie.'}
                    </Texto>
                  )}
                </Seccion>
              ) : null}
            </>
          )}
        </>
      )}

      <Dialogo
        acciones={
          <>
            <Boton onPress={d.cancelar} titulo="Confirmar cancelación" variante="peligro" />
            <Boton onPress={d.cerrarCancelacion} titulo="Volver" variante="secundario" />
          </>
        }
        descripcion="Los registros se conservan y no cuentan en los totales. Se bloquean nuevos registros."
        onCerrar={d.cerrarCancelacion}
        titulo="¿Cancelar esta jornada?"
        visible={d.confirmarCancelacion}
      >
        <Texto tono="suave" variante="leyenda">
          Esta acción no se puede deshacer.
        </Texto>
      </Dialogo>
    </Pantalla>
  );
}
