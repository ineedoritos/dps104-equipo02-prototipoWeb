import { useRouter } from 'expo-router';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { Icono } from '@/components/ui/Icono';
import { Pantalla } from '@/components/ui/Pantalla';
import { Segmentado } from '@/components/ui/Segmentado';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { ListaJornadas } from '@/features/grupos/components/ListaJornadas';
import { useJornadasGrupo } from '@/features/grupos/hooks/useJornadasGrupo';
import { rutas } from '@/lib/rutas';
import { forma } from '@/lib/tema';

const FILTROS = [
  { valor: 'activas', etiqueta: 'Activas' },
  { valor: 'proximas', etiqueta: 'Próximas' },
  { valor: 'pasadas', etiqueta: 'Pasadas' },
] as const;

const TITULO_VACIO_FILTRO = {
  activas: 'Todo tranquilo por hoy',
  proximas: 'Aún no hay próximas jornadas',
  pasadas: 'Todavía no hay jornadas pasadas',
} as const;

const VACIO_FILTRO = {
  activas: 'No hay jornadas en curso ni programadas para hoy. Puedes crear una cuando la necesites.',
  proximas: 'Cuando programes una jornada para los próximos días, aparecerá aquí.',
  pasadas: 'Aquí verás las jornadas que ya finalizaron o fueron canceladas.',
} as const;

/**
 * 04 · Grupo del responsable y 13 · Grupo del participante.
 * Ajuste de la prueba (tabla 29): "Nueva jornada" es la primera accion y
 * "Configuracion" queda debajo como boton secundario.
 */
export default function JornadasGrupoScreen() {
  const router = useRouter();
  const datos = useJornadasGrupo();
  const { grupoId } = datos;
  const abrir = (jornadaId: string) => router.push(rutas.jornada({ grupoId, jornadaId }));

  const avisoError = datos.consulta.error ? (
    <Aviso texto={datos.consulta.error.message} tipo="error" />
  ) : null;

  if (!datos.esResponsable) {
    return (
      <Pantalla onRefrescar={datos.consulta.recargar} refrescable>
        {avisoError}
        {datos.total === 0 ? (
          <EstadoVacio
            descripcion="Cuando el responsable programe una jornada, aparecerá aquí."
            icono="calendario"
            titulo="Aún no hay jornadas en este grupo"
          />
        ) : null}
        <Boton
          icono="reportes"
          onPress={() => router.push(rutas.miReporte(grupoId))}
          titulo="Mi participación en este grupo"
          variante="secundario"
        />
        <ListaJornadas items={datos.activas} onAbrir={abrir} titulo="Jornadas de hoy" />
        <ListaJornadas items={datos.proximas} onAbrir={abrir} titulo="Próximas" />
        <ListaJornadas items={datos.pasadas} onAbrir={abrir} titulo="Anteriores" />
      </Pantalla>
    );
  }

  return (
    <Pantalla onRefrescar={datos.consulta.recargar} refrescable>
        {avisoError}
      <Boton icono="nueva" onPress={() => router.push(rutas.crearJornada(grupoId))} titulo="Nueva jornada" />
      <Boton
        icono="ajustes"
        onPress={() => router.push(rutas.configuracion(grupoId))}
        titulo="Configuración"
        variante="fantasma"
      />

      {datos.total === 0 ? (
        <EstadoVacio
          descripcion="Programa la primera jornada para registrar asistencia y horas."
          icono="calendario"
          titulo="Aún no hay jornadas en este grupo"
        />
      ) : (
        <>
          <Tarjeta>
            <CampoTexto
              accesorio={<Icono color={forma.muted} estilo={{ marginRight: 16 }} nombre="buscar" tamano={19} />}
              autoCorrect={false}
              etiqueta="Buscar jornada"
              onChangeText={datos.setBusqueda}
              placeholder="Por título"
              returnKeyType="search"
              value={datos.busqueda}
            />
          </Tarjeta>
          <Segmentado
            accessibilityLabel="Filtrar jornadas"
            onChange={datos.setFiltro}
            opciones={FILTROS}
            valor={datos.filtro}
          />
          {datos.filtradas.length > 0 ? (
            <ListaJornadas items={datos.filtradas} onAbrir={abrir} />
          ) : (
            <EstadoVacio
              descripcion={
                datos.busqueda.trim()
                  ? 'Prueba con otro nombre o revisa las demás pestañas.'
                  : VACIO_FILTRO[datos.filtro]
              }
              icono="sinEventos"
              titulo={
                datos.busqueda.trim()
                  ? 'No encontramos esa jornada'
                  : TITULO_VACIO_FILTRO[datos.filtro]
              }
            />
          )}
        </>
      )}
    </Pantalla>
  );
}
