# ADR-008 — Datos remotos con TanStack Query

**Estado:** propuesta (se acepta al integrar el PR). Complementa y ajusta [ADR-007](ADR-007-migracion-mock-a-supabase.md).

## Contexto
Las primeras historias migradas leian Supabase y copiaban el resultado dentro del store del mock. Habia dos copias de los mismos datos, y cada pantalla resolvia a su manera la carga, el error y la falta de red.

## Decision
- **Lecturas:** `useQuery`. Hay una consulta por grupo (`useGrupoQuery`) que comparten todas sus pantallas. Las claves viven en `lib/claves.ts`.
- **Escrituras:** `useAccion` (`hooks/useAccion.ts`), que refresca los datos al terminar y no encola cambios sin red.
- **Reglas derivadas:** funciones puras en `features/<area>/modelo.ts`.
- **Estados (RNF04):** el layout del grupo resuelve carga, error y acceso. `EstadoConsulta` y `AvisoConsulta` ofrecen el reintento.
- **Sin conexion:** `lib/consultaCliente.ts` pausa las lecturas y las reanuda al volver la red; `BarraConexion` lo avisa en una barra al pie, sin tapar contenido. Cada peticion se corta a los 15 segundos.
- **Cambios optimistas:** configuracion, rol, retiro, cancelar jornada y pasar lista se ven al instante; si el servidor rechaza, se restauran y un aviso flotante lo explica. Crear, agregar por correo, ajustar horas y escanear QR esperan la respuesta.
- **Red:** `lib/red.ts` solo declara "sin conexion" si el telefono lo dice y el servidor no responde, y vuelve a comprobar al regresar a la app.
- **Redux:** guarda solo la sesion. Al cambiar de cuenta se vacia el cache.

Capas: `app/**` -> `features/*/hooks` -> `features/*/consultas` y `modelo` -> `lib/servicios` -> Supabase.

## Deuda conocida
El puente y los stores de ejemplo se borraron al migrar fotos (#93), notificaciones (#96) y revisiones (#97): ya no queda ningun dato de ejemplo en la app.

## Consecuencias
- Dependencias nuevas: `@tanstack/react-query`, `expo-network` y `react-native-keyboard-controller`.
- El cache vive en memoria: al abrir la app sin red no hay datos guardados de la vez anterior.
