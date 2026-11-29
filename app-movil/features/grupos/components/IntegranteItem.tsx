import { FilaLista } from '@/components/ui/FilaLista';
import type { RolGrupo } from '@/types/dominio';

export interface IntegranteItemProps {
  nombre: string;
  rol: RolGrupo;
  esSesion: boolean;
  onPress?: () => void;
}

/** Integrante del grupo; abre su gestion (06a). La propia fila no se administra. */
export function IntegranteItem({ nombre, rol, esSesion, onPress }: IntegranteItemProps) {
  const rolTexto = rol === 'responsable' ? 'Responsable' : 'Participante';
  return (
    <FilaLista
      icono={rol === 'responsable' ? 'responsable' : 'participante'}
      onPress={esSesion ? undefined : onPress}
      subtitulo={esSesion ? `${rolTexto} · Tú` : rolTexto}
      tinte={rol === 'responsable' ? 'blue' : 'lilac'}
      titulo={nombre}
    />
  );
}
