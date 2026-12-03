import { aErrorDominio } from '@/lib/errores';
import { supabase } from '@/lib/supabase';
import type { RolGrupo } from '@/types/dominio';

/** Integrantes (HU03). Las reglas viven en el RPC `gestionar_integrante`. */
async function gestionar(args: {
  p_grupo_id: string;
  p_accion: 'agregar' | 'cambiar_rol' | 'retirar' | 'salir';
  p_correo?: string;
  p_usuario_id?: string;
  p_rol?: RolGrupo;
  p_sucesor_id?: string;
}): Promise<void> {
  const { error } = await supabase.rpc('gestionar_integrante', args);
  if (error) throw aErrorDominio(error);
}

export function agregarIntegrante(grupoId: string, correo: string, rol: RolGrupo) {
  return gestionar({ p_grupo_id: grupoId, p_accion: 'agregar', p_correo: correo.trim().toLowerCase(), p_rol: rol });
}

export function cambiarRolIntegrante(grupoId: string, usuarioId: string, rol: RolGrupo) {
  return gestionar({ p_grupo_id: grupoId, p_accion: 'cambiar_rol', p_usuario_id: usuarioId, p_rol: rol });
}

export function retirarIntegrante(grupoId: string, usuarioId: string) {
  return gestionar({ p_grupo_id: grupoId, p_accion: 'retirar', p_usuario_id: usuarioId });
}

export function salirDelGrupo(grupoId: string, sucesorUsuarioId?: string) {
  return gestionar({ p_grupo_id: grupoId, p_accion: 'salir', p_sucesor_id: sucesorUsuarioId });
}
