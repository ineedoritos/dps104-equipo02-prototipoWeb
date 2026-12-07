import { StyleSheet, View } from 'react-native';

import { Encabezado } from '@/components/ui/Encabezado';
import { Boton } from '@/components/ui/Boton';
import { Segmentado } from '@/components/ui/Segmentado';
import { Texto } from '@/components/ui/Texto';
import { SECCIONES_GRUPO, type SeccionGrupo } from '@/features/grupos/secciones';
import { espaciados } from '@/lib/tema';
import type { Grupo, RolGrupo } from '@/types/dominio';

export interface EncabezadoGrupoProps {
  grupo: Grupo;
  rol: RolGrupo;
  seccion: SeccionGrupo;
  onVolver: () => void;
  onCambiarSeccion: (seccion: SeccionGrupo) => void;
  onConfiguracion: () => void;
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
export function EncabezadoGrupo({ grupo, rol, seccion, onVolver, onCambiarSeccion, onConfiguracion }: EncabezadoGrupoProps) {
  const esResponsable = rol === 'responsable';
  return (
    <View>
      <Encabezado onVolver={onVolver} titulo={grupo.nombre} />
      <View style={estilos.contexto}>
        <Texto centrado tono="suave" variante="leyenda">
          {esResponsable ? 'Responsable' : 'Participante'} · {describirConfiguracion(grupo)}
        </Texto>
        {esResponsable ? (
          <Boton icono="ajustes" onPress={onConfiguracion} tamano="sm" titulo="Configuración del grupo" variante="secundario" />
        ) : null}
        {esResponsable ? (
          <Segmentado
            accessibilityLabel="Secciones del grupo"
            onChange={onCambiarSeccion}
            opciones={SECCIONES_GRUPO}
            rol="tab"
            valor={seccion}
            textoDesactivado={true}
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
