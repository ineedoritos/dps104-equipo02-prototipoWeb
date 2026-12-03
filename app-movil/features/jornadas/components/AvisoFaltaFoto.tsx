import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';

/**
 * La asistencia propia quedo sin la foto obligatoria (HU10 CA03). Sin
 * `onSubir`, la jornada ya no admite fotos.
 */
export function AvisoFaltaFoto({ onSubir }: { onSubir?: () => void }) {
  return (
    <Aviso
      accion={onSubir ? <Boton onPress={onSubir} tamano="sm" titulo="Subir foto" variante="secundario" /> : undefined}
      texto={
        onSubir
          ? 'Falta tu foto obligatoria. Sin ella tu asistencia no se aprueba.'
          : 'La jornada terminó sin tu foto obligatoria. Habla con el responsable.'
      }
      tipo="error"
    />
  );
}
