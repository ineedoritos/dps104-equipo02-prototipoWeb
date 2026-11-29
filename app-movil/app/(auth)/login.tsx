import { FormularioAcceso } from '@/features/acceso/components/FormularioAcceso';
import { useFormularioAcceso } from '@/features/acceso/hooks/useFormularioAcceso';

/** 01b · Iniciar sesion. */
export default function IniciarSesionScreen() {
  const formulario = useFormularioAcceso('login');
  return <FormularioAcceso formulario={formulario} modo="login" />;
}
