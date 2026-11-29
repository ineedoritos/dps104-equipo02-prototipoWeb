# Spec 06 · Cámara QR, ubicación y búsqueda de lugar (funciones nativas)

Implementa la función nativa de la clase (navegación + función nativa con permisos y respuesta cuando se niegan) sobre las pantallas de la T Fase 2: **14 / 14a–14d** (escáner y permiso de cámara), **07a** (ubicación de jornada) y la comprobación GPS de **HU11**.

| Tarea | Prioridad | Estado |
|---|---|---|
| [A · Cámara QR con fallback](#tarea-a) | Alta (`HU08`, `RNF04`) | Lista para implementar |
| [B · Ubicación GPS puntual](#tarea-b) | Media (`HU11`) | Lista para implementar |
| [C · Búsqueda del lugar sin mapa (responsable)](#tarea-c) | Media (`HU11`) | Lista para implementar (decisión del equipo, 2026-11-28) |

---

## 1. Research (2026-11-28)

| Necesidad | Candidatas | Elección | Por qué |
|---|---|---|---|
| Leer QR | `expo-camera` (`CameraView` + `barcodeScannerSettings`), `react-native-vision-camera` | **`expo-camera` ~58** | Es del SDK, funciona en Expo Go, trae `useCameraPermissions` y lectura de QR integrada. Vision Camera exige build de desarrollo y más configuración. |
| GPS puntual | `expo-location` | **`expo-location` ~58** | `requestForegroundPermissionsAsync` + `getCurrentPositionAsync` devuelven `coords.accuracy` en metros, que es lo que pide `HU11 CA02` (≤ 50 m). Funciona en Expo Go. |
| Mapa (tarea C) | `react-native-maps`, `expo-maps` | **Descartado** | `HU11 CA04` y el alcance dejan los mapas interactivos fuera del MVP. Además, ambas librerías piden una API key de Google en builds propios. |
| Autocompletado (tarea C) | Google Places Autocomplete (New), Photon (OSM), Nominatim | **Photon limitado a El Salvador** (aprobado), con `axios` | Photon es gratis, sin key y hecho para "buscar mientras escribes", con uso razonable. **Nominatim prohíbe el autocompletado del lado del cliente** en su servidor público. Google tiene 10 000 solicitudes gratis al mes, pero exige cuenta de facturación y una key. |

Fuentes: [expo-camera v58](https://docs.expo.dev/versions/v58.0.0/sdk/camera/), [expo-location](https://docs.expo.dev/versions/latest/sdk/location), [react-native-maps en Expo v58](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/), [expo-maps v58](https://docs.expo.dev/versions/v58.0.0/sdk/maps/), [anuncio de expo-maps (alpha)](https://expo.dev/blog/introducing-expo-maps-a-modern-maps-api-for-expo-developers), [política de Nominatim](https://operations.osmfoundation.org/policies/nominatim/), [Photon](https://github.com/komoot/photon), [precios de Places Autocomplete (New)](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing).

---

## 2. Correcciones al planteamiento inicial

1. **Sin mapa.** `HU11 CA04` y el alcance dejan fuera los mapas interactivos. El responsable busca el lugar por texto y confirma el punto con GPS al iniciar la jornada; `HU11 CA01` ya permite fijar la referencia "al crear o iniciar la jornada", así que ningún criterio cambia.
2. **El participante ya tiene fallback; no hace falta un "bypass" en la base.** `HU11 CA03` + `HU07 CA05`: si no hay permiso, precisión o está fuera del radio, no se confirma el QR y **el responsable lo registra manualmente**. Después, el participante puede pedir revisión (`HU13`). Un permiso de excepción por jornada o grupo debilitaría la verificación y ya existe un apagado legítimo: el responsable desactiva "Ubicación" en Configuración para las jornadas siguientes. Recomendación: **no agregar tablas ni columnas de excepción**.
3. **`asistencia-demo` solo puede existir en la demo.** Un código fijo no vence ni se revoca, así que no cumple `HU08 CA01`. Se acepta solo mientras la app use datos de prueba (sin Supabase) y nunca lo acepta el RPC real.
4. **Las API keys no van al repositorio**, que es público. Si se usa Google (mapa en build propio o Places), la key va en variables de EAS o `app.config.ts` leyendo el entorno, restringida a la app Android.
5. **El autocompletado no sustituye al GPS.** El punto de un lugar buscado es su centro (un campus mide cientos de metros) y con un radio de 100 m puede dejar "fuera" a quien está en otro edificio. Por eso se guarda su origen y se confirma con GPS en el sitio (sección 5).

---

<a id="tarea-a"></a>

## 3. Tarea A · Cámara QR con fallback por código

**Pantallas:** 14, 14a–14d, confirmación QR, 11 (Mostrar QR) y 21/21a (fotos, mismo permiso).

**Archivos:** `features/jornadas/hooks/usePermisoCamara.ts`, `features/jornadas/components/VisorCamara.tsx`, `features/jornadas/hooks/useEscanerQR.ts`, `features/jornadas/hooks/useEvidencias.ts`, `app/grupos/[grupoId]/jornadas/[jornadaId]/escanear-qr.tsx`, `mostrar-qr.tsx`, `app.json`, nuevo `lib/qrDemo.ts`.

**Implementación**
- Instalar con `npx expo install expo-camera`. Agregar el plugin en `app.json` con `cameraPermission` en español: *"La cámara se usa para leer el código QR de la jornada y tomar fotos de evidencia."*
- `usePermisoCamara` usa `useCameraPermissions()` y **conserva su interfaz** (`estado`, `solicitar`, `denegar`, `abrirAjustes`). Mapear `granted → concedido`, `denied → denegado`, `undetermined → sin_solicitar`. Si `canAskAgain` es `false`, "Volver a solicitar permiso" abre Ajustes.
- `VisorCamara` muestra `CameraView` con `barcodeScannerSettings={{ barcodeTypes: ['qr'] }}` y `onBarcodeScanned`. Ignora lecturas mientras se procesa una (sin registros duplicados, `HU08 CA04`). Si la cámara falla al iniciar (`onMountError`), pasa al fallback.
- **Fallback por código** (cámara negada, falla o no existe): `CampoTexto` "Escribe el código que muestra el responsable" + "Registrar". Usa la misma validación que el escaneo.
- **Demo:** `lib/qrDemo.ts` exporta `CODIGO_QR_DEMO = 'asistencia-demo'`. El texto leído o escrito se compara con `trim().toLowerCase()`. Si coincide → `registrarAsistenciaQR(jornadaId, 'VALIDO', ubicacion)`; cualquier otro texto → `'INVALIDO'` con el mensaje *"Este código no es de la jornada. Pide al responsable que lo muestre de nuevo."* Mostrar QR codifica `asistencia-demo` para que un teléfono pueda escanear a otro.
- Quitar "Simular sin permiso" y demás atajos de cámara que ya no hagan falta. Los casos de GPS se quedan hasta la tarea B.

**Criterios de aceptación**
- `CA-A1`: Con permiso, al enfocar un QR `asistencia-demo` se registra la marca (entrada, salida o presencia) y se abre la confirmación; "atrás" no reabre el escáner.
- `CA-A2`: Un QR con otro texto no registra nada y muestra el error con "Volver a escanear".
- `CA-A3`: "No permitir" o negar el aviso del sistema lleva a "Cámara no disponible" sin registrar nada; el estado previo (por ejemplo, la entrada) se conserva.
- `CA-A4`: Con el permiso negado o la cámara rota, escribir `asistencia-demo` registra la marca igual que el escaneo.
- `CA-A5`: Si el sistema ya no muestra el aviso, el botón abre los Ajustes del teléfono.
- `CA-A6`: La toma de fotos de evidencia usa el mismo permiso y, si se niega, permite continuar sin foto.

**Fuera de alcance:** validación real del token en Supabase, linterna y zoom.

---

<a id="tarea-b"></a>

## 4. Tarea B · Ubicación GPS puntual

**Pantallas:** 07a (referencia del responsable) y 14 (comprobación al escanear, con `gps_habilitado`).

**Archivos:** `lib/ubicacionSimulada.ts` → nuevo `lib/ubicacion.ts` (o un hook `useUbicacion`), `features/jornadas/hooks/useFormularioJornada.ts`, `features/jornadas/hooks/useEscanerQR.ts`, `features/jornadas/components/UbicacionJornada.tsx`, `app.json`.

**Implementación**
- Instalar con `npx expo install expo-location`. Agregar el plugin con `locationWhenInUsePermission`: *"La ubicación se usa solo al fijar el lugar de una jornada o al registrar tu asistencia por QR."* Solo primer plano; nunca segundo plano.
- `obtenerUbicacionActual()` conserva su contrato (`LecturaUbicacion | 'sin_permiso'`): pide permiso, lee con `Accuracy.High` y devuelve `precision_metros = coords.accuracy`. Agregar `'sin_senal'` si se agota el tiempo (por ejemplo, 15 s).
- `distanciaMetros` se mantiene (Haversine) para la validación local de la demo.
- **Responsable (07a):** sin permiso → mensaje + "Abrir ajustes" + "Reintentar". Si la precisión es mayor a 50 m, avisar: *"La señal es débil (precisión de X m). Acércate a un lugar abierto y vuelve a capturar."*
- **Participante (14):** sin permiso, poca precisión o fuera de radio → no se registra la marca; mensaje claro + "Reintentar" y *"Si no puedes, pide al responsable que registre tu asistencia."* **Sin bypass** (sección 2.2).
- Los casos simulados se quedan solo bajo `__DEV__`.

**Criterios de aceptación**
- `CA-B1`: Con permiso, el responsable fija la referencia y ve la precisión y la hora de captura.
- `CA-B2`: Con `gps_habilitado`, un participante a 100 m o menos y con precisión ≤ 50 m registra su marca.
- `CA-B3`: Fuera de radio, sin permiso o con precisión > 50 m, no se registra nada y se ofrece reintentar.
- `CA-B4`: No se pide la ubicación en otras pantallas ni en segundo plano.

---

<a id="tarea-c"></a>

## 5. Tarea C · Búsqueda del lugar sin mapa (responsable)

**Pantalla:** 07a (ubicación de jornada). Solo la ve el responsable; el participante no busca lugares.

**Prueba contra Photon (2026-11-28):**

| Búsqueda | Resultado limitado a El Salvador |
|---|---|
| `Fusalmo` | Centro Juvenil Salesiano FUSALMO, Ciudad Delgado (13.71775, -89.13947) |
| `universidad don bosco` | UDB Soyapango (13.71605, -89.15401) y UDB Antiguo Cuscatlán (13.67418, -89.23678) |
| `Metrocentro San Salvador` | Metrocentro, San Salvador (13.70607, -89.21162) |
| `UDB` | Solo "Hangar UDB": las siglas dependen de cómo esté escrito el lugar en OpenStreetMap |

Sin limitar al país, "UDB" y "UCA" devuelven lugares de Europa y de Nicaragua: **el límite es obligatorio**.

**Cliente HTTP reutilizable (axios)**
- Instalar `axios` y crear `lib/httpCliente.ts`: una instancia `axios.create` con `timeout` de 8 s y `Accept: application/json`.
- Exporta `crearCliente(baseURL)` para cada servicio externo y `mensajeDeErrorHttp(error)`, que traduce sin red, tiempo agotado, respuestas 4xx/5xx y cancelación a mensajes claros (cancelar no muestra error).
- Las búsquedas reciben un `AbortSignal` para cancelar la anterior.
- Ningún componente ni hook llama a `fetch` o `axios` directamente: usan `lib/lugares.ts` (y en el futuro, otros servicios sobre `httpCliente`). Supabase seguirá con su propio cliente.

**Implementación**
- `lib/lugares.ts` con la interfaz `ProveedorLugares` (`buscar(texto, signal) → Sugerencia[]`, donde `Sugerencia = { nombre, detalle, latitud, longitud }`) y una implementación Photon sobre `httpCliente`: `GET https://photon.komoot.io/api/?q=<texto>&bbox=-90.13,13.15,-87.68,14.45&limit=5`. Se busca desde 3 caracteres, con una espera de 400 ms entre teclas, y se cancela la búsqueda anterior.
- Cada sugerencia muestra nombre y ciudad (hay lugares repetidos, como los dos campus de la UDB). Agregar la atribución "Datos © OpenStreetMap".
- Al elegir una sugerencia (o capturar el GPS actual) el responsable puede escoger el radio permitido (`50 m`, `100 m` por defecto, `150 m` o `200 m`, guardado en `ref_radio_metros`) y ve una **vista previa estática no interactiva** sobre mosaicos de OpenStreetMap (sin API key y compatible con Expo Go y APK) que dibuja a escala el punto y el círculo del radio elegido, respetando `HU11 CA04` ("no se muestran mapas interactivos"). Si salió de búsqueda se guarda `ref_origen = 'busqueda'` y `ref_direccion = "<nombre>, <ciudad>"`, y se muestra: *"Ubicación aproximada. Cuando inicie la jornada, confírmala en el lugar."*
- En el detalle de la jornada (responsable), si `ref_origen = 'busqueda'` y la jornada está en curso, aparece "Confirmar ubicación con GPS"; usa la tarea B y cambia `ref_origen` a `'gps'`.
- "Usar mi ubicación actual" (tarea B) sigue como opción directa en 07a y resuelve calle/colonia + ciudad mediante Photon reverse con fallback al geocodificador nativo.
- Errores: sin red o error del servicio → *"No pudimos buscar lugares. Usa tu ubicación actual o intenta de nuevo."* Sin resultados → *"No encontramos ese lugar. Prueba con el nombre completo, por ejemplo Universidad Don Bosco."*
- No usar el servidor público de Nominatim. No usar Google ni subir API keys.

**Criterios de aceptación**
- `CA-C1`: Escribir "universidad don bosco" muestra los dos campus de El Salvador con su ciudad, y ningún resultado de otro país.
- `CA-C2`: Al elegir un lugar o capturar GPS, el responsable puede elegir el radio (`50`, `100`, `150` o `200` m) y ve la vista previa estática con el círculo del radio dibujado a escala; si fue búsqueda, ve además el aviso para confirmarla.
- `CA-C3`: En una jornada en curso con referencia aproximada, el responsable la confirma con GPS y el aviso desaparece.
- `CA-C4`: Sin red, la búsqueda muestra el error y "Usar mi ubicación actual" sigue funcionando.
- `CA-C5`: No se muestra ningún mapa interactivo y el participante nunca ve la búsqueda ni la vista previa.
- `CA-C6`: Toda llamada HTTP pasa por `lib/httpCliente.ts`.

**Fuera de alcance:** mapa interactivo o arrastrar el pin, Google Places y búsquedas guardadas.

---

## 6. Cambios en la base (`docs/database.md`)

| Tabla | Columna | Tarea | Estado |
|---|---|---|---|
| `jornadas` | `ref_precision_metros integer NULL CHECK (ref_precision_metros >= 0)` | B | Precisión de la captura GPS; `NULL` si salió de la búsqueda. |
| `jornadas` | `ref_origen text NULL CHECK (ref_origen IN ('gps','busqueda'))` | B y C | `'gps'` si se capturó en el sitio; `'busqueda'` si salió del autocompletado y falta confirmarla. |
| `jornadas` | `ref_direccion text NULL` | B y C | Nombre y ciudad del lugar elegido o resuelto; solo para mostrar, no se valida. |
| `jornadas` | `ref_radio_metros integer NOT NULL DEFAULT 100 CHECK (ref_radio_metros IN (50, 100, 150, 200))` | C | Radio permitido en metros elegido por el responsable (`100` m por defecto). |

- El RPC `registrar_asistencia_qr` compara siempre contra `(ref_latitud, ref_longitud)` con radio `<= jornada.ref_radio_metros` (`100` m por defecto) y precisión ≤ 50 m, sin importar `ref_origen`.
- **No se agregan** columnas ni tablas de excepción para el participante (sección 2.2).
- `codigos_qr` no cambia: `asistencia-demo` nunca se guarda ni se acepta en el servidor.
