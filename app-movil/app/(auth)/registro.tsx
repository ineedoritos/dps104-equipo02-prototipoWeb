import { FormularioAcceso } from '@/features/acceso/components/FormularioAcceso';
import { useFormularioAcceso } from '@/features/acceso/hooks/useFormularioAcceso';

/** 01a · Crear cuenta. */
export default function CrearCuentaScreen() {
  const formulario = useFormularioAcceso('registro');
  return <FormularioAcceso formulario={formulario} modo="registro" />;
}
