import { StyleSheet } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { usePermisoPush } from '@/features/notificaciones/hooks/usePush';

/** Estado de los avisos del telefono. Si estan activos no muestra nada. */
export function AvisoPush() {
  const push = usePermisoPush();

  const accion = (titulo: string, onPress: () => void) => (
    <Boton
      cargando={push.activando}
      estilo={estilos.boton}
      onPress={onPress}
      tamano="sm"
      titulo={titulo}
      variante="fantasma"
    />
  );

  if (push.fallo) {
    return <Aviso accion={accion('Reintentar', push.reintentar)} texto="No pudimos activar los avisos del teléfono." tipo="error" />;
  }
  switch (push.permiso) {
    case 'sin_pedir':
      return (
        <Aviso
          accion={accion('Activar avisos en el teléfono', push.activar)}
          texto="Los avisos del teléfono están desactivados. Igual verás todo aquí."
          tipo="info"
        />
      );
    case 'bloqueado':
      return (
        <Aviso
          accion={accion('Abrir ajustes', push.abrirAjustes)}
          texto="Bloqueaste los avisos del teléfono. Puedes permitirlos en Ajustes; igual verás todo aquí."
          tipo="info"
        />
      );
    case 'no_disponible':
      return <Aviso texto="Esta versión no muestra avisos en el teléfono. Igual verás todo aquí." tipo="info" />;
    default:
      return null;
  }
}

const estilos = StyleSheet.create({
  // Boton de solo texto: sin relleno lateral para que su texto quede alineado.
  boton: {
    paddingHorizontal: 0,
  },
});
