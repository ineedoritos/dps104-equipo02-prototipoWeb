import { FilaLista } from '@/components/ui/FilaLista';
import { Estado } from '@/components/ui/Estado';
import { plural } from '@/lib/formato';
import type { RolGrupo } from '@/types/dominio';

export interface GrupoCardProps {
  nombre: string;
  rol: RolGrupo;
  integrantes: number;
  enCurso: boolean;
  onPress: () => void;
}

/** Grupo en Mis grupos: nombre, rol y tamaño; abre el GrupoStack. */
export function GrupoCard({ nombre, rol, integrantes, enCurso, onPress }: GrupoCardProps) {
  const rolTexto = rol === 'responsable' ? 'Responsable' : 'Participante';
  return (
    <FilaLista
      derecha={enCurso ? <Estado etiqueta="En curso" tono="enCurso" /> : undefined}
      icono={rol === 'responsable' ? 'responsable' : 'participante'}
      onPress={onPress}
      subtitulo={`${rolTexto} · ${plural(integrantes, 'integrante')}`}
      tinte={rol === 'responsable' ? 'blue' : 'lilac'}
      titulo={nombre}
    />
  );
}
