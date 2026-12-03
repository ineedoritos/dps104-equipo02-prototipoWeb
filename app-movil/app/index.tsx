import { Redirect } from 'expo-router';

import { useSesion } from '@/hooks/useSesion';
import { rutas } from '@/lib/rutas';

/** Entrada: con sesion va a Mis grupos; sin sesion, a Iniciar sesion. */
export default function Index() {
  const sesion = useSesion();
  return <Redirect href={sesion ? rutas.misGrupos : rutas.login} />;
}
