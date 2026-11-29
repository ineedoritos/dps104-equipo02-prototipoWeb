import { Boton } from '@/components/ui/Boton';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { PerfilCard } from '@/features/cuenta/components/PerfilCard';
import { useCuenta } from '@/features/cuenta/hooks/useCuenta';

/** 19 · Cuenta. */
export default function CuentaScreen() {
  const { usuario, salir } = useCuenta();
  if (!usuario) return null;

  return (
    <Pantalla>
      <PerfilCard usuario={usuario} />

      <Seccion titulo="Información personal">
        <Tarjeta>
          <Texto tono="suave" variante="cuerpoSm">
            Hay un solo tipo de cuenta. Tu rol se define dentro de cada grupo: puedes ser responsable en uno y
            participante en otro.
          </Texto>
        </Tarjeta>
      </Seccion>

      <Boton icono="salir" onPress={salir} titulo="Cerrar sesión" variante="secundario" />
    </Pantalla>
  );
}
