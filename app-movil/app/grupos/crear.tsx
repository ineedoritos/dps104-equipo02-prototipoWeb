import { Aviso } from '@/components/ui/Aviso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { useCrearGrupo } from '@/features/grupos/hooks/useCrearGrupo';
import { useVolver } from '@/hooks/useVolver';
import { rutas } from '@/lib/rutas';

/** 03 · Crear grupo. */
export default function CrearGrupoScreen() {
  const formulario = useCrearGrupo();
  const volver = useVolver(rutas.misGrupos);

  return (
    <Pantalla
      onVolver={volver}
      pie={<Boton cargando={formulario.enviando} onPress={formulario.crear} titulo="Crear grupo" />}
      titulo="Crear grupo"
    >
      {formulario.errorGeneral ? (
        <Aviso
          accion={<Boton onPress={formulario.crear} tamano="sm" titulo="Reintentar" variante="secundario" />}
          texto={formulario.errorGeneral}
          tipo="error"
        />
      ) : null}

      <Tarjeta>
        <CampoTexto
          error={formulario.errorNombre}
          etiqueta="Nombre del grupo"
          onChangeText={formulario.cambiarNombre}
          placeholder="Ej. Banco de Alimentos"
          value={formulario.nombre}
        />
        <CampoTexto
          etiqueta="Descripción (opcional)"
          multilinea
          onChangeText={formulario.cambiarDescripcion}
          placeholder="Actividades comunitarias"
          value={formulario.descripcion}
        />
      </Tarjeta>

      <Aviso
        texto="Serás responsable de este grupo. Después podrás agregar integrantes y elegir cómo se registra la asistencia."
        tipo="info"
      />
    </Pantalla>
  );
}
