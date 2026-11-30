import * as Haptics from 'expo-haptics';
import { Platform } from 'react-native';

function ejecutar(promesa: () => Promise<void>): void {
  if (Platform.OS === 'web') {
    return;
  }
  void promesa().catch(() => undefined);
}

/** Toque ligero al cambiar de pestana, filtro, segmento o interruptor. */
export function hapticaSeleccion(): void {
  ejecutar(() => Haptics.selectionAsync());
}

/** Pulsacion larga que inicia seleccion multiple. */
export function hapticaPulsacionLarga(): void {
  ejecutar(() =>
    Platform.OS === 'android'
      ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Long_Press)
      : Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium),
  );
}

/** Impacto sutil para acciones puntuales (refrescar, leer QR, regenerar codigo). */
export function hapticaToque(): void {
  ejecutar(() => Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light));
}

/** Confirmacion tactil de exito al completar un registro o guardar cambios. */
export function hapticaExito(): void {
  ejecutar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success));
}

/** Aviso tactil de error o validacion fallida. */
export function hapticaError(): void {
  ejecutar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error));
}

/** Advertencia tactil para acciones destructivas confirmadas. */
export function hapticaAdvertencia(): void {
  ejecutar(() => Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning));
}
