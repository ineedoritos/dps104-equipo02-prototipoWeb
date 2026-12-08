# Contrato de base de datos Â· Supabase (PostgreSQL en espaÃ±ol)

Diagrama visual interactivo aprobado: `docs/artifacts/ER de Registro de actividades.html`.
Las migraciones SQL viven en `supabase/migrations/` en la **raÃ­z del repositorio** (compartidas con `app-web/`). CÃ³mo se pasa del mock a estas tablas: `docs/adrs/ADR-007-migracion-mock-a-supabase.md`.
Zona horaria de referencia para jornadas de un solo dÃ­a: **`America/El_Salvador`** (UTC-6). Ver `docs/adrs/ADR-006-zona-horaria.md`.

---

<a id="tablas-alta"></a>

## 1. Tablas de prioridad Alta (6 tablas Â· `MVP Â· Alta`)

### 1.1 `public.usuarios` (`RF01` / `HU01`)
| Columna | Tipo | RestricciÃ³n | Notas |
|---|---|---|---|
| `id` | `uuid` | `PK`, `REFERENCES auth.users(id) ON DELETE CASCADE` | Se crea por trigger al registrarse en Supabase Auth. |
| `nombre` | `text` | `NOT NULL CHECK (length(trim(nombre)) > 0)` | Nombre visible del usuario. |
| `correo` | `text` | `NOT NULL UNIQUE` | En minÃºsculas (`lower(trim(correo))`); usado para agregar integrantes (`HU03`). |
| `creado_en` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 1.2 `public.grupos` (`RF02`, `RF04` / `HU02`, `HU04`)
| Columna | Tipo | RestricciÃ³n | Notas |
|---|---|---|---|
| `id` | `uuid` | `PK DEFAULT gen_random_uuid()` | |
| `nombre` | `text` | `NOT NULL CHECK (length(trim(nombre)) > 0)` | |
| `descripcion` | `text` | `NULL` | Opcional. |
| `modalidad_asistencia` | `text` | `NOT NULL DEFAULT 'manual' CHECK (modalidad_asistencia IN ('manual','qr'))` | |
| `control_horas` | `boolean` | `NOT NULL DEFAULT false` | Independiente de `modalidad_asistencia`. |
| `gps_habilitado` | `boolean` | `NOT NULL DEFAULT false` | **Media.** `CHECK (NOT gps_habilitado OR modalidad_asistencia = 'qr')`. |
| `modo_fotos` | `text` | `NOT NULL DEFAULT 'no_permitidas' CHECK (modo_fotos IN ('no_permitidas','opcionales','obligatorias'))` | **Media.** |
| `requiere_validacion` | `boolean` | `NOT NULL DEFAULT false` | **Media.** |
| `notificaciones_habilitadas` | `boolean` | `NOT NULL DEFAULT false` | **Media.** |
| `creado_por` | `uuid` | `NOT NULL REFERENCES public.usuarios(id)` | Trigger inserta automÃ¡ticamente al creador en `integrantes_grupo` como `'responsable'`. |
| `creado_en` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 1.3 `public.integrantes_grupo` (`RF03` / `HU03`)
| Columna | Tipo | RestricciÃ³n | Notas |
|---|---|---|---|
| `id` | `uuid` | `PK DEFAULT gen_random_uuid()` | |
| `grupo_id` | `uuid` | `NOT NULL REFERENCES public.grupos(id) ON DELETE CASCADE` | |
| `usuario_id` | `uuid` | `NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE` | |
| `rol` | `text` | `NOT NULL CHECK (rol IN ('responsable','participante'))` | Un Ãºnico rol por grupo. `cambiar_rol` actualiza esta misma fila (sin historial de roles). |
| `unido_en` | `timestamptz` | `NOT NULL DEFAULT now()` | Informativo (fecha de incorporaciÃ³n). |
| `retirado_en` | `timestamptz` | `NULL` | `NULL` = activo. Al retirar/salir se llena la fecha conservando historial. |

- **Ãndice Ãºnico parcial:** `UNIQUE (grupo_id, usuario_id) WHERE retirado_en IS NULL` (sin membresÃ­as activas duplicadas).
- **Invariante de servidor:** nunca permitir dejar un grupo con `0` responsables activos (`retirado_en IS NULL AND rol = 'responsable'`).

### 1.4 `public.jornadas` (`RF05`, `RF06`, `RF11` / `HU05`, `HU06`, `HU11`)
| Columna | Tipo | RestricciÃ³n | Notas |
|---|---|---|---|
| `id` | `uuid` | `PK DEFAULT gen_random_uuid()` | Equivalente a *"actividad"* en T1. |
| `grupo_id` | `uuid` | `NOT NULL REFERENCES public.grupos(id) ON DELETE CASCADE` | |
| `titulo` | `text` | `NOT NULL CHECK (length(trim(titulo)) > 0)` | |
| `descripcion` | `text` | `NOT NULL CHECK (length(trim(descripcion)) > 0)` | |
| `inicio_en` | `timestamptz` | `NOT NULL` | |
| `fin_en` | `timestamptz` | `NOT NULL CHECK (fin_en > inicio_en)` | TambiÃ©n validar mismo dÃ­a calendario en `America/El_Salvador` (`(inicio_en AT TIME ZONE 'America/El_Salvador')::date = (fin_en AT TIME ZONE 'America/El_Salvador')::date`). |
| `cancelada` | `boolean` | `NOT NULL DEFAULT false` | Si `true`, excluye de totales y bloquea nuevos registros. |
| `modalidad_asistencia` | `text` | `NOT NULL CHECK (modalidad_asistencia IN ('manual','qr'))` | Copia (snapshot) al crear: la app envÃ­a los valores leÃ­dos de `grupos` en el `INSERT` (sin trigger). |
| `control_horas` | `boolean` | `NOT NULL` | Copia al crear. |
| `gps_habilitado` | `boolean` | `NOT NULL DEFAULT false` | Copia al crear. |
| `modo_fotos` | `text` | `NOT NULL DEFAULT 'no_permitidas' CHECK (modo_fotos IN ('no_permitidas','opcionales','obligatorias'))` | Copia al crear. |
| `requiere_validacion` | `boolean` | `NOT NULL DEFAULT false` | Copia al crear. |
| `notificaciones_habilitadas` | `boolean` | `NOT NULL DEFAULT false` | Copia al crear. |
| `ref_latitud` | `double precision` | `NULL` | **Media (`HU11`).** Latitud puntual de referencia. |
| `ref_longitud` | `double precision` | `NULL` | **Media (`HU11`).** Longitud puntual de referencia. |
| `ref_ubicacion_en` | `timestamptz` | `NULL` | **Media (`HU11`).** |
| `ref_precision_metros` | `integer` | `NULL CHECK (ref_precision_metros >= 0)` | **Media (`HU11`, spec 06).** PrecisiÃ³n en metros de la captura GPS; `NULL` si saliÃ³ de la bÃºsqueda. |
| `ref_origen` | `text` | `NULL CHECK (ref_origen IN ('gps','busqueda'))` | **Media (`HU11`, spec 06).** `'busqueda'` = punto aproximado del autocompletado, pendiente de confirmar con GPS. |
| `ref_direccion` | `text` | `NULL` | **Media (`HU11`, spec 06).** Nombre y ciudad del lugar elegido; no se valida. |
| `creado_por` | `uuid` | `NOT NULL REFERENCES public.usuarios(id)` | |
| `creado_en` | `timestamptz` | `NOT NULL DEFAULT now()` | |

- **Trigger de ediciÃ³n (`HU05 CA03`):** si ya existe al menos una fila en `asistencias` o `fotos_jornada` para esa `jornada_id`, rechazar cambios a `inicio_en` o `fin_en`.

### 1.5 `public.codigos_qr` (`RF08` / `HU08`)
| Columna | Tipo | RestricciÃ³n | Notas |
|---|---|---|---|
| `id` | `uuid` | `PK DEFAULT gen_random_uuid()` | |
| `jornada_id` | `uuid` | `NOT NULL REFERENCES public.jornadas(id) ON DELETE CASCADE` | RelaciÃ³n `N:1` (permite regenerar QRs). |
| `codigo_hash` | `text` | `NOT NULL UNIQUE` | Token aleatorio opaco (o hash SHA-256). |
| `expira_en` | `timestamptz` | `NOT NULL` | Lo calcula la app: `min(ahora + caducidad elegida, jornada.fin_en)` (5/10/15/30 min, 15 por defecto). El RPC QR lo valida. |
| `revocado_en` | `timestamptz` | `NULL` | La app lo llena al regenerar. Al cancelar no hace falta: el RPC rechaza jornadas canceladas. |
| `generado_por` | `uuid` | `NOT NULL REFERENCES public.usuarios(id)` | |
| `creado_en` | `timestamptz` | `NOT NULL DEFAULT now()` | |

### 1.6 `public.asistencias` (`RF07`â€“`RF09`, `RF12`, `RF14`, `RF15`)
| Columna | Tipo | RestricciÃ³n | Notas |
|---|---|---|---|
| `id` | `uuid` | `PK DEFAULT gen_random_uuid()` | |
| `jornada_id` | `uuid` | `NOT NULL REFERENCES public.jornadas(id) ON DELETE CASCADE` | |
| `participante_id` | `uuid` | `NOT NULL REFERENCES public.usuarios(id) ON DELETE CASCADE` | |
| `estado` | `text` | `NOT NULL CHECK (estado IN ('presente','ausente','justificada'))` | Sin fila â‰  ausente. |
| `motivo_ausencia` | `text` | `NULL` | `CHECK (estado <> 'justificada' OR length(trim(coalesce(motivo_ausencia,''))) > 0)`. |
| `origen` | `text` | `NOT NULL CHECK (origen IN ('manual','qr'))` | |
| `hora_entrada` | `timestamptz` | `NULL` | Solo si `jornada.control_horas = true` y `estado = 'presente'`. |
| `hora_salida` | `timestamptz` | `NULL CHECK (hora_salida IS NULL OR hora_salida > hora_entrada)` | |
| `duracion_minutos` | `integer` | `NULL CHECK (duracion_minutos IS NULL OR duracion_minutos >= 0)` | `floor(extract(epoch from (hora_salida - hora_entrada)) / 60)`. |
| `minutos_reconocidos` | `integer` | `NULL CHECK (minutos_reconocidos IS NULL OR (minutos_reconocidos >= 0 AND minutos_reconocidos <= duracion_minutos))` | |
| `motivo_ajuste` | `text` | `NULL` | Obligatorio si `minutos_reconocidos < duracion_minutos`. |
| `estado_validacion` | `text` | `NOT NULL DEFAULT 'aprobado' CHECK (estado_validacion IN ('aprobado','pendiente'))` | En `MVP Â· Alta`, `'aprobado'` cuando `requiere_validacion = false`. |
| `validado_por` | `uuid` | `NULL REFERENCES public.usuarios(id)` | `CHECK (validado_por IS NULL OR validado_por <> participante_id)`. |
| `actualizado_por` | `uuid` | `NOT NULL REFERENCES public.usuarios(id)` | |
| `actualizado_en` | `timestamptz` | `NOT NULL DEFAULT now()` | |

- **RestricciÃ³n de unicidad:** `UNIQUE (jornada_id, participante_id)`.
- **Regla ausencias sin horas:** si `estado IN ('ausente','justificada')`, `hora_entrada`, `hora_salida`, `duracion_minutos`, `minutos_reconocidos` y `motivo_ajuste` deben quedar `NULL`.

---

<a id="tablas-media"></a>

## 2. Tablas de prioridad Media (4 tablas Â· `MVP Â· Media`)

### 2.1 `public.fotos_jornada` (`RF10` / `HU10`)
- `id (uuid PK)`, `jornada_id (uuid FK)`, `autor_id (uuid FK)`, `ruta_storage (text NOT NULL)`, `origen (text NOT NULL DEFAULT 'camara' CHECK (origen IN ('camara','galeria')))`, `retirada_en (timestamptz NULL)`, `retirada_por (uuid NULL FK)`, `creado_en (timestamptz DEFAULT now())`.

### 2.2 `public.solicitudes_revision` (`RF13` / `HU13`)
- `id (uuid PK)`, `jornada_id (uuid FK)`, `participante_id (uuid FK)`, `motivo_solicitud (text NOT NULL)`, `estado (text CHECK IN ('pendiente','resuelta','rechazada') DEFAULT 'pendiente')`, `motivo_resolucion (text NULL)`, `resuelta_por (uuid NULL FK)`, `creado_en (timestamptz DEFAULT now())`, `resuelta_en (timestamptz NULL)`.
- **Ãndice Ãºnico parcial:** `UNIQUE (jornada_id, participante_id) WHERE estado = 'pendiente'`.
- `CHECK (estado = 'pendiente' OR length(trim(coalesce(motivo_resolucion,''))) > 0)`: resolver o rechazar exige motivo (`HU13 CA03`).

### 2.3 `public.notificaciones` (`RF16` / `HU16`)
- `id (uuid PK)`, `usuario_id (uuid FK)`, `jornada_id (uuid NULL FK)`, `tipo_evento (text CHECK IN ('asistencia_modificada','horas_actualizadas','solicitud_revision'))`, `clave_unica (text NOT NULL UNIQUE)`, `titulo (text NOT NULL)`, `mensaje (text NOT NULL)`, `leida (boolean NOT NULL DEFAULT false)`, `creado_en (timestamptz DEFAULT now())`.

### 2.4 `public.tokens_push` (`RF16` / `HU16`)
- `id (uuid PK)`, `usuario_id (uuid FK)`, `expo_push_token (text NOT NULL UNIQUE)`, `plataforma (text NOT NULL CHECK (plataforma IN ('android','ios')))`, `activo (boolean NOT NULL DEFAULT true)`, `actualizado_en (timestamptz DEFAULT now())`.

---

<a id="rls"></a>

## 3. PolÃ­ticas RLS (versiÃ³n simplificada para el MVP)
La app usa la `anon key` (pÃºblica dentro del APK), asÃ­ que RLS es lo que impide leer o modificar datos ajenos (`RNF03`). Se mantiene **mÃ­nima**: 2 funciones de ayuda y la misma idea en todas las tablas.

Funciones auxiliares SQL `STABLE SECURITY DEFINER` (evitan recursiÃ³n de polÃ­ticas sobre `integrantes_grupo`). Viven en el esquema **`private`**, que la API de datos no expone: nadie las llama por RPC, solo las usan las polÃ­ticas y los RPCs. Todas comparan contra `auth.uid()`.
- `private.es_integrante(p_grupo_id uuid)`: `auth.uid()` tiene membresÃ­a activa (`retirado_en IS NULL`) en el grupo.
- `private.es_responsable(p_grupo_id uuid)`: igual, y ademÃ¡s `rol = 'responsable'`.
- `private.es_participante(p_grupo_id uuid)`: igual, con `rol = 'participante'`.
- `private.grupo_de_jornada(p_jornada_id uuid)`: grupo de una jornada (polÃ­ticas de tablas hijas).
- `private.comparte_grupo(p_usuario_id uuid)`, `private.tiene_asistencia_en_grupo(...)`, `private.tiene_asistencia_en_jornada(...)`, `private.jornada_admite_fotos(...)`, `private.jornada_cancelada(...)`.

**Permisos de tabla:** ademÃ¡s de RLS, `anon` no tiene acceso a ninguna tabla de `public` y `authenticated` solo tiene los `GRANT` que usa la app (por ejemplo, `UPDATE` solo de `usuarios.nombre`). Cada migraciÃ³n nueva declara sus propios `GRANT`. Esquema aplicado en `supabase/migrations/20261203032833_esquema_inicial.sql`.

| Tabla | Leer (SELECT) | Escribir (INSERT / UPDATE) |
|---|---|---|
| `usuarios` | Fila propia **o** usuarios que comparten un grupo activo contigo (para ver nombres en integrantes, lista y reportes). | `UPDATE` solo del propio `nombre`. La fila se crea por trigger de Auth. |
| `grupos` | `es_integrante(id)` **o** tienes asistencias en ese grupo (historial `HU14`). | `INSERT` cualquier autenticado (`creado_por = auth.uid()`); `UPDATE` solo `es_responsable(id)`. `DELETE` suspendido temporalmente para `authenticated`; ver [mitigaciÃ³n](mitigacion-eliminacion-grupos.md). |
| `integrantes_grupo` | `es_integrante(grupo_id)` **o** `usuario_id = auth.uid()`. | Solo vÃ­a RPC `gestionar_integrante` (y trigger al crear grupo). |
| `jornadas` | `es_integrante(grupo_id)` **o** tienes asistencia en esa jornada. | `INSERT` / `UPDATE` solo `es_responsable(grupo_id)`. |
| `codigos_qr` | Solo `es_responsable` del grupo de la jornada. | Solo `es_responsable` del grupo de la jornada. |
| `asistencias` | `participante_id = auth.uid()` **o** `es_responsable` del grupo. | Sin escritura directa: solo los RPCs `registrar_asistencia_manual` / `registrar_asistencia_qr`. |
| `fotos_jornada` *(Media)* | Integrante activo: fotos no retiradas; el autor activo y el responsable tambiÃ©n pueden leer filas retiradas. La galerÃ­a filtra las retiradas. | `INSERT` integrante activo con `autor_id = auth.uid()`, jornada en curso, no cancelada y `modo_fotos <> 'no_permitidas'`. `UPDATE` (solo `retirada_en` / `retirada_por`): `es_responsable` del grupo **o** el propio autor, en jornadas no canceladas. Sin `DELETE`. |
| `solicitudes_revision` *(Media)* | `participante_id = auth.uid()` **o** `es_responsable(jornada.grupo_id)`. | `INSERT` participante activo (`participante_id = auth.uid()`) en jornada no cancelada. `UPDATE` (resoluciÃ³n) solo `es_responsable`. |
| `notificaciones` *(Media)* | Solo `usuario_id = auth.uid()`. | `UPDATE` solo de `leida` por su dueÃ±o. **Sin `INSERT` desde la app**: las crean los triggers de la secciÃ³n 6. |
| `tokens_push` *(Media)* | Solo `usuario_id = auth.uid()`. | `INSERT` / `UPDATE` / `DELETE` por su dueÃ±o. |

- Las tablas Media se crean en `[SETUP-02]` junto con las de Alta (con RLS habilitado), aunque su lÃ³gica llegue despuÃ©s.
- Buscar a una persona por correo para agregarla (`HU03`) no abre `usuarios` a todos: lo resuelve `gestionar_integrante` dentro del servidor.

<a id="storage"></a>

### 3.1 Storage (`HU10`)
- Bucket **privado** `evidencias`. Ruta de cada archivo: `<grupo_id>/<jornada_id>/<uuid>.jpg` (se guarda en `fotos_jornada.ruta_storage`).
- PolÃ­ticas sobre `storage.objects` (bucket `evidencias`): **leer** si la fila de `fotos_jornada` con esa ruta es visible, o si soy responsable del grupo; **subir** si soy integrante, la ruta corresponde a la jornada y esta admite fotos. El borrado por `authenticated` estÃ¡ suspendido temporalmente. Retirar una foto **no borra** el archivo: solo llena `retirada_en`.
- El autor sigue viendo sus filas retiradas (Postgres lo exige para poder actualizarlas) y `ruta_storage` debe empezar por `<grupo_id>/<jornada_id>/`.
- La app muestra las fotos con URL firmadas de una hora, nunca con URL pÃºblica. Una URL emitida antes de perder la membresÃ­a sigue funcionando hasta su vencimiento; no se revoca individualmente al cambiar RLS.

---

<a id="rpc"></a>

## 4. Contrato de los RPCs del servidor
Los 4 RPCs de Alta (`4.1` a `4.4`) mÃ¡s 1 de Media (`4.5`). Todo lo demÃ¡s se resuelve con RLS, `CHECK` y triggers.

<a id="rpc-gestionar-integrante"></a>

### 4.1 `gestionar_integrante(p_grupo_id, p_accion, p_correo, p_usuario_id, p_rol, p_sucesor_id)`
- `p_accion`: `'agregar' | 'cambiar_rol' | 'retirar' | 'salir'`.
- Valida `es_responsable(p_grupo_id)` (salvo `'salir'`, que valida que `auth.uid()` es integrante activo).
- Bloquea dejar el grupo sin responsables activos (`ERR_ULTIMO_RESPONSABLE`).
- **Salir con sucesor** (decisiÃ³n de la interfaz, `SCREEN-06`): si quien sale es el Ãºltimo responsable, debe enviar `p_sucesor_id` (`usuario_id` de un integrante activo). En la misma transacciÃ³n el sucesor pasa a `'responsable'` y quien sale queda con `retirado_en`. Sin sucesor vÃ¡lido â†’ `ERR_ULTIMO_RESPONSABLE`.
- Al agregar por correo, busca en `usuarios` sin filtrar si no existe (devuelve `ERR_USUARIO_NO_ENCONTRADO` o `ERR_YA_ES_INTEGRANTE`).

<a id="rpc-registrar-asistencia-manual"></a>

### 4.2 `registrar_asistencia_manual(p_jornada_id, p_participante_id, p_estado, p_motivo_ausencia, p_hora_entrada, p_hora_salida, p_minutos_reconocidos, p_motivo_ajuste)`
- Valida que `auth.uid()` sea `responsable` activo del grupo.
- Valida jornada iniciada (`now() >= inicio_en`) y `cancelada = false`.
- Valida que `p_participante_id` sea integrante activo (`retirado_en IS NULL`) con rol actual `'participante'`.
- Si `p_estado IN ('ausente','justificada')`, limpia horas y exige `p_motivo_ausencia` si es `'justificada'`.
- Si `p_estado = 'presente'` y `jornada.control_horas = true`: valida no futuras, dentro de `[inicio_en, fin_en]`, `hora_salida > hora_entrada`, sin solapamiento con otra jornada del mismo participante, calcula `duracion_minutos` y exige `p_motivo_ajuste` si `p_minutos_reconocidos < duracion_minutos`.
- Hace `UPSERT` sobre `(jornada_id, participante_id)` con `origen = 'manual'`. Si `requiere_validacion = true`, deja `estado_validacion = 'pendiente'` (tambiÃ©n cuando el registro ya estaba aprobado y cambia: `HU12 CA03`).
- Es el mismo RPC para **pasar lista** (`SCREEN-09`, una llamada por participante que cambiÃ³) y para **ajustar horas** (`SCREEN-10`). Si una correcciÃ³n cambia un registro creado por QR, conserva `origen = 'qr'`.

<a id="rpc-registrar-asistencia-qr"></a>

### 4.3 `registrar_asistencia_qr(p_codigo, p_latitud, p_longitud, p_precision_metros)`
- Busca token en `codigos_qr` vigente (`revocado_en IS NULL AND expira_en >= now()`).
- Verifica que la jornada estÃ© `en_curso`, `cancelada = false` y `modalidad_asistencia = 'qr'`.
- Verifica que `auth.uid()` sea integrante activo con rol actual `'participante'`.
- Si `jornada.gps_habilitado = true` *(Media)*: exige `p_latitud`, `p_longitud`, `p_precision_metros <= 50` y distancia Haversine `<= 100` m contra `(ref_latitud, ref_longitud)`.
- **Sin `control_horas`:** si ya existe registro `'presente'`, devuelve `{ tipo_marca: 'ya_registrada', duplicado: true }` sin duplicar; si no, inserta `'presente'`.
- **Con `control_horas`:** si no tiene `hora_entrada`, registra `entrada = now()`; si ya tiene `hora_entrada` y no `hora_salida` (y `now() > hora_entrada`), registra `salida = now()`, calcula `duracion_minutos` y asigna `minutos_reconocidos = duracion_minutos`; si ya tiene ambas, devuelve `{ tipo_marca: 'completa', duplicado: true }`.
- Valida que no haya solapamiento de horas con otra jornada del participante.
- Compara siempre contra `(ref_latitud, ref_longitud)`, sin importar `ref_origen`. No hay excepciones por participante: el fallback es el registro manual del responsable (`HU07 CA05`). El cÃ³digo de demo `asistencia-demo` nunca se acepta aquÃ­ (spec 06).

- El `codigo_hash` lo genera la base: 16 caracteres hexadecimales aleatorios, para poder escribirlo a mano.

`eliminar_registro_asistencia(p_jornada_id, p_participante_id)`: solo responsables y jornadas no canceladas. Deja a la persona sin registro y le avisa; repetirlo no falla.

Con `modo_fotos = 'obligatorias'`: `registrar_asistencia_qr` rechaza la presencia o la salida sin foto vigente (`ERR_FOTO_OBLIGATORIA`) y `aprobar_asistencias` sin lista omite a quien no la tiene; aprobar un registro concreto es la excepcion del responsable.

<a id="rpc-obtener-reporte-grupo"></a>

`registrar_token_push(p_token, p_plataforma)` *(Media Â· `HU16`)*: guarda el telefono para la persona con sesion. Si el token era de otra cuenta, pasa a la actual.

### 4.4 `obtener_reporte_grupo(p_grupo_id, p_desde, p_hasta)`
- Verifica `es_responsable(p_grupo_id)`.
- Considera solo jornadas del grupo con `cancelada = false` dentro del rango `[p_desde, p_hasta]` (o todas si son `NULL`).
- Devuelve por integrante (incluyendo histÃ³ricos con registros en el perÃ­odo):
  `usuario_id`, `nombre`, `presentes`, `ausentes_sin_motivo`, `justificadas`, `ausencias_total`, `tasa_asistencia` (`NULL` si `presentes + ausencias_total = 0`), `minutos_registrados`, `minutos_reconocidos`, `minutos_pendientes` (reconocidos aÃºn sin aprobar cuando la jornada exige validaciÃ³n; `0` si no), `motivos_justificadas` (arreglo/JSON con fecha y motivo).

<a id="rpc-aprobar-asistencias"></a>

### 4.5 `aprobar_asistencias(p_jornada_id, p_asistencia_ids)` *(Media Â· `HU12`)*
- Valida que `auth.uid()` sea responsable activo del grupo y que la jornada no estÃ© cancelada.
- `p_asistencia_ids` es opcional: si es `NULL`, intenta aprobar todos los registros `pendiente` de la jornada (*"Aprobar completos"* de la interfaz).
- **Omite** (sin error) los registros del propio responsable y los que tienen horas incompletas (entrada sin salida con `control_horas = true`).
- Llena `estado_validacion = 'aprobado'`, `validado_por = auth.uid()`, `actualizado_por` y `actualizado_en`.
- Devuelve `{ aprobados, omitidos }`.

<a id="errores"></a>

## 5. CÃ³digos de error estÃ¡ndar (para UI clara Â· RNF04)
Todos los RPCs lanzan errores con cÃ³digo legible en el mensaje para que la app muestre textos claros en espaÃ±ol:
`ERR_NO_AUTORIZADO`, `ERR_ULTIMO_RESPONSABLE`, `ERR_USUARIO_NO_ENCONTRADO`, `ERR_YA_ES_INTEGRANTE`, `ERR_JORNADA_CANCELADA`, `ERR_JORNADA_NO_INICIADA`, `ERR_HORARIO_BLOQUEADO`, `ERR_NO_ELEGIBLE`, `ERR_QR_INVALIDO_O_VENCIDO`, `ERR_GPS_SIN_PRECISION`, `ERR_GPS_FUERA_DE_RADIO`, `ERR_HORA_INVALIDA`, `ERR_SOLAPAMIENTO_HORAS`, `ERR_MOTIVO_OBLIGATORIO`, `ERR_SOLICITUD_PENDIENTE`.

- Los errores de Supabase Auth no tienen cÃ³digo `ERR_*`: `lib/errores.ts` los traduce a `ERR_CREDENCIALES` (correo o contraseÃ±a incorrectos) y `ERR_CORREO_DUPLICADO` (correo ya registrado), que ya usa la interfaz.
- La interfaz usa `ERR_QR_INVALIDO` para `ERR_QR_INVALIDO_O_VENCIDO` y `ERR_VALIDACION` para validaciones locales de formulario.

---

<a id="triggers"></a>

## 6. Triggers del servidor
| Trigger | Tabla | QuÃ© hace | Issue |
|---|---|---|---|
| `crear_usuario_desde_auth` | `auth.users` (`AFTER INSERT`) | Crea la fila de `public.usuarios` con `nombre` (de `raw_user_meta_data`) y `correo` en minÃºsculas. | `SETUP-02` |
| `agregar_creador_como_responsable` | `grupos` (`AFTER INSERT`) | Inserta al creador en `integrantes_grupo` con rol `responsable`. | `SETUP-02` |
| `bloquear_horario_con_registros` | `jornadas` (`BEFORE UPDATE`) | Rechaza cambios de `inicio_en` / `fin_en` si hay filas en `asistencias` o `fotos_jornada` (`ERR_HORARIO_BLOQUEADO`). | `SETUP-02` |
| `notificar_cambio_asistencia` | `asistencias` (`AFTER INSERT OR UPDATE`) | Si `jornadas.notificaciones_habilitadas = true` y el cambio lo hizo otra persona (`actualizado_por <> participante_id`): `asistencia_modificada` cuando cambia `estado`, `horas_actualizadas` cuando cambian horas o `minutos_reconocidos`, o al aprobar. Nunca por una marca QR del propio participante. | `HU16-DB` |
| `notificar_solicitud_revision` | `solicitudes_revision` (`AFTER INSERT`) | Una notificaciÃ³n `solicitud_revision` para cada responsable activo del grupo. | `HU16-DB` |

- Las notificaciones usan `clave_unica` (por ejemplo `asistencia_modificada:<asistencia_id>:<actualizado_en>`) con `ON CONFLICT DO NOTHING`, para que un reintento no duplique avisos (`HU16 CA04`).
- Push (`SETUP-03`): el trigger `enviar_push` (`AFTER INSERT` en `notificaciones`) llama con `pg_net` a la Edge Function `enviar-push`, con el secreto `push_secreto` de Vault. La funcion marca `push_enviado_en` antes de enviar, asi un aviso se envia una sola vez, y desactiva los tokens que Expo reporta como no registrados. Si el envio falla, el aviso se guarda igual.
- Los triggers de notificaciÃ³n son `SECURITY DEFINER`: la app nunca inserta en `notificaciones` (`ADR-007`).


