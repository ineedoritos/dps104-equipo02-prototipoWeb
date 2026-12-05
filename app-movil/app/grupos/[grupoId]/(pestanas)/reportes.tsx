import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { EsqueletoConsulta, EstadoConsulta } from '@/components/ui/EstadoConsulta';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { BarraApilada } from '@/components/ui/BarraApilada';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { FilaLista } from '@/components/ui/FilaLista';
import { Icono } from '@/components/ui/Icono';
import { Metrica } from '@/components/ui/Metrica';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { FiltroPeriodo } from '@/features/grupos/components/FiltroPeriodo';
import { useReportesGrupo } from '@/features/grupos/hooks/useReportesGrupo';
import { horas, plural } from '@/lib/formato';
import { rutas } from '@/lib/rutas';
import { espaciados, forma } from '@/lib/tema';

/** 12 · Reportes del grupo (solo lectura). */
export default function ReportesGrupoScreen() {
  const router = useRouter();
  const datos = useReportesGrupo();
  const { reporte, grupo } = datos;

  if (!datos.esResponsable || !grupo) {
    return (
      <Pantalla>
        <AvisoSinAcceso texto="Solo un responsable puede consultar los reportes del grupo." />
      </Pantalla>
    );
  }

  return (
    <Pantalla onRefrescar={datos.consulta.refetch} refrescable>
      <FiltroPeriodo
        desde={datos.desde}
        hasta={datos.hasta}
        onCambiarDesde={datos.setDesde}
        onCambiarHasta={datos.setHasta}
        onCambiarPeriodo={datos.setPeriodo}
        periodo={datos.periodo}
      />

      {!reporte ? (
        <EstadoConsulta consulta={datos.consulta} esqueleto={<EsqueletoConsulta etiqueta="Cargando reportes" />}>{() => null}</EstadoConsulta>
      ) : datos.sinDatos ? (
        <EstadoVacio
          descripcion="Cambia el período o registra asistencias para ver la participación del grupo."
          icono="reportes"
          titulo="Sin registros en este período"
        />
      ) : (
        <>
          <Metrica
            detalle={`${plural(reporte.totalPresentes, 'presente')} · ${plural(datos.ausencias, 'ausencia')}`}
            etiqueta="Tasa de asistencia"
            valor={datos.tasa === null ? '—' : `${datos.tasa} %`}
          />
          <BarraApilada
            ausentesSinMotivo={reporte.totalAusentesSinMotivo}
            justificadas={reporte.totalJustificadas}
            presentes={reporte.totalPresentes}
          />

          <Seccion titulo="Por integrante">
            <Tarjeta>
              <CampoTexto
                accesorio={<Icono color={forma.muted} estilo={{ marginRight: 16 }} nombre="buscar" tamano={19} />}
                autoCorrect={false}
                etiqueta="Buscar integrante"
                onChangeText={datos.cambiarBusqueda}
                placeholder="Por nombre"
                returnKeyType="search"
                value={datos.busqueda}
              />
            </Tarjeta>
            <View style={estilos.lista}>
              {datos.filasVisibles.map((fila) => {
                const ausencias = fila.ausentesSinMotivo + fila.justificadas;
                const partes = [
                  plural(fila.presentes, 'presente'),
                  plural(ausencias, 'ausencia'),
                  fila.tasaAsistencia === null ? null : `${fila.tasaAsistencia} %`,
                  grupo.control_horas ? `${horas(fila.minutosReconocidos)} reconocidas` : null,
                ];
                return (
                  <FilaLista
                    key={fila.participante.id}
                    onPress={() =>
                      router.push(
                        rutas.reporteIntegrante(datos.grupoId, fila.participante.id, datos.parametrosPeriodo),
                      )
                    }
                    subtitulo={partes.filter(Boolean).join(' · ')}
                    titulo={fila.participante.nombre}
                  />
                );
              })}
              {datos.busqueda.trim() && datos.filasVisibles.length === 0 ? (
                <Texto centrado tono="suave" variante="leyenda">
                  No encontramos a esa persona.
                </Texto>
              ) : null}
            </View>
          </Seccion>

          <Texto centrado tono="suave" variante="leyenda">
            Las ausencias incluyen las justificadas. No cuentan las jornadas canceladas ni las asistencias sin
            registrar.
          </Texto>
        </>
      )}
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  lista: {
    gap: espaciados.sm,
  },
});
