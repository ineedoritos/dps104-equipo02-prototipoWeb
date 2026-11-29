import { useRouter } from 'expo-router';
import { FlatList, StyleSheet, View } from 'react-native';

import { Aviso } from '@/components/ui/Aviso';
import { AvisoSinAcceso } from '@/components/ui/AvisoSinAcceso';
import { Boton } from '@/components/ui/Boton';
import { CampoTexto } from '@/components/ui/CampoTexto';
import { contenidoLista, Pantalla } from '@/components/ui/Pantalla';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { IntegranteItem } from '@/features/grupos/components/IntegranteItem';
import { useIntegrantes } from '@/features/grupos/hooks/useIntegrantes';
import { plural } from '@/lib/formato';
import { rutas } from '@/lib/rutas';
import { espaciados } from '@/lib/tema';

/** 06 · Integrantes. */
export default function IntegrantesScreen() {
  const router = useRouter();
  const datos = useIntegrantes();

  if (!datos.esResponsable) {
    return (
      <Pantalla>
        <AvisoSinAcceso texto="Solo un responsable puede administrar los integrantes del grupo." />
      </Pantalla>
    );
  }

  return (
    <Pantalla desplazable={false}>
      <FlatList
        contentContainerStyle={contenidoLista}
        data={datos.integrantes}
        keyboardShouldPersistTaps="handled"
        keyExtractor={(item) => item.id}
        ListFooterComponent={
          <Texto centrado tono="suave" variante="leyenda">
            Un rol por grupo. Siempre queda al menos un responsable y, al retirar a alguien, su historial se
            conserva.
          </Texto>
        }
        ListHeaderComponent={
          <View style={estilos.cabecera}>
            <Tarjeta>
              <CampoTexto
                autoCapitalize="none"
                autoComplete="email"
                error={datos.errorCorreo}
                etiqueta="Agregar por correo"
                keyboardType="email-address"
                onChangeText={datos.cambiarCorreo}
                onSubmitEditing={datos.agregar}
                placeholder="correo@ejemplo.com"
                returnKeyType="done"
                value={datos.correo}
              />
              <Boton cargando={datos.enviando} icono="nueva" onPress={datos.agregar} titulo="Agregar integrante" />
            </Tarjeta>
            {datos.agregado ? <Aviso texto={datos.agregado} tipo="exito" /> : null}
            <Texto cifras tono="suave" variante="etiqueta">
              {plural(datos.integrantes.length, 'integrante')}
            </Texto>
          </View>
        }
        renderItem={({ item }) => (
          <IntegranteItem
            esSesion={item.usuario_id === datos.sesion?.id}
            nombre={item.usuario.nombre}
            onPress={() => router.push(rutas.gestionIntegrante(datos.grupoId, item.id))}
            rol={item.rol}
          />
        )}
      />
    </Pantalla>
  );
}

const estilos = StyleSheet.create({
  cabecera: {
    gap: espaciados.md,
  },
});
