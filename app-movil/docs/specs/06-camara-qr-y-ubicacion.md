# Spec 06 Â· CÃ¡mara QR, ubicaciÃ³n, bÃºsqueda de lugar y fotos (funciones nativas)

Implementa la funciÃ³n nativa de la clase (navegaciÃ³n + funciÃ³n nativa con permisos y respuesta cuando se niegan) sobre las pantallas de la T Fase 2: **14 / 14aâ€“14d** (escÃ¡ner y permiso de cÃ¡mara), **07a** (ubicaciÃ³n de jornada), **21 / 21aâ€“21b** (fotos de evidencia) y la comprobaciÃ³n GPS de **HU11**.

| Tarea | Prioridad | Estado |
|---|---|---|
| [A Â· CÃ¡mara QR con fallback](#tarea-a) | Alta (`HU08`, `RNF04`) | Lista para implementar |
| [B Â· UbicaciÃ³n GPS puntual](#tarea-b) | Media (`HU11`) | Lista para implementar |
| [C Â· BÃºsqueda del lugar sin mapa (responsable)](#tarea-c) | Media (`HU11`) | Lista para implementar (decisiÃ³n del equipo, 2026-11-28) |
| [D Â· Fotos de evidencia con cÃ¡mara o galerÃ­a](#tarea-d) | Media (`HU10`, `RNF04`) | Lista para implementar |

---

## 1. Research (2026-11-28)

| Necesidad | Candidatas | ElecciÃ³n | Por quÃ© |
|---|---|---|---|
| Leer QR | `expo-camera` (`CameraView` + `barcodeScannerSettings`), `react-native-vision-camera` | **`expo-camera` ~58** | Es del SDK, funciona en Expo Go, trae `useCameraPermissions` y lectura de QR integrada. Vision Camera exige build de desarrollo y mÃ¡s configuraciÃ³n. |
| GPS puntual | `expo-location` | **`expo-location` ~58** | `requestForegroundPermissionsAsync` + `getCurrentPositionAsync` devuelven `coords.accuracy` en metros, que es lo que pide `HU11 CA02` (â‰¤ 50 m). Funciona en Expo Go. |
| Mapa (tarea C) | `react-native-maps`, `expo-maps` | **Descartado** | `HU11 CA04` y el alcance dejan los mapas interactivos fuera del MVP. AdemÃ¡s, ambas librerÃ­as piden una API key de Google en builds propios. |
| Autocompletado (tarea C) | Google Places Autocomplete (New), Photon (OSM), Nominatim | **Photon limitado a El Salvador** (aprobado), con `axios` | Photon es gratis, sin key y hecho para "buscar mientras escribes", con uso razonable. **Nominatim prohÃ­be el autocompletado del lado del cliente** en su servidor pÃºblico. Google tiene 10 000 solicitudes gratis al mes, pero exige cuenta de facturaciÃ³n y una key. |
| Fotos de evidencia (tarea D) | `expo-image-picker`, `expo-camera`, `react-native-image-picker` | **`expo-image-picker` ~58** | `launchCameraAsync` y `launchImageLibraryAsync` resuelven cÃ¡mara y galerÃ­a con compresiÃ³n (`quality`), usan el Photo Picker del sistema en Android sin permisos amplios de almacenamiento y funcionan en Expo Go. `expo-camera` no abre la galerÃ­a y `react-native-image-picker` exige build nativo. |

Fuentes: [expo-camera v58](https://docs.expo.dev/versions/v58.0.0/sdk/camera/), [expo-location](https://docs.expo.dev/versions/latest/sdk/location), [expo-image-picker v58](https://docs.expo.dev/versions/v58.0.0/sdk/imagepicker/), [react-native-maps en Expo v58](https://docs.expo.dev/versions/v58.0.0/sdk/map-view/), [expo-maps v58](https://docs.expo.dev/versions/v58.0.0/sdk/maps/), [anuncio de expo-maps (alpha)](https://expo.dev/blog/introducing-expo-maps-a-modern-maps-api-for-expo-developers), [polÃ­tica de Nominatim](https://operations.osmfoundation.org/policies/nominatim/), [Photon](https://github.com/komoot/photon), [precios de Places Autocomplete (New)](https://developers.google.com/maps/documentation/places/web-service/usage-and-billing).

---

## 2. Correcciones al planteamiento inicial

1. **Sin mapa.** `HU11 CA04` y el alcance dejan fuera los mapas interactivos. El responsable busca el lugar por texto y confirma el punto con GPS al iniciar la jornada; `HU11 CA01` ya permite fijar la referencia "al crear o iniciar la jornada", asÃ­ que ningÃºn criterio cambia.
2. **El participante ya tiene fallback; no hace falta un "bypass" en la base.** `HU11 CA03` + `HU07 CA05`: si no hay permiso, precisiÃ³n o estÃ¡ fuera del radio, no se confirma el QR y **el responsable lo registra manualmente**. DespuÃ©s, el participante puede pedir revisiÃ³n (`HU13`). Un permiso de excepciÃ³n por jornada o grupo debilitarÃ­a la verificaciÃ³n y ya existe un apagado legÃ­timo: el responsable desactiva "UbicaciÃ³n" en ConfiguraciÃ³n para las jornadas siguientes. RecomendaciÃ³n: **no agregar tablas ni columnas de excepciÃ³n**.
3. **`asistencia-demo` solo puede existir en la demo.** Un cÃ³digo fijo no vence ni se revoca, asÃ­ que no cumple `HU08 CA01`. Se acepta solo mientras la app use datos de prueba (sin Supabase) y nunca lo acepta el RPC real.
4. **Las API keys no van al repositorio**, que es pÃºblico. Si se usa Google (mapa en build propio o Places), la key va en variables de EAS o `app.config.ts` leyendo el entorno, restringida a la app Android.
5. **El autocompletado no sustituye al GPS.** El punto de un lugar buscado es su centro (un campus mide cientos de metros) y con un radio de 100 m puede dejar "fuera" a quien estÃ¡ en otro edificio. Por eso se guarda su origen y se confirma con GPS en el sitio (secciÃ³n 5).

---

<a id="tarea-a"></a>

## 3. Tarea A Â· CÃ¡mara QR con fallback por cÃ³digo

**Pantallas:** 14, 14aâ€“14d, confirmaciÃ³n QR, 11 (Mostrar QR) y 21/21a (fotos, mismo permiso).

**Archivos:** `features/jornadas/hooks/usePermisoCamara.ts`, `features/jornadas/components/VisorCamara.tsx`, `features/jornadas/hooks/useEscanerQR.ts`, `features/jornadas/hooks/useEvidencias.ts`, `app/grupos/[grupoId]/jornadas/[jornadaId]/escanear-qr.tsx`, `mostrar-qr.tsx`, `app.json`, nuevo `lib/qrDemo.ts`.

**ImplementaciÃ³n**
- Instalar con `npx expo install expo-camera`. Agregar el plugin en `app.json` con `cameraPermission` en espaÃ±ol: *"La cÃ¡mara se usa para leer el cÃ³digo QR de la jornada y tomar fotos de evidencia."*
- `usePermisoCamara` usa `useCameraPermissions()` y **conserva su interfaz** (`estado`, `solicitar`, `denegar`, `abrirAjustes`). Mapear `granted â†’ concedido`, `denied â†’ denegado`, `undetermined â†’ sin_solicitar`. Si `canAskAgain` es `false`, "Volver a solicitar permiso" abre Ajustes.
- `VisorCamara` muestra `CameraView` con `barcodeScannerSettings={{ barcodeTypes: ['qr'] }}` y `onBarcodeScanned`. Ignora lecturas mientras se procesa una (sin registros duplicados, `HU08 CA04`). Si la cÃ¡mara falla al iniciar (`onMountError`), pasa al fallback.
- **Fallback por cÃ³digo** (cÃ¡mara negada, falla o no existe): `CampoTexto` "Escribe el cÃ³digo que muestra el responsable" + "Registrar". Usa la misma validaciÃ³n que el escaneo.
- **Demo:** `lib/qrDemo.ts` exporta `CODIGO_QR_DEMO = 'asistencia-demo'`. El texto leÃ­do o escrito se compara con `trim().toLowerCase()`. Si coincide â†’ `registrarAsistenciaQR(jornadaId, 'VALIDO', ubicacion)`; cualquier otro texto â†’ `'INVALIDO'` con el mensaje *"Este cÃ³digo no es de la jornada. Pide al responsable que lo muestre de nuevo."* Mostrar QR codifica `asistencia-demo` para que un telÃ©fono pueda escanear a otro.
- Quitar "Simular sin permiso" y demÃ¡s atajos de cÃ¡mara que ya no hagan falta. Los casos de GPS se quedan hasta la tarea B.

**Criterios de aceptaciÃ³n**
- `CA-A1`: Con permiso, al enfocar un QR `asistencia-demo` se registra la marca (entrada, salida o presencia) y se abre la confirmaciÃ³n; "atrÃ¡s" no reabre el escÃ¡ner.
- `CA-A2`: Un QR con otro texto no registra nada y muestra el error con "Volver a escanear".
- `CA-A3`: "No permitir" o negar el aviso del sistema lleva a "CÃ¡mara no disponible" sin registrar nada; el estado previo (por ejemplo, la entrada) se conserva.
- `CA-A4`: Con el permiso negado o la cÃ¡mara rota, escribir `asistencia-demo` registra la marca igual que el escaneo.
- `CA-A5`: Si el sistema ya no muestra el aviso, el botÃ³n abre los Ajustes del telÃ©fono.
- `CA-A6`: La toma de fotos de evidencia usa el mismo permiso y, si se niega, permite continuar sin foto.

**Fuera de alcance:** validaciÃ³n real del token en Supabase, linterna y zoom.

> **Al conectar Supabase (`[HU08a]`, `[HU08b]`, `ADR-007`):** se borra `lib/qrDemo.ts` y el log del cÃ³digo en consola; Mostrar QR codifica el `codigo_hash` real de `codigos_qr` y el escÃ¡ner (cÃ¡mara y cÃ³digo escrito) llama a `registrar_asistencia_qr`. `CA-A1` y `CA-A4` pasan a probarse con el cÃ³digo real.

---

<a id="tarea-b"></a>

## 4. Tarea B Â· UbicaciÃ³n GPS puntual

**Pantallas:** 07a (referencia del responsable) y 14 (comprobaciÃ³n al escanear, con `gps_habilitado`).

**Archivos:** `lib/ubicacionSimulada.ts` â†’ nuevo `lib/ubicacion.ts` (o un hook `useUbicacion`), `features/jornadas/hooks/useFormularioJornada.ts`, `features/jornadas/hooks/useEscanerQR.ts`, `features/jornadas/components/UbicacionJornada.tsx`, `app.json`.

**ImplementaciÃ³n**
- Instalar con `npx expo install expo-location`. Agregar el plugin con `locationWhenInUsePermission`: *"La ubicaciÃ³n se usa solo al fijar el lugar de una jornada o al registrar tu asistencia por QR."* Solo primer plano; nunca segundo plano.
- `obtenerUbicacionActual()` conserva su contrato (`LecturaUbicacion | 'sin_permiso'`): pide permiso, lee con `Accuracy.High` y devuelve `precision_metros = coords.accuracy`. Agregar `'sin_senal'` si se agota el tiempo (por ejemplo, 15 s).
- `distanciaMetros` se mantiene (Haversine) para la validaciÃ³n local de la demo.
- **Responsable (07a):** sin permiso â†’ mensaje + "Abrir ajustes" + "Reintentar". Si la precisiÃ³n es mayor a 50 m, avisar: *"La seÃ±al es dÃ©bil (precisiÃ³n de X m). AcÃ©rcate a un lugar abierto y vuelve a capturar."*
- **Participante (14):** sin permiso, poca precisiÃ³n o fuera de radio â†’ no se registra la marca; mensaje claro + "Reintentar" y *"Si no puedes, pide al responsable que registre tu asistencia."* **Sin bypass** (secciÃ³n 2.2).
- Los casos simulados se quedan solo bajo `__DEV__`.

**Criterios de aceptaciÃ³n**
- `CA-B1`: Con permiso, el responsable fija la referencia y ve la precisiÃ³n y la hora de captura.
- `CA-B2`: Con `gps_habilitado`, un participante a 100 m o menos y con precisiÃ³n â‰¤ 50 m registra su marca.
- `CA-B3`: Fuera de radio, sin permiso o con precisiÃ³n > 50 m, no se registra nada y se ofrece reintentar.
- `CA-B4`: No se pide la ubicaciÃ³n en otras pantallas ni en segundo plano.

---

<a id="tarea-c"></a>

## 5. Tarea C Â· BÃºsqueda del lugar sin mapa (responsable)

**Pantalla:** 07a (ubicaciÃ³n de jornada). Solo la ve el responsable; el participante no busca lugares.

**Prueba contra Photon (2026-11-28):**

| BÃºsqueda | Resultado limitado a El Salvador |
|---|---|
| `Fusalmo` | Centro Juvenil Salesiano FUSALMO, Ciudad Delgado (13.71775, -89.13947) |
| `universidad don bosco` | UDB Soyapango (13.71605, -89.15401) y UDB Antiguo CuscatlÃ¡n (13.67418, -89.23678) |
| `Metrocentro San Salvador` | Metrocentro, San Salvador (13.70607, -89.21162) |
| `UDB` | Solo "Hangar UDB": las siglas dependen de cÃ³mo estÃ© escrito el lugar en OpenStreetMap |

Sin limitar al paÃ­s, "UDB" y "UCA" devuelven lugares de Europa y de Nicaragua: **el lÃ­mite es obligatorio**.

**Cliente HTTP reutilizable (axios)**
- Instalar `axios` y crear `lib/httpCliente.ts`: una instancia `axios.create` con `timeout` de 8 s y `Accept: application/json`.
- Exporta `crearCliente(baseURL)` para cada servicio externo y `mensajeDeErrorHttp(error)`, que traduce sin red, tiempo agotado, respuestas 4xx/5xx y cancelaciÃ³n a mensajes claros (cancelar no muestra error).
- Las bÃºsquedas reciben un `AbortSignal` para cancelar la anterior.
- NingÃºn componente ni hook llama a `fetch` o `axios` directamente: usan `lib/lugares.ts` (y en el futuro, otros servicios sobre `httpCliente`). Supabase seguirÃ¡ con su propio cliente.

**ImplementaciÃ³n**
- `lib/lugares.ts` con la interfaz `ProveedorLugares` (`buscar(texto, signal) â†’ Sugerencia[]`, donde `Sugerencia = { nombre, detalle, latitud, longitud }`) y una implementaciÃ³n Photon sobre `httpCliente`: `GET https://photon.komoot.io/api/?q=<texto>&bbox=-90.13,13.15,-87.68,14.45&limit=5`. Se busca desde 3 caracteres, con una espera de 400 ms entre teclas, y se cancela la bÃºsqueda anterior.
- Cada sugerencia muestra nombre y ciudad (hay lugares repetidos, como los dos campus de la UDB). Agregar la atribuciÃ³n "Datos Â© OpenStreetMap".
- Al elegir una sugerencia se fija la referencia con `ref_origen = 'busqueda'` y `ref_direccion = "<nombre>, <ciudad>"`, y se muestra: *"UbicaciÃ³n aproximada. Cuando inicie la jornada, confÃ­rmala en el lugar."*
- En el detalle de la jornada (responsable), si `ref_origen = 'busqueda'` y la jornada estÃ¡ en curso, aparece "Confirmar ubicaciÃ³n con GPS"; usa la tarea B y cambia `ref_origen` a `'gps'`.
- "Usar mi ubicaciÃ³n actual" (tarea B) sigue como opciÃ³n directa en 07a.
- Errores: sin red o error del servicio â†’ *"No pudimos buscar lugares. Usa tu ubicaciÃ³n actual o intenta de nuevo."* Sin resultados â†’ *"No encontramos ese lugar. Prueba con el nombre completo, por ejemplo Universidad Don Bosco."*
- No usar el servidor pÃºblico de Nominatim. No usar Google ni subir API keys.

**Criterios de aceptaciÃ³n**
- `CA-C1`: Escribir "universidad don bosco" muestra los dos campus de El Salvador con su ciudad, y ningÃºn resultado de otro paÃ­s.
- `CA-C2`: Al elegir un lugar, la jornada guarda la referencia aproximada y el responsable ve el aviso para confirmarla.
- `CA-C3`: En una jornada en curso con referencia aproximada, el responsable la confirma con GPS y el aviso desaparece.
- `CA-C4`: Sin red, la bÃºsqueda muestra el error y "Usar mi ubicaciÃ³n actual" sigue funcionando.
- `CA-C5`: No se muestra ningÃºn mapa y el participante nunca ve la bÃºsqueda.
- `CA-C6`: Toda llamada HTTP pasa por `lib/httpCliente.ts`.

**Fuera de alcance:** mapa, mover el pin, Google Places y bÃºsquedas guardadas.

---

<a id="tarea-d"></a>

## 6. Tarea D Â· Fotos de evidencia con cÃ¡mara o galerÃ­a

**Pantallas:** 21 (galerÃ­a de evidencias), 21a (confirmar fotografÃ­a) y 21b (evidencia guardada), mÃ¡s la consulta y retiro en 08, 10 (`ajustar-horas`) y 17 (`mi-registro`).

**Archivos:** `features/jornadas/hooks/useEvidencias.ts`, `app/grupos/[grupoId]/jornadas/[jornadaId]/evidencias.tsx`, `lib/fotosStore.ts`, `features/jornadas/components/AvisoPermisoFoto.tsx`, `features/jornadas/components/VistaFoto.tsx`, `components/ui/GaleriaFotos.tsx`, `types/dominio.ts`, `data/fotosJornada.json`, `app.json`, `package.json`, `docs/database.md`, `docs/specs/04-funciones-media.md`.

**ImplementaciÃ³n**
- Instalar con `npx expo install expo-image-picker` (`~58.0.10`). Agregar el plugin en `app.json` con `cameraPermission` y `photosPermission` en espaÃ±ol, y `microphonePermission: false` (no se graba audio ni video).
- Compartir el permiso de cÃ¡mara con el escÃ¡ner QR mediante `usePermisoCamara()` (`CA-A6`). Si aÃºn no se solicitÃ³, mostrar `AvisoPermisoFoto` antes del aviso del sistema; si ya se concediÃ³ en el escÃ¡ner, abrir la cÃ¡mara directamente.
- Dos acciones cuando la jornada permite fotos (`modo_fotos !== 'no_permitidas'`, rol `'participante'`, jornada en curso, no finalizada y no cancelada):
  - **Tomar foto:** `ImagePicker.launchCameraAsync({ mediaTypes: ['images'], allowsEditing: false, quality: 0.7 })`.
  - **Elegir de galerÃ­a:** `ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: false, allowsMultipleSelection: false, quality: 0.7 })`. En Android usa el Photo Picker del sistema sin pedir permisos amplios de almacenamiento.
- Al montar en Android, revisar `ImagePicker.getPendingResultAsync()` por si el sistema cierra la actividad mientras la cÃ¡mara o la galerÃ­a estÃ¡n abiertas, recuperando la vista previa.
- Ambas vÃ­as llevan a la vista previa (`21a`) con `VistaFoto` soportando URIs locales reales (`file://`, `content://`, `data:`, etc.) ademÃ¡s de las imÃ¡genes de muestra. Cancelar la cÃ¡mara, la galerÃ­a o la vista previa no guarda nada ni cambia la asistencia.
- Al confirmar (`21b`), `lib/fotosStore.ts` guarda la URI local y su `origen` (`'camara'` o `'galeria'`). La subida a Supabase Storage queda fuera de esta tarea.
- Respuesta ante permiso denegado o error al abrir cÃ¡mara/galerÃ­a (`HU10 CA03`):
  - `modo_fotos = 'opcionales'`: deja continuar sin foto y no modifica la asistencia; ofrece **Reintentar** (y **Abrir ajustes** si fue por permiso).
  - `modo_fotos = 'obligatorias'`: muestra un mensaje claro con **Abrir ajustes** y **Reintentar**; el responsable conserva la facultad de registrar o corregir manualmente (`HU07 CA05`).
- `GaleriaFotos` mantiene autor y fecha visibles, muestra el origen (`Tomada con cÃ¡mara` o `Elegida de galerÃ­a`) al responsable en el detalle y permite mantener presionada una fotografÃ­a para activar la selecciÃ³n mÃºltiple y eliminar/retirar una o varias fotos con confirmaciÃ³n sin afectar asistencias (`HU10 CA02`, `CA04`).

**Criterios de aceptaciÃ³n**
- `CA-D1`: Con permiso de cÃ¡mara, **Tomar foto** captura una fotografÃ­a real y la muestra en la vista previa (`21a`) antes de guardar.
- `CA-D2`: **Elegir de galerÃ­a** abre el selector del sistema y lleva a la misma vista previa (`21a`); cancelar la cÃ¡mara o la galerÃ­a no cambia nada.
- `CA-D3`: Con `modo_fotos = 'opcionales'`, negar el permiso deja continuar sin foto y la asistencia no cambia (`HU10 CA03`).
- `CA-D4`: Con `modo_fotos = 'obligatorias'`, negar el permiso o fallar muestra un mensaje claro con **Abrir ajustes** y **Reintentar**.
- `CA-D5`: Con `modo_fotos = 'no_permitidas'`, jornada cancelada, programada o finalizada, no se muestran las acciones para agregar fotos y el guardado las rechaza.
- `CA-D6`: Autor y fecha siguen visibles en la galerÃ­a y el detalle; el responsable ve el origen (`camara` o `galeria`) y tanto el responsable como el participante (sobre sus propias fotos en jornadas no canceladas) pueden mantener presionado para seleccionar y eliminar/retirar una o varias fotos sin tocar asistencias (`HU10 CA02`, `CA04`).
- `CA-D7`: Funciona en Expo Go en Android sin build nativo adicional.

**DecisiÃ³n pendiente para una persona:** una foto elegida de la galerÃ­a puede haber sido tomada en otro momento o lugar. Esta implementaciÃ³n guarda `origen` (`'camara' | 'galeria'`) en `fotos_jornada` y lo muestra al responsable en el detalle de la foto. Por confirmar con el equipo si se mantiene la galerÃ­a habilitada para todas las jornadas con fotos o si mÃ¡s adelante se agrega una opciÃ³n por grupo para exigir solo cÃ¡mara.

**Fuera de alcance:** ediciÃ³n o recorte de la foto y selecciÃ³n mÃºltiple al elegir de la galerÃ­a. La subida a Supabase Storage va en `[HU10-DB]` (`docs/database.md#storage`).

---

## 7. Cambios en la base (`docs/database.md`)

| Tabla | Columna | Tarea | Estado |
|---|---|---|---|
| `jornadas` | `ref_precision_metros integer NULL CHECK (ref_precision_metros >= 0)` | B | PrecisiÃ³n de la captura GPS; `NULL` si saliÃ³ de la bÃºsqueda. |
| `jornadas` | `ref_origen text NULL CHECK (ref_origen IN ('gps','busqueda'))` | B y C | `'gps'` si se capturÃ³ en el sitio; `'busqueda'` si saliÃ³ del autocompletado y falta confirmarla. |
| `jornadas` | `ref_direccion text NULL` | C | Nombre y ciudad del lugar elegido; solo para mostrar, no se valida. |
| `fotos_jornada` | `origen text NOT NULL DEFAULT 'camara' CHECK (origen IN ('camara','galeria'))` | D | Indica si la fotografÃ­a se tomÃ³ con la cÃ¡mara o se eligiÃ³ de la galerÃ­a. |

- El RPC `registrar_asistencia_qr` **no cambia**: compara siempre contra `(ref_latitud, ref_longitud)` con radio de 100 m y precisiÃ³n â‰¤ 50 m, sin importar `ref_origen`.
- **No se agregan** columnas ni tablas de excepciÃ³n para el participante (secciÃ³n 2.2).
- `codigos_qr` no cambia: `asistencia-demo` nunca se guarda ni se acepta en el servidor.

