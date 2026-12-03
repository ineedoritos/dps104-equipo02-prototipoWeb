import { useRouter } from 'expo-router';
import { useState } from 'react';

import { mensajeDeError, REGEX_CORREO } from '@/lib/errores';
import { rutas } from '@/lib/rutas';
import { crearCuenta, iniciarSesion } from '@/lib/servicios/cuenta';
import { establecerSesion } from '@/lib/sesion';

export type ModoAcceso = 'login' | 'registro';

type Campo = 'nombre' | 'correo' | 'contrasena';

const BORRADOR_VACIO: Record<Campo, string> = {
  nombre: '',
  correo: '',
  contrasena: '',
};

let borradorAcceso: Record<Campo, string> = { ...BORRADOR_VACIO };

/** Estado y validacion de Crear cuenta (01a) e Iniciar sesion (01b). */
export function useFormularioAcceso(modo: ModoAcceso) {
  const router = useRouter();
  const [valores, setValores] = useState<Record<Campo, string>>(() => ({ ...borradorAcceso }));
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({});
  const [errorGeneral, setErrorGeneral] = useState('');
  const [avisoGeneral, setAvisoGeneral] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [mostrarContrasena, setMostrarContrasena] = useState(false);

  const cambiar = (campo: Campo) => (valor: string) => {
    setValores((previo) => {
      const siguiente = { ...previo, [campo]: valor };
      borradorAcceso = siguiente;
      return siguiente;
    });
    setErrores((previo) => ({ ...previo, [campo]: undefined }));
  };

  const validar = () => {
    const nuevos: Partial<Record<Campo, string>> = {};
    if (modo === 'registro' && !valores.nombre.trim()) {
      nuevos.nombre = 'Escribe tu nombre completo.';
    }
    if (!REGEX_CORREO.test(valores.correo.trim())) {
      nuevos.correo = 'Escribe un correo válido, por ejemplo nombre@correo.com.';
    }
    if (valores.contrasena.length < 6) {
      nuevos.contrasena = 'Usa al menos 6 caracteres.';
    }
    setErrores(nuevos);
    return Object.keys(nuevos).length === 0;
  };

  const enviar = async () => {
    setErrorGeneral('');
    setAvisoGeneral('');
    if (enviando || !validar()) return;

    setEnviando(true);
    try {
      if (modo === 'registro') {
        const resultado = await crearCuenta(valores.nombre, valores.correo, valores.contrasena);
        if (resultado.tipo === 'confirmar_correo') {
          setAvisoGeneral('Te enviamos un correo para confirmar tu cuenta. Confírmala y luego inicia sesión.');
          return;
        }
        establecerSesion(resultado.usuario);
      } else {
        establecerSesion(await iniciarSesion(valores.correo, valores.contrasena));
      }
      borradorAcceso = { ...BORRADOR_VACIO };
      router.replace(rutas.misGrupos);
    } catch (error) {
      setErrorGeneral(mensajeDeError(error, 'No pudimos completar el acceso. Intenta de nuevo.'));
    } finally {
      setEnviando(false);
    }
  };

  /** Cambia entre login y registro sin apilar pantallas. */
  const irAlOtroModo = () => router.replace(modo === 'login' ? rutas.registro : rutas.login);

  /** Solo en desarrollo: completa la cuenta de prueba (responsable en grupo 1). */
  const usarCuentaDemo = () => {
    const demo = { nombre: '', correo: 'carlos@ejemplo.com', contrasena: '123456' };
    borradorAcceso = demo;
    setValores(demo);
    setErrores({});
    setErrorGeneral('');
  };

  /** Solo en desarrollo: completa una cuenta existente con rol de participante. */
  const usarCuentaParticipante = () => {
    const demo = { nombre: '', correo: 'maria@ejemplo.com', contrasena: '123456' };
    borradorAcceso = demo;
    setValores(demo);
    setErrores({});
    setErrorGeneral('');
  };

  /** Solo en desarrollo: completa datos nuevos de ejemplo para registrarse. */
  const completarRegistroEjemplo = () => {
    const demo = { nombre: 'Elena Morales', correo: 'elena@ejemplo.com', contrasena: '123456' };
    borradorAcceso = demo;
    setValores(demo);
    setErrores({});
    setErrorGeneral('');
  };

  return {
    valores,
    errores,
    errorGeneral,
    avisoGeneral,
    enviando,
    mostrarContrasena,
    alternarContrasena: () => setMostrarContrasena((visible) => !visible),
    cambiar,
    enviar,
    irAlOtroModo,
    usarCuentaDemo,
    usarCuentaParticipante,
    completarRegistroEjemplo,
  };
}
