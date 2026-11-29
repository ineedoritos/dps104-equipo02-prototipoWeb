import { StyleSheet, View } from 'react-native';

import { Encabezado } from '@/components/ui/Encabezado';
import { Segmentado } from '@/components/ui/Segmentado';
import { Texto } from '@/components/ui/Texto';
import { espaciados } from '@/lib/tema';
import type { Grupo, RolGrupo } from '@/types/dominio';

export type SeccionGrupo = 'jornadas' | 'integrantes' | 'reportes';

const SECCIONES = [
  { valor: 'jornadas', etiqueta: 'Jornadas', icono: 'calendario' },
  { valor: 'integrantes', etiqueta: 'Integrantes', icono: 'gente' },
  { valor: 'reportes', etiqueta: 'Reportes', icono: 'reportes' },
] as const;

export interface EncabezadoGrupoProps {
  grupo: Grupo;
  rol: RolGrupo;
  seccion: SeccionGrupo;
  onVolver: () => void;
  onCambiarSeccion: (seccion: SeccionGrupo) => void;
}

/** Resumen de la configuracion visible para todos los integrantes. */
export function describirConfiguracion(grupo: Grupo): string {
  const modalidad = grupo.modalidad_asistencia === 'qr' ? 'Asistencia por QR' : 'Asistencia manual';
  return grupo.control_horas ? `${modalidad} y control de horas` : modalidad;
}

/**
 * EncabezadoGrupo + TabsGrupo: contexto fijo del grupo (nombre, rol y
 * modalidad). Solo el responsable ve las secciones Integrantes y Reportes.
 */
export function EncabezadoGrupo({ grupo, rol, seccion, onVolver, onCambiarSeccion }: EncabezadoGrupoProps) {
  const esResponsable = rol === 'responsable';
  return (
    <View>
      <Encabezado onVolver={onVolver} titulo={grupo.nombre} />
      <View style={estilos.contexto}>
        <Texto centrado tono="suave" variante="leyenda">
          {esResponsable ? 'Responsable' : 'Participante'} · {describirConfiguracion(grupo)}
        </Texto>
        {esResponsable ? (
          <Segmentado
            accessibilityLabel="Secciones del grupo"
            onChange={onCambiarSeccion}
            opciones={SECCIONES}
            rol="tab"
            valor={seccion}
          />
        ) : null}
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  contexto: {
    gap: espaciados.md,
    paddingBottom: espaciados.xs,
    paddingHorizontal: espaciados.lg,
  },
});
