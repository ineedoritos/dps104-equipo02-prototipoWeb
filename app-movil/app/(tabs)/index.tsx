import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { EstadoVacio } from '@/components/ui/EstadoVacio';
import { Pantalla } from '@/components/ui/Pantalla';
import { Seccion } from '@/components/ui/Seccion';
import { Texto } from '@/components/ui/Texto';
import { GrupoCard } from '@/features/grupos/components/GrupoCard';
import { useMisGrupos } from '@/features/grupos/hooks/useMisGrupos';
import { JornadaCard } from '@/features/jornadas/components/JornadaCard';
import { useSalirConDobleAtras } from '@/hooks/useSalirConDobleAtras';
import { rutas } from '@/lib/rutas';
import { espaciados } from '@/lib/tema';

/** 02 · Mis grupos (02v sin grupos). Pantalla principal elegida en la seccion 8. */
export default function MisGruposScreen() {
  const router = useRouter();
  const { grupos, enCurso } = useMisGrupos();
  useSalirConDobleAtras();

  const botonCrear = (
    <Boton icono="nueva" onPress={() => router.push(rutas.crearGrupo)} titulo="Crear grupo" />
  );

  if (grupos.length === 0) {
    return (
      <Pantalla>
        <EstadoVacio
          accion={botonCrear}
          descripcion="Crea un grupo o pide a un responsable que te agregue por correo."
          icono="gente"
          titulo="Aún no perteneces a ningún grupo"
        />
      </Pantalla>
    );
  }

  return (
    <Pantalla refrescable>
      {enCurso.length > 0 ? (
        <Seccion titulo="Jornada en curso">
          <View style={estilos.lista}>
            {enCurso.map(({ jornada, grupo }) => (
              <JornadaCard
                activa
                contexto={grupo.nombre}
                estado="en_curso"
                jornada={jornada}
                key={jornada.id}
                onPress={() => router.push(rutas.jornada({ grupoId: grupo.id, jornadaId: jornada.id }))}
              />
            ))}
          </View>
        </Seccion>
      ) : null}

      <Seccion titulo="Tus grupos">
        <View style={estilos.lista}>
          {grupos.map((item) => (
            <GrupoCard
              enCurso={item.tieneJornadaEnCurso}
              integrantes={item.totalIntegrantes}
              key={item.grupo.id}
              nombre={item.grupo.nombre}
              onPress={() => router.push(rutas.grupo(item.grupo.id))}
              rol={item.rol}
            />
          ))}
        </View>
      </Seccion>

      {botonCrear}

      <Texto centrado tono="suave" variante="leyenda">
        Solo ves los grupos a los que perteneces. Tu rol cambia según el grupo.
      </Texto>
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  lista: {
    gap: espaciados.sm,
  },
});
