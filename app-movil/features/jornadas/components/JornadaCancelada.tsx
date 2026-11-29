import { Boton } from '@/components/ui/Boton';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';

/** 08x · Jornada cancelada: registros conservados, sin nuevas marcas (HU05 CA04). */
export function JornadaCancelada({ onVolverAlGrupo }: { onVolverAlGrupo: () => void }) {
  return (
    <>
      <Tarjeta tinte="rose">
        <Texto tono="error" variante="etiqueta">
          Cancelada
        </Texto>
        <Texto variante="cuerpoSm">Sus registros se conservan, pero no cuentan en los totales.</Texto>
      </Tarjeta>
      <Texto tono="suave" variante="cuerpoSm">
        No se admiten nuevos registros.
      </Texto>
      <Boton onPress={onVolverAlGrupo} titulo="Volver al grupo" variante="secundario" />
    </>
  );
}
