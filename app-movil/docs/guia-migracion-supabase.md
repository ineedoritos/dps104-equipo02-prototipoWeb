# Guía: pasar una historia del mock a Supabase

Aplica a lo que falta: fotos (#93), revisiones (#96), notificaciones (#97), cercanía por GPS (#94) y validación (#95). Decisiones: [ADR-007](adrs/ADR-007-migracion-mock-a-supabase.md) y [ADR-008](adrs/ADR-008-datos-remotos-con-tanstack-query.md).

## Capas
```
app/**  ->  features/<area>/hooks  ->  features/<area>/consultas y modelo  ->  lib/servicios/<area>  ->  Supabase
```

## Pasos
1. **Leer** la issue, su spec y `database.md`.
2. **Base:** migración en `supabase/migrations/` (nombres en español). Reglas sensibles en RLS o en un RPC. Probarla dentro de una transacción que se revierte antes de aplicarla; el proyecto es compartido y aplicar necesita permiso del equipo.
3. **Tipos:** actualizar `types/supabase.ts`.
4. **Servicio:** funciones async en `lib/servicios/`, con errores vía `aErrorDominio`.
5. **Lectura:** `useQuery` con clave en `lib/claves.ts`. Lo de un grupo cuelga de `claves.grupo(id)`.
6. **Reglas derivadas:** funciones puras en `modelo.ts`.
7. **Escritura:** `useAccion`. Decidir si es optimista (tabla de abajo).
8. **Borrar** del mock lo que quede sin uso, incluido `lib/puenteMock.ts` cuando salga la última función Media.
9. **Verificar** y escribir los pasos E2E en el PR.

## ¿Optimista o esperar?
| Optimista (`optimista` en `useAccion`) | Esperar con botón cargando |
|---|---|
| El resultado se puede predecir en el teléfono | El servidor genera o comprueba algo (correo existente, QR, horas) |
| Un rechazo es raro y se puede deshacer | Fallar obligaría a reescribir un formulario |

Un cambio optimista nunca dice "guardado" antes de que el servidor responda, y al fallar avisa con `avisarFallo`.

## Conexión
Siempre hay dos formas de reintentar. **Automática:** las lecturas en pausa se reanudan al volver la red y las que fallaron por la red se reintentan cada 5 segundos. **Manual:** botón **Reintentar** en la barra inferior sin conexión y en las tarjetas de error. Ninguna reemplaza a la otra, y los cambios que fallaron al guardar no se reenvían solos.

## Crear registros
El teléfono elige el id (`lib/id.ts`) y el servicio, ante un error, comprueba si ya existe. Así un reintento con mala señal no duplica.

## Errores ya cometidos en el PR #99
| Error | Qué pasó | Cómo evitarlo |
|---|---|---|
| Copiar datos reales dentro del mock | Dos copias de lo mismo y arquitectura que nadie pidió | Cambiar el hook para leer el servicio; consultar antes de apartarse de un ADR |
| Creer un solo aviso de red | Al cambiar de app quedaba "Sin conexión" y Reintentar no hacía nada | Confirmar contra el servidor y volver a comprobar al regresar |
| Aviso de red flotante o con doble margen | Tapaba botones, o dejaba huecos | Barra rectangular al pie que ocupa su espacio; las pantallas quitan su margen inferior con `useBordeInferior` |
| Margen inferior con teclado abierto | Hueco sobre el teclado | `useBordeInferior` y `KeyboardAvoidingView` de `react-native-keyboard-controller` |
| Crear sin protegerse de respuestas perdidas | Mensaje de error y el grupo sí se creaba | Id elegido en el teléfono |
| Guardar la sesión confiando en el primer evento de Auth | Sin internet pedía iniciar sesión otra vez | Leer la sesión guardada al arrancar |
| Encadenar verificación y commit con `;` | Se subió un commit que no compilaba | Commit solo con `&&` después de que todo pase |
| Cambiar un valor por defecto sin revisar las restricciones | El código QR de 10 caracteres violaba `length >= 16` y no se podía generar ninguno | Revisar los `CHECK` de la tabla y probar la inserción real, no solo la función que la lee |
| Cambiar un valor por defecto sin revisar las restricciones | El código QR de 10 caracteres violaba `length >= 16` y no se podía generar ninguno | Revisar los `CHECK` de la tabla y probar la inserción real, no solo la función que lo lee |
| Dar por probado lo que solo compila | Los fallos de teclado y red salieron en el teléfono | Decir qué no se probó y pedir la prueba en Android |

## Verificación
```bash
cd app-movil
npm run typecheck && npm run lint && npx expo export --platform android --output-dir <carpeta fuera del repo>
```
En el teléfono: modo avión, cambiar de app y volver, teclado abierto y cerrado en cada formulario, y mala señal al guardar.
