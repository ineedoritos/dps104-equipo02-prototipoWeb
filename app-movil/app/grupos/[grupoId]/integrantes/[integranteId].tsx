import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { Dialogo } from '@/components/ui/Dialogo';
import { FilaLista } from '@/components/ui/FilaLista';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { SelectorTarjeta } from '@/components/ui/SelectorTarjeta';
import { useGestionIntegrante } from '@/features/grupos/hooks/useGestionIntegrante';
import type { RolGrupo } from '@/types/dominio';

const OPCIONES_ROL = [
  { valor: 'participante' as RolGrupo, titulo: 'Participante', icono: 'participante' as const },
  { valor: 'responsable' as RolGrupo, titulo: 'Responsable', icono: 'responsable' as const },
];

/** 06a · Gestionar integrante. */
export default function GestionarIntegranteScreen() {
  const datos = useGestionIntegrante();
  const { integrante } = datos;

  if (!datos.esResponsable || !integrante) {
    return (
      <Pantalla onVolver={datos.volver} titulo="Gestionar integrante">
        <AvisoSinAcceso texto="Este integrante ya no está en el grupo o no tienes permiso para administrarlo." />
      </Pantalla>
    );
  }

  return (
    <Pantalla
      onVolver={datos.volver}
      pie={
        <>
          <Boton
            deshabilitado={!datos.cambioPendiente}
            cargando={datos.enviando}
            onPress={datos.guardarRol}
            titulo="Guardar rol"
          />
          <Boton icono="cancelar" onPress={datos.pedirRetiro} titulo="Retirar integrante" variante="peligro" />
        </>
      }
      titulo="Gestionar integrante"
    >
      <FilaLista icono="correo" subtitulo={integrante.usuario.correo} titulo={integrante.usuario.nombre} />

      {datos.error ? <Aviso texto={datos.error} tipo="error" /> : null}

      <Seccion detalle="Un solo rol por grupo. Cambiarlo no modifica sus registros anteriores." titulo="Rol">
        <SelectorTarjeta
          accessibilityLabel={`Rol de ${integrante.usuario.nombre}`}
          onCambiar={datos.setRol}
          opciones={OPCIONES_ROL}
          valor={datos.rolElegido}
        />
      </Seccion>

      <Dialogo
        acciones={
          <>
            <Boton cargando={datos.enviando} onPress={datos.retirar} titulo="Retirar integrante" variante="peligro" />
            <Boton onPress={datos.cancelarRetiro} titulo="Volver" variante="secundario" />
          </>
        }
        descripcion={`${integrante.usuario.nombre} dejará de ver las jornadas nuevas. Su historial se conserva.`}
        onCerrar={datos.cancelarRetiro}
        titulo="¿Retirar del grupo?"
        visible={datos.confirmarRetiro}
      />
    </Pantalla>
  );
}
