# ADR-007 · Migración del mock a Supabase (fullstack)

- **Estado:** Propuesto (lo aprueba una persona al integrar el PR)
- **Fecha:** 2026-12-02

## Contexto
La app móvil ya tiene **toda la interfaz** (Alta y Media) funcionando con datos de prueba: `data/*.json`, un store de Redux (`lib/store.ts`) y funciones síncronas en `lib/gruposStore.ts`, `lib/fotosStore.ts`, `lib/revisionesStore.ts` y `lib/notificacionesStore.ts`. Mientras se construía, la interfaz tomó decisiones que no estaban en `docs/database.md` (sucesor al salir, aprobación en bloque, retiro de fotos por su autor, origen de la foto, búsqueda de lugar, etc.).

El proyecto de Supabase ya existe y está **vacío** (sin tablas ni migraciones). Ahora hay que pasar a datos reales sin rehacer pantallas, y el portal web (`app-web/`) leerá la misma base.

## Decisión
1. **Una sola carpeta `supabase/` en la raíz del repositorio**, compartida por `app-movil/` y `app-web/`. Ahí van `migrations/`, `seed.sql` y (más adelante) `functions/`. Cada cambio de esquema es una **migración nueva**; nunca se edita una migración ya aplicada.
2. **Capa de servicios en la app móvil:**
   - `lib/supabase.ts`: cliente único (`EXPO_PUBLIC_SUPABASE_URL` + `EXPO_PUBLIC_SUPABASE_ANON_KEY`, que admite la llave *publishable*).
   - `lib/servicios/<area>.ts` (`cuenta`, `grupos`, `jornadas`, `asistencias`, `qr`, `reportes`, `historial`, `fotos`, `revisiones`, `notificaciones`): funciones **async** que devuelven los tipos de `types/dominio.ts` y lanzan `ErrorDominio`.
   - `lib/errores.ts` traduce los códigos `ERR_*` del servidor (`docs/database.md#errores`) y los errores de Supabase Auth a mensajes en español.
   - `types/supabase.ts` se genera con `supabase gen types typescript` y solo se usa dentro de `lib/servicios/`. `types/dominio.ts` sigue siendo el contrato de la interfaz.
3. **Las pantallas no cambian.** `app/**` y `features/*/components/` se quedan igual. Solo cambian los hooks de `features/*/hooks/`, que pasan de leer el store a llamar servicios.
4. **Estado de datos remotos:** un hook compartido `hooks/useConsulta.ts` da `cargando`, `vacío`, `error` y `reintentar` (`RNF04`) y vuelve a consultar al enfocar la pantalla y después de cada acción. Redux queda solo para la **sesión**. No hay caché offline (`00-general.md`, *No-Goals*).
5. **Migración por rebanadas verticales.** Cada issue `HUxx` reemplaza las funciones del mock de su área por servicios reales (tabla de equivalencias en `docs/issues-backlog.md#migracion`). Cuando ya nada usa una función del mock, la issue que la dejó sin uso la borra. La última issue de cada área borra su `data/*.json`.
6. **La lógica sensible vive en el servidor.** Las reglas que el mock valida en el cliente (último responsable, horas, QR, GPS, aprobación) se validan en RLS, `CHECK`, triggers o RPCs (`RNF03`). El cliente puede validar antes para dar un mensaje rápido, pero el servidor decide.
7. **Las notificaciones las crea el servidor.** Triggers `SECURITY DEFINER` sobre `asistencias` y `solicitudes_revision` insertan en `notificaciones` con `clave_unica` (sin duplicados) y solo si la jornada tiene `notificaciones_habilitadas = true`. La app nunca inserta notificaciones. El push por FCM se agrega después sobre esa misma tabla (`ADR-004`, `[SETUP-03]`).
8. **Fotos en Supabase Storage**, bucket privado `evidencias`, con políticas que reutilizan `es_integrante` / `es_responsable` (`docs/database.md#storage`).
9. **El código QR de prueba `asistencia-demo` desaparece** cuando `[HU08b]` conecta el RPC real (absorbe la tarea `T-n4m8-1` de la sala de agentes).

## Consecuencias
- **Positivas:** se reutiliza toda la interfaz; cada issue es pequeña y se prueba en Android con datos reales; móvil y web comparten un solo esquema.
- **Riesgo:** mientras dure la migración, conviven áreas reales y áreas con datos de prueba. Con una cuenta real, una pantalla aún no migrada puede verse vacía. Mitigación: seguir el orden de dependencias del backlog y no hacer demos desde una rama a medio migrar.
- **Riesgo:** el plan Free pausa el proyecto tras 7 días sin uso. Mitigación: reactivarlo desde el panel antes de cada prueba.
