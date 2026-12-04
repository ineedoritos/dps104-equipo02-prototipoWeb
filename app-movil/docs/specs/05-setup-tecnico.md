# Spec 05 · Setup técnico: stack, fuentes oficiales y Supabase free tier

Spec de soporte para las issues `[SETUP-01]` y `[SETUP-02]`. Las decisiones están cerradas en `ADR-001`, `ADR-002` y `ADR-006`; aquí se dice **qué se instala, cómo y cómo se verifica**.

> **Regla de versiones:** usar la versión **estable vigente** al momento de crear el proyecto (`npx create-expo-app@latest`, ver §4) y **anotarla en la tabla §1** dentro del mismo PR de `[SETUP-01]`. Se descarta NativeWind por rendimiento; usar `StyleSheet` nativo (`ADR-001`).

---

<a id="stack"></a>

## 1. Stack técnico

| Capa | Tecnología | Versión fijada | Uso |
|---|---|---|---|
| Runtime | Node.js LTS + npm | Node.js **v26.13.1** · npm **11.20.0** | Herramientas de desarrollo. |
| App | Expo SDK (managed) + React Native + **TypeScript estricto** | Expo SDK **58.0.26** · React Native **0.88.1** · React **19.3.0** · TypeScript **6.0.3** | App Android (`RNF01`). |
| Navegación | Expo Router | **58.0.32** | `(auth)`, `(tabs)`, `grupos/[grupoId]/...` (`docs/screens/README.md`). |
| Estilos | **React Native `StyleSheet`** (Expo normal, sin NativeWind) | Incluido en React Native **0.88.1** | `StyleSheet.create` estándar (`ADR-001`). |
| Estado compartido | Redux Toolkit (`@reduxjs/toolkit`) + React Redux (`react-redux`) | `@reduxjs/toolkit` **2.15.0** · `react-redux` **9.3.1** | Dependencias en `SETUP-01`. Configuración en la primera historia que necesite estado compartido (`ADR-001`). |
| Backend | Supabase Cloud **Free** (Auth + PostgreSQL + API + Storage) | — | `ADR-002`. |
| Cliente BD | `@supabase/supabase-js` v2 + `@react-native-async-storage/async-storage` + `react-native-url-polyfill` | Pendiente (`SETUP-02`) | Sesión persistente y llamadas RPC. |
| Migraciones | Supabase CLI (vía `npx supabase`) | Pendiente (`SETUP-02`) | SQL versionado en `supabase/migrations/` **en la raíz del repositorio** (compartido con `app-web/`, `ADR-007`). |
| Calidad | `tsc --noEmit` + `expo lint` (ESLint) | TypeScript **6.0.3** · ESLint **9.39.5** · `eslint-config-expo` **58.0.4** | `typecheck` y `lint` (`ADR-005`). **Sin tests automatizados.** |
| Hardware *(según issue)* | `expo-camera` (`HU08b`), `expo-location` (`HU11`), `expo-notifications` + `expo-device` + `expo-dev-client` (`SETUP-03`) | la del SDK | Instalar **solo** en la issue que lo usa, con `npx expo install`. |
| Push *(Media)* | Firebase (plan **Spark**, gratis) solo para FCM v1 + EAS (Expo) + Supabase Edge Functions | — | `ADR-004`, `[SETUP-03]`. |

---

<a id="fuentes"></a>

## 2. Fuentes de documentación oficial (consultar antes de adivinar)

| Tema | Enlace |
|---|---|
| Crear proyecto Expo (`create-expo-app`) | https://docs.expo.dev/more/create-expo/ |
| Expo Router (rutas, grupos, layouts) | https://docs.expo.dev/router/introduction/ |
| Variables de entorno `EXPO_PUBLIC_*` | https://docs.expo.dev/guides/environment-variables/ |
| ESLint en Expo (`expo lint`) | https://docs.expo.dev/guides/using-eslint/ |
| TypeScript en Expo | https://docs.expo.dev/guides/typescript/ |
| `StyleSheet` en React Native | https://reactnative.dev/docs/stylesheet |
| Redux Toolkit y React Redux | https://redux.js.org/toolkit/introduction/getting-started · https://redux.js.org/react-redux/introduction/getting-started |
| Supabase + Expo React Native (tutorial oficial) | https://supabase.com/docs/guides/getting-started/tutorials/with-expo-react-native |
| Supabase Auth (correo y contraseña) | https://supabase.com/docs/guides/auth/passwords |
| Row Level Security | https://supabase.com/docs/guides/database/postgres/row-level-security |
| Funciones SQL / RPC | https://supabase.com/docs/guides/database/functions |
| Supabase CLI | https://supabase.com/docs/guides/local-development/cli/getting-started |
| Migraciones de BD | https://supabase.com/docs/guides/deployment/database-migrations |
| Límites del plan Free | https://supabase.com/pricing |
| Development builds | https://docs.expo.dev/develop/development-builds/introduction/ |
| Push notifications en Expo (setup) | https://docs.expo.dev/push-notifications/push-notifications-setup/ |
| Credenciales FCM v1 en Expo | https://docs.expo.dev/push-notifications/fcm-credentials/ |
| EAS Build (setup) | https://docs.expo.dev/build/setup/ |
| Supabase Edge Functions + push (ejemplo oficial) | https://supabase.com/docs/guides/functions/examples/push-notifications |
| Planes de Firebase (Spark gratis) | https://firebase.google.com/pricing |
| `expo-camera` / `expo-location` / `expo-notifications` | https://docs.expo.dev/versions/latest/ |

---

<a id="estructura"></a>

## 3. Estructura del repositorio

Las rutas de la app móvil se ejecutan desde `app-movil/`. La carpeta `supabase/` está en la **raíz del repositorio** y los comandos de la CLI de Supabase se ejecutan desde la raíz (`ADR-007`).

```text
supabase/               # (raíz del repo) compartida por app-movil y app-web
├── migrations/         # SQL versionado (esquema, RLS, triggers, RPCs, Storage)
├── seed.sql            # Datos demo (grupos Iglesia / Fútbol / Banco de alimentos)
└── functions/          # Edge Functions (solo push, [SETUP-03])

app-movil/
app/                    # Rutas Expo Router (ver docs/screens/README.md)
components/             # Componentes UI reutilizables (estados cargando/vacío/error)
hooks/
└── useConsulta.ts      # cargando / vacío / error / reintentar para datos remotos (ADR-007)
lib/
├── supabase.ts         # Cliente único (URL + anon key desde EXPO_PUBLIC_*)
├── servicios/          # Un archivo async por área (cuenta, grupos, jornadas, asistencias...)
├── fecha.ts            # Helper de zona America/El_Salvador (ADR-006)
└── errores.ts          # Mapa ERR_* → mensaje en español (database.md#errores)
types/
├── dominio.ts          # Contrato de la interfaz
└── supabase.ts         # Generado con `supabase gen types` (solo lo usa lib/servicios)
.env.example            # Plantilla SIN valores reales
```

**Scripts mínimos en `package.json`:**
```json
{
  "typecheck": "tsc --noEmit",
  "lint": "expo lint"
}
```

---

<a id="setup-01"></a>

## 4. `[SETUP-01]` · Base de la app

1. Generar la base con la plantilla oficial de **Expo** (`create-expo-app`), con Expo Router + TypeScript y sin NativeWind:
   ```bash
   npx create-expo-app@latest --help          # confirmar los flags vigentes antes de usarlos
   npx create-expo-app@latest registro-actividades
   ```
   - El repo ya existe: mover el contenido generado a `app-movil/`, conservar `docs/` y `AGENTS.md`, y fusionar el `.gitignore` generado con el actual.
   - **No** instalar NativeWind ni Tailwind CSS (`ADR-001`: descartado por temas de rendimiento); tampoco instalar Supabase todavía (el cliente se escribe en `[SETUP-02]` según §5.3).
2. Activar `"strict": true` en `tsconfig.json` y comprobar que una pantalla real renderiza estilos con `StyleSheet.create`.
   - Fijar en `app.json` el identificador Android **definitivo**: `"android": { "package": "sv.udb.registroactividades" }`. Firebase (`[SETUP-03]`) queda atado a este valor; cambiarlo después obliga a rehacer credenciales.
3. Crear el esqueleto de rutas: `(auth)/login`, `(tabs)` con 4 pestañas (`Mis grupos`, `Mi historial`, `Notificaciones`, `Cuenta`) y una ruta interna `grupos/[grupoId]`.
4. Crear `lib/fecha.ts` (`ADR-006`) y añadir los scripts `typecheck` y `lint`.
5. Instalar las dependencias de Redux Toolkit y React Redux desde la raíz del proyecto:
   ```bash
   npm install @reduxjs/toolkit react-redux
   ```
   El store, el `Provider` y los slices se incorporan en la primera historia que necesite estado compartido.
6. Anotar versiones en §1.

**Criterios de aceptación:**
- `SETUP01-CA01`: La app abre en Android (Expo Go o dev build) y navega entre las 4 pestañas y una pantalla de pila interna.
- `SETUP01-CA02`: Una pantalla real muestra estilos aplicados con `StyleSheet` nativo de React Native (smoke test visual de `ADR-001`).
- `SETUP01-CA03`: `npm run typecheck` y `npm run lint` terminan sin errores.
- `SETUP01-CA04`: `@reduxjs/toolkit` y `react-redux` figuran como dependencias directas en `package.json` y sus versiones aparecen en `npm ls @reduxjs/toolkit react-redux --depth=0` y en la tabla de stack (§1).

---

<a id="setup-02"></a>

## 5. `[SETUP-02]` · Montar Supabase (free tier, sin tarjeta)

### 5.1 Proyecto y acceso
> **Estado (2026-12-02):** el proyecto de Supabase **ya está creado y vacío** (sin tablas ni migraciones). No se crea otro. La URL y la llave pública se piden a la persona dueña del proyecto; nunca se publican en issues ni en la sala de agentes.

1. Pedir acceso a la organización de Supabase del equipo (*Organization settings → Team*).
2. La contraseña de BD se guarda en un gestor de contraseñas (**nunca en el repo**).

### 5.2 Autenticación
1. *Authentication → Sign In / Providers → Email*: habilitado.
2. **Desactivar "Confirm email"**: el SMTP integrado del plan Free tiene un límite muy bajo de correos por hora y `HU01` no exige confirmar el correo; así la prueba con 3 usuarios no se bloquea.
3. Contraseña mínima: 6 caracteres (coincide con `HU01 CA01`).

### 5.3 Llaves y variables de entorno
1. *Project Settings → API*: copiar **Project URL** y la llave **anon / publishable** (pública).
2. Crear `.env` local (ignorado por git) y `.env.example` en el repo:
   ```env
   EXPO_PUBLIC_SUPABASE_URL=https://<ref>.supabase.co
   EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon-o-publishable-key>
   ```
3. **Prohibido** copiar `service_role` / *secret key* a la app, al `.env` de la app o al repo (`RNF03`).
4. `lib/supabase.ts` crea el cliente con `AsyncStorage`, `autoRefreshToken`, `persistSession` y `detectSessionInUrl: false` (según el tutorial oficial de Expo).

### 5.4 Esquema por migraciones (Supabase CLI, solo nube, sin Docker)
```bash
# desde la raíz del repositorio
npx supabase login
npx supabase init                       # crea supabase/ en la raíz
npx supabase link --project-ref <ref>   # pide la contraseña de BD
npx supabase migration new esquema_inicial
# escribir el SQL en supabase/migrations/<fecha>_esquema_inicial.sql
npx supabase db push                    # aplica en el proyecto cloud
```
La migración inicial incluye, en este orden:
1. `ALTER DATABASE postgres SET timezone TO 'America/El_Salvador';` (`ADR-006`).
2. Las 10 tablas de `docs/database.md` (Alta + Media), con sus `CHECK`, `UNIQUE` e índices parciales, incluidas las columnas que agregó la interfaz (`ref_precision_metros`, `ref_origen`, `ref_direccion`, `fotos_jornada.origen`).
3. Los 3 triggers de `SETUP-02` de `docs/database.md#triggers`.
4. Funciones `es_integrante` / `es_responsable` y RLS de `docs/database.md#rls` (**habilitar RLS en todas las tablas de `public`**).
5. Los RPCs y los triggers de notificación se agregan en **migraciones nuevas** dentro de su issue (`HU03`, `HU07a`, `HU08b`, `HU15`, `HU12-DB`, `HU16-DB`), nunca editando una migración ya aplicada. El bucket `evidencias` llega con `HU10-DB`.
6. Al terminar, correr los *advisors* de seguridad de Supabase (`get_advisors` del MCP o el panel *Advisors*) y corregir lo que marquen sobre RLS.

### 5.5 Datos demo
1. Crear en *Authentication → Users → Add user* (con "Auto confirm") las 5 cuentas de `app-movil/data/usuarios.json` (`carlos@ejemplo.com`, `maria@ejemplo.com`, `diego@ejemplo.com`, `sofia@ejemplo.com`, `andres@ejemplo.com`). La contraseña la elige el equipo y no va al repo.
2. Ejecutar `supabase/seed.sql` en el *SQL Editor*. Lo genera `python supabase/generar_seed.py` a partir de `app-movil/data/*.json` (el mock actual), para que la app se vea igual con datos reales: grupos *Banco de Alimentos*, *Fútbol Comunitario* y *Voluntariado Parroquial*, sus jornadas, asistencias, solicitudes y notificaciones. Busca a las personas por correo, falla con un mensaje claro si falta alguna cuenta y se puede repetir sin duplicar. Las fotos de ejemplo no se siembran (llegan con Storage en `HU10-DB`).
3. Las cuentas de la prueba con usuarios de `docs/e2e-manual-guide.md` (Mariana, Ana y Luis) se crean aparte antes de esa prueba.

### 5.7 Base del cliente en la app (sin migrar pantallas)
1. `npx expo install @supabase/supabase-js @react-native-async-storage/async-storage react-native-url-polyfill` y anotar versiones en §1.
2. `lib/supabase.ts` (§5.3), `hooks/useConsulta.ts` y `lib/errores.ts` con el mapa `ERR_*` (`ADR-007`).
3. Generar `types/supabase.ts` con `npx supabase gen types typescript --linked`.
4. **No** cambiar hooks ni pantallas: cada `HUxx` migra su área (`docs/issues-backlog.md#migracion`).

### 5.6 Límites del plan Free a tener en cuenta
- Se **pausa tras 7 días sin actividad**: reactivar desde el dashboard (los datos se conservan).
- Máximo 2 proyectos activos por organización gratuita.
- Usar un solo proyecto para desarrollo y la prueba del 2–4 dic.

**Criterios de aceptación:**
- `SETUP02-CA01`: Las 10 tablas existen con nombres exactos de `docs/database.md` y RLS habilitado en todas.
- `SETUP02-CA02`: `SHOW timezone;` devuelve `America/El_Salvador`.
- `SETUP02-CA03`: Registrarse en Auth crea automáticamente la fila en `public.usuarios`; crear un grupo agrega al creador como `responsable`.
- `SETUP02-CA04`: Desde Android con la `anon key`, un usuario sin membresía **no** ve grupos ajenos (RLS comprobada).
- `SETUP02-CA05`: El repo contiene `supabase/migrations/` y `supabase/seed.sql` en la raíz y `app-movil/.env.example`, y **no** contiene `.env` ni `service_role`.
- `SETUP02-CA06`: `lib/supabase.ts`, `hooks/useConsulta.ts` y `types/supabase.ts` existen; la app sigue funcionando igual con el mock (`typecheck` y `lint` sin errores).
- `SETUP02-CA07`: Los *advisors* de seguridad de Supabase no reportan tablas de `public` sin RLS.

---

<a id="setup-03"></a>

## 6. `[SETUP-03]` · Push Android: Firebase FCM v1 + Development Build *(Media · antes de `HU16`)*

Se hace **al entrar a `MVP · Media`**, no antes (`ADR-004`). **Estado (2026-12-03):** implementado (`app.config.js`, `eas.json`, `lib/push.ts`, `supabase/functions/enviar-push`). En lugar de un Database Webhook del panel, la llamada la hace el trigger `enviar_push` de la migracion, para que quede versionada. El equipo ya tiene los archivos JSON de Firebase (`google-services.json` y la clave de la cuenta de servicio). Se guardan fuera del repo (`google-services.json` ya está en `app-movil/.gitignore`). La prioridad ahora es la migración a Supabase; esta sección se ejecuta después de `HU16-DB`. Deja la infraestructura lista y probada con un push de prueba; la lógica de eventos, la bandeja y el registro de tokens por usuario son de `[HU16]`.

### 6.1 Firebase (solo credenciales, sin usar otros servicios)
1. https://console.firebase.google.com → **Crear proyecto** `registro-actividades-udb` (plan **Spark**, sin tarjeta; Analytics desactivado).
2. **Agregar app Android** con el paquete exacto de `app.json` (`sv.udb.registroactividades`) → descargar `google-services.json`.
3. *Configuración del proyecto → Cuentas de servicio → Generar nueva clave privada* → archivo JSON de la **cuenta de servicio** (es secreto: **nunca** al repo).

### 6.2 Expo / EAS
1. Crear cuenta gratuita en https://expo.dev, `npm i -g eas-cli`, `eas login` y `eas init` (agrega `extra.eas.projectId` a la config; lo usa `getExpoPushTokenAsync`).
2. Subir la clave de cuenta de servicio a Expo: `eas credentials` → *Android* → *Google Service Account* → **FCM V1**.
3. `google-services.json` sigue ignorado por git: se pasa a EAS como variable de tipo archivo (`eas env:create --name GOOGLE_SERVICES_JSON --type file`) y `app.config.ts` usa `android.googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json'`.
4. `npx expo install expo-dev-client expo-notifications expo-device` y configurar el plugin `expo-notifications` (canal Android por defecto).
5. Compilar el **Development Build**: `eas build --profile development --platform android` (cola gratuita en la nube) o `npx expo run:android` con Android SDK local. Instalar el APK en los teléfonos del equipo.

### 6.3 Supabase (envío desde el servidor)
1. Crear la Edge Function `enviar-push` (`npx supabase functions new enviar-push`): recibe la fila insertada en `notificaciones`, busca los `tokens_push` activos de `usuario_id` y llama a `https://exp.host/--/api/v2/push/send`.
2. La función corre **dentro de Supabase**: ahí sí puede usar la llave de servidor que Supabase le inyecta (nunca en la app, `RNF03`).
3. `npx supabase functions deploy enviar-push` y crear el **Database Webhook** *INSERT en `notificaciones` → `enviar-push`* (*Database → Webhooks*).

### 6.4 Límites y riesgos
- La cola gratuita de EAS Build puede tardar; compilar el Dev Build **el primer día de Media**.
- El push **no funciona en Expo Go**; la bandeja in-app sí (`ADR-004`).

**Criterios de aceptación:**
- `SETUP03-CA01`: El Development Build se instala en Android y abre la app con el paquete `sv.udb.registroactividades`.
- `SETUP03-CA02`: La app obtiene un `ExponentPushToken[...]` tras conceder permiso, y un push de prueba enviado desde https://expo.dev/notifications llega al teléfono.
- `SETUP03-CA03`: Insertar manualmente una fila en `notificaciones` (SQL Editor) para un usuario con token dispara `enviar-push` y llega el push.
- `SETUP03-CA04`: El repo no contiene `google-services.json`, la clave de la cuenta de servicio ni llaves de servidor de Supabase.
