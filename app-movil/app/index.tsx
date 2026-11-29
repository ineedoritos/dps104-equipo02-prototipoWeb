import { Redirect } from 'expo-router';

import { obtenerSesionActual } from '@/lib/gruposStore';
import { rutas } from '@/lib/rutas';

/** Entrada: con sesion va a Mis grupos; sin sesion, a Iniciar sesion. */
export default function Index() {
  return <Redirect href={obtenerSesionActual() ? rutas.misGrupos : rutas.login} />;
}
