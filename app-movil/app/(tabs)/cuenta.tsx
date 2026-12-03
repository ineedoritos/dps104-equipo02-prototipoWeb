import { StyleSheet } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { PerfilCard } from '@/features/cuenta/components/PerfilCard';
import { useCuenta } from '@/features/cuenta/hooks/useCuenta';
import { espaciados } from '@/lib/tema';

/** 19 · Cuenta. */
export default function CuentaScreen() {
  const { usuario, salir, saliendo } = useCuenta();
  if (!usuario) return null;

  return (
    <Pantalla>
      <PerfilCard usuario={usuario} />

      <Seccion titulo="Información personal">
        <Tarjeta estilo={estilos.tarjeta}>
          <Texto tono="suave" variante="cuerpoSm">
            Hay un solo tipo de cuenta. Tu rol se define dentro de cada grupo: puedes ser responsable en uno y
            participante en otro.
          </Texto>
          <Boton cargando={saliendo} icono="salir" onPress={salir} titulo="Cerrar sesión" variante="secundario" />
        </Tarjeta>
      </Seccion>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  tarjeta: {
    gap: espaciados.md,
  },
});
