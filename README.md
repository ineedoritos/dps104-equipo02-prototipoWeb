# Registro de actividades

Aplicacion de Android para llevar la asistencia y las horas de un grupo. La persona responsable crea jornadas, pasa lista y revisa los reportes. Cada participante puede registrar su asistencia con un QR, consultar sus horas y pedir una revision.

Proyecto de DPS104, Universidad Don Bosco, equipo 02. Integrantes: Christian Levi Gonzalez Castro (GC242649) y Gerardo Rafael Bonilla Saz (BS242634).

## Modulos

- [App movil](app-movil/) implementada con React Native, Expo y Expo Router. Usa Supabase para autenticacion, datos y fotos.
- [Portal web](app-web/) para consultar reportes y [prototipo inicial](prototipo-web/).
- [Backend](supabase/) con migraciones y funciones del proyecto.

## Ejecutar la app en Android

Necesitas Git, Node.js 22.13 o posterior de la serie 22 con npm, y un telefono Android con depuracion USB o un emulador iniciado. Para compilar localmente instala Android Studio con el SDK de Android, las herramientas de plataforma y un JDK compatible con Gradle.

1. Clona el proyecto e instala las dependencias de la app:

   ```sh
   git clone https://github.com/ineedoritos/dps104-equipo02-prototipoWeb.git registro-actividades
   cd registro-actividades/app-movil
   npm ci
   ```

2. Copia `.env.example` a `.env` dentro de `app-movil`. En PowerShell puedes usar `Copy-Item .env.example .env`. Pide al equipo la URL y la clave publica del proyecto Supabase configurado y completa `EXPO_PUBLIC_SUPABASE_URL` y `EXPO_PUBLIC_SUPABASE_ANON_KEY`. Las variables de Expo se incluyen en el cliente, por lo que deben contener solo valores publicos.

3. Para probar las notificaciones push, solicita al equipo el archivo de configuracion de Firebase para Android y colocalo en `app-movil/google-services.json` antes de compilar. Usa un telefono fisico para esa prueba.

4. Conecta el telefono, acepta la autorizacion de depuracion o inicia el emulador. Desde `app-movil`, compila e instala el cliente de desarrollo:

   ```sh
   npx expo run:android
   ```

   Si ya tienes instalado el cliente de desarrollo compatible del equipo, puedes iniciar el servidor con `npm run android`. Usa el cliente de desarrollo para cargar los modulos nativos de esta app.

5. Inicia sesion con una cuenta de prueba del equipo. Para comprobar el flujo completo necesitas un grupo con responsable y participante. El responsable abre una jornada y registra la asistencia. El participante abre **Mis asistencias**, selecciona la jornada y comprueba el **Detalle de asistencia**.

## Verificacion

Desde `app-movil`, ejecuta `npm run typecheck` y `npm run lint`. Para probar permisos, registro QR, errores de red y persistencia, sigue la [guia de pruebas manuales](app-movil/docs/e2e-manual-guide.md).
