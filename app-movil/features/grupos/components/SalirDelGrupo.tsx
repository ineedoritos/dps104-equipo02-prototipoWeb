import { Pressable, StyleSheet, View } from 'react-native';

import { Boton } from '@/components/ui/Boton';
import { Icono } from '@/components/ui/Icono';
import { Tarjeta } from '@/components/ui/Tarjeta';
import { Texto } from '@/components/ui/Texto';
import { espaciados, forma, radios, tamanos } from '@/lib/tema';
import type { IntegranteConUsuario } from '@/types/dominio';

export interface SalirDelGrupoProps {
  otros: IntegranteConUsuario[];
  hayOtroResponsable: boolean;
  sucesorId: string | null;
  onElegirSucesor: (id: string) => void;
  puedeSalir: boolean;
  onSalir: () => void;
}

/** Salir del grupo: el ultimo responsable elige quien queda a cargo (HU03 CA02). */
export function SalirDelGrupo(props: SalirDelGrupoProps) {
  const { otros, hayOtroResponsable } = props;

  let texto = 'Tu historial se conserva. Podrás volver si alguien te agrega de nuevo.';
  if (otros.length === 0) texto = 'Eres el único integrante. Agrega a alguien desde Integrantes antes de salir.';
  else if (!hayOtroResponsable) texto = 'Eres el único responsable. Elige quién quedará a cargo antes de salir.';

  return (
    <Tarjeta>
      <Texto variante="subencabezado">Salir del grupo</Texto>
      <Texto tono="suave" variante="cuerpoSm">
        {texto}
      </Texto>

      {otros.length > 0 && !hayOtroResponsable ? (
        <View accessibilityLabel="Nuevo responsable" accessibilityRole="radiogroup" style={estilos.lista}>
          {otros.map((integrante) => {
            const elegido = props.sucesorId === integrante.id;
            return (
              <Pressable
                accessibilityRole="radio"
                accessibilityState={{ checked: elegido }}
                key={integrante.id}
                onPress={() => props.onElegirSucesor(integrante.id)}
                style={[estilos.opcion, elegido && estilos.opcionElegida]}
              >
                <View style={estilos.textos}>
                  <Texto variante="etiqueta">{integrante.usuario.nombre}</Texto>
                  <Texto tono="suave" variante="leyenda">
                    {integrante.usuario.correo}
                  </Texto>
                </View>
                <View style={[estilos.indicador, elegido && estilos.indicadorElegido]}>
                  {elegido ? <Icono color={forma.onAction} nombre="hecho" tamano={16} /> : null}
                </View>
              </Pressable>
            );
          })}
        </View>
      ) : null}

      {otros.length > 0 ? (
        <Boton
          deshabilitado={!props.puedeSalir}
          icono="salir"
          onPress={props.onSalir}
          titulo="Salir del grupo"
          variante="peligro"
        />
      ) : null}
    </Tarjeta>
  );
}

const estilos = StyleSheet.create({
  lista: {
    gap: espaciados.sm,
  },
  opcion: {
    alignItems: 'center',
    backgroundColor: forma.canvas,
    borderRadius: radios.md,
    flexDirection: 'row',
    gap: espaciados.md,
    minHeight: tamanos.fila,
    paddingHorizontal: espaciados.md,
  },
  opcionElegida: {
    backgroundColor: forma.blue,
  },
  textos: {
    flex: 1,
  },
  indicador: {
    alignItems: 'center',
    borderColor: forma.lineStrong,
    borderRadius: radios.pill,
    borderWidth: 2,
    height: tamanos.indicador,
    justifyContent: 'center',
    width: tamanos.indicador,
  },
  indicadorElegido: {
    backgroundColor: forma.action,
    borderColor: forma.action,
  },
});
