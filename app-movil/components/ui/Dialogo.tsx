import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Modal, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { Texto } from '@/components/ui/Texto';
import { espaciados, forma, radios } from '@/lib/tema';

export interface DialogoProps {
  visible: boolean;
  titulo: string;
  descripcion?: string;
  onCerrar: () => void;
  /** Campos del dialogo (por ejemplo, un motivo). */
  children?: ReactNode;
  /** Botones: primero la accion principal, despues la de salida. */
  acciones: ReactNode;
}

/**
 * Dialog de Forma: pide una decision. Velo `scrim`, superficie `paper` de
 * radio 32 y botones apilados a lo ancho en la zona del pulgar.
 */
export function Dialogo({ visible, titulo, descripcion, onCerrar, children, acciones }: DialogoProps) {
  return (
    <Modal animationType="fade" onRequestClose={onCerrar} statusBarTranslucent transparent visible={visible}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={estilos.velo}
      >
        <ScrollView
          contentContainerStyle={estilos.tarjeta}
          keyboardShouldPersistTaps="handled"
          style={estilos.marco}
        >
          <Texto variante="encabezado">{titulo}</Texto>
          {descripcion ? (
            <Texto tono="suave" variante="cuerpoSm">
              {descripcion}
            </Texto>
          ) : null}
          {children}
          <View style={estilos.acciones}>{acciones}</View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const estilos = StyleSheet.create({
  velo: {
    backgroundColor: forma.scrim,
    flex: 1,
    justifyContent: 'center',
    padding: espaciados.lg,
  },
  marco: {
    flexGrow: 0,
    maxWidth: 480,
    width: '100%',
    alignSelf: 'center',
  },
  tarjeta: {
    backgroundColor: forma.paper,
    borderRadius: radios.modal,
    gap: espaciados.md,
    padding: espaciados.xl,
  },
  acciones: {
    gap: espaciados.sm,
    marginTop: espaciados.sm,
  },
});
