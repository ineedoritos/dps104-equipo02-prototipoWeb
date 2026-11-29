# Spec 06 · Cámara QR, ubicación y mapa (funciones nativas)

Implementa la función nativa de la clase (navegación + función nativa con permisos y respuesta cuando se niegan) sobre las pantallas de la T Fase 2: **14 / 14a–14d** (escáner y permiso de cámara), **07a** (ubicación de jornada) y la comprobación GPS de **HU11**.

| Tarea | Prioridad | Estado |
|---|---|---|
| [A · Cámara QR con fallback](#tarea-a) | Alta (`HU08`, `RNF04`) | Lista para implementar |
| [B · Ubicación GPS puntual](#tarea-b) | Media (`HU11`) | Lista para implementar |
| [C · Mapa y autocompletado para el responsable](#tarea-c) | Fuera del MVP hoy | **Bloqueada:** necesita decisión del equipo |

---

## 1. Research (2026-11-28)

| Necesidad | Candidatas | Elección | Por qué |
|---|---|---|---|
| Leer QR | `expo-camera` (`CameraView` + `barcodeScannerSettings`), `react-native-vision-camera` | **`expo-camera` ~58** | Es del SDK, funciona en Expo Go, trae `useCameraPermissions` y lectura de QR integrada. Vision Camera exige build de desarrollo y más configuración. |
| GPS puntual | `expo-location` | **`expo-location` ~58** | `requestForegroundPermissionsAsync` + `getCurrentPositionAsync` devuelven `coords.accuracy` en metros, que es lo que pide `HU11 CA02` (≤ 50 m). Funciona en Expo Go. |
| Mapa (tarea C) | `react-native-maps`, `expo-maps` | **`react-native-maps`** (a confirmar en el spike) | Es la opción documentada por Expo y funciona en Expo Go. `expo-maps` exige build de desarrollo y salió como alpha (SDK 53); no se confirmó que sea estable en SDK 58. Ambas usan Google Maps en Android y piden API key en builds propios. |
| Autocompletado (tarea C) | Google Places Autocomplete (New), Photon (OSM), Nominatim | **Photon detrás de una interfaz**; Google como reemplazo | Photon es gratis, sin key y hecho para "buscar mientras escribes", con uso razonable. **Nominatim prohíbe el autocompletado del lado del cliente** en su servidor público. Google tiene 10 000 solicitudes gratis al mes, pero exige cuenta de facturación y una key. |

Fuentes: [expo-camera v58](https://docs.expo.dev/versions/v58.0.0/sdk/camera/), [expo-location](https://docs.expo.dev/versions/latest/sdk/location), [react-native-maps en Expo v58](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/), [expo-maps v58](https://docs.expo.dev/versions/v58.0.0/sdk/maps/), [anuncio de expo-maps (alpha)](https://expo.dev/blog/introducing-expo-maps-a-modern-maps-api-for-expo-developers), [política de Nominatim](https://operations.osmfoundation.org/policies/nominatim/), [Photon](https://github.com/komoot/photon), [precios de Places Autocomplete (New)](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing).

---

## 2. Correcciones al planteamiento inicial

1. **Mapa y autocompletado contradicen el alcance entregado.** `HU11 CA04` dice "no se muestran mapas interactivos" y `00-general.md` deja los mapas fuera del MVP (igual que la T Fase 2). Por eso la tarea C queda bloqueada hasta que el equipo decida si cambia ese criterio. Propuesta de nuevo `CA04`: *"El participante nunca ve un mapa ni se rastrea su ubicación. El responsable puede ajustar el punto de referencia en un mapa al crear la jornada."*
2. **El participante ya tiene fallback; no hace falta un "bypass" en la base.** `HU11 CA03` + `HU07 CA05`: si no hay permiso, precisión o está fuera del radio, no se confirma el QR y **el responsable lo registra manualmente**. Después, el participante puede pedir revisión (`HU13`). Un permiso de excepción por jornada o grupo debilitaría la verificación y ya existe un apagado legítimo: el responsable desactiva "Ubicación" en Configuración para las jornadas siguientes. Recomendación: **no agregar tablas ni columnas de excepción**.
3. **`asistencia-demo` solo puede existir en la demo.** Un código fijo no vence ni se revoca, así que no cumple `HU08 CA01`. Se acepta solo mientras la app use datos de prueba (sin Supabase) y nunca lo acepta el RPC real.
4. **Las API keys no van al repositorio**, que es público. Si se usa Google (mapa en build propio o Places), la key va en variables de EAS o `app.config.ts` leyendo el entorno, restringida a la app Android.
5. **El autocompletado no sustituye al GPS para validar.** Un punto elegido en el mapa es una referencia declarada por el responsable, no una lectura. Se guarda su origen (ver sección 6).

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

## 5. Tarea C · Mapa y autocompletado para el responsable (bloqueada)

**No se integra a `main` hasta que el equipo cambie `HU11 CA04` y el alcance** (sección 2.1). Se puede hacer como spike en una rama con un PR en borrador.

**Flujo propuesto (solo responsable, en 07a)**
1. "Buscar lugar": `CampoTexto` con autocompletado (desde 3 caracteres, espera de 400 ms, máximo 5 sugerencias, priorizando El Salvador).
2. Al elegir una sugerencia, el mapa se centra con un pin.
3. El pin se ajusta tocando el mapa o arrastrándolo.
4. "Usar mi ubicación actual" (tarea B) centra el pin con GPS.
5. "Confirmar ubicación" guarda latitud, longitud, origen y dirección.

**Implementación**
- `ProveedorLugares` (interfaz `buscar(texto) → Sugerencia[]`) con una implementación Photon. Mostrar la atribución "© OpenStreetMap". Google Places (New) queda como alternativa si se consigue una key.
- Mapa con `react-native-maps` (`MapView` + `Marker` arrastrable). Confirmar en el spike que funciona en Expo Go y qué hace falta para un build propio (key de Google Maps fuera del repo).
- El participante **nunca** ve el mapa.
- Fallback sin red o sin resultados: queda "Usar mi ubicación actual" (GPS).

**Entrega del spike:** PR en borrador con capturas, prueba en Expo Go y en un build si es posible, más una nota de costos y límites de Photon y Google.

---

## 6. Cambios en la base (`docs/database.md`)

| Tabla | Columna | Tarea | Estado |
|---|---|---|---|
| `jornadas` | `ref_precision_metros integer NULL CHECK (ref_precision_metros >= 0)` | B | Propuesta: la app ya muestra la precisión al fijar la referencia. |
| `jornadas` | `ref_origen text NULL CHECK (ref_origen IN ('gps','mapa'))` | C | Solo si se aprueba la tarea C. |
| `jornadas` | `ref_direccion text NULL` | C | Solo si se aprueba la tarea C; es un texto para mostrar, no se valida. |

- El RPC `registrar_asistencia_qr` **no cambia**: compara siempre contra `(ref_latitud, ref_longitud)` con radio de 100 m y precisión ≤ 50 m, sin importar `ref_origen`.
- **No se agregan** columnas ni tablas de excepción para el participante (sección 2.2).
- `codigos_qr` no cambia: `asistencia-demo` nunca se guarda ni se acepta en el servidor.
