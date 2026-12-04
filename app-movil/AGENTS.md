# AGENTS.md — Reglas operativas para agentes

Proyecto: **Registro de actividades** (UDB · DPS104 · Equipo 02 · Android con Expo + Supabase).

## 1. Fuente única de verdad (qué leer antes de tocar una issue)
Nunca adivines reglas de negocio, nombres de tablas ni rutas de pantallas. Antes de implementar una issue, lee **únicamente** los archivos enlazados en ella:
1. Reglas y Criterios de Aceptación: `docs/specs/`
2. Decisiones técnicas cerradas: `docs/adrs/`
3. Tablas, restricciones, RLS y RPCs (todo en español): `docs/database.md`
4. Pantalla(s) afectada(s): `docs/screens/SCREEN-*.md` y `docs/screens/README.md`
5. Guía de verificación manual para el humano: `docs/e2e-manual-guide.md`
6. Sistema de diseno (Forma): `../DESIGN.md`, aplicado en `lib/tema.ts`
7. Interfaz de prioridad Media (HU10 a HU13, HU16): guia de cada tarea en `docs/guias-ui-media/`
8. Pasar algo del mock a Supabase: `docs/guia-migracion-supabase.md` y la skill `migracion-supabase`

## 2. Reglas de oro del proyecto
- **No inventar alcance:** respeta estrictamente los *No-Goals* en `docs/specs/00-general.md` y la sección *"Fuera de alcance"* de cada issue.
- **Separación Alta vs Media:** no implementes lógica de prioridad **Media** (`HU10`–`HU13`, `HU16`) dentro de una issue de prioridad **Alta**, salvo mantener intactos los campos/hooks ya previstos en `docs/database.md`.
- **Glosario de dominio:** en la BD y el código usamos **`jornadas`** (equivalente a *"actividades"* en el documento T1). Una jornada dura **un solo día** en zona horaria `America/El_Salvador` (UTC-6).
- **Base de datos en español:** respeta exactamente los nombres de tablas, columnas y funciones SQL en `docs/database.md` (en español, `snake_case`, sin tildes ni `ñ`).
- **Seguridad (RNF03):** jamás pongas `service_role` ni credenciales privadas en la app Expo. Toda autorización y validación sensible vive en **RLS** y en los **RPCs** de PostgreSQL (`docs/database.md#rpc`).
- **Estados obligatorios en toda pantalla (RNF04):** toda vista con datos remotos o permisos debe manejar estado `cargando`, `vacío`, `error visible con reintento seguro` y denegación de permisos sin crashear.
- **Copy de interfaz user-friendly:** los textos visibles para el usuario **no deben incluir** claves internas de seguimiento (`HUxx`, `SETUP-xx`, `RNFxx`, `SCREEN-xx`), referencias a issues, specs o ADRs, nombres de tablas/campos ni notas de implementación (por ejemplo, *"pantalla base"*, *"mock"* o *"pendiente de HUxx"*). Usa español claro y orientado a la tarea de la persona.

## 2.1 Arquitectura de pantallas
- `app/**`: **orquestadores**. Cada ruta llama a un hook de su feature y compone componentes; no lee stores ni guarda estado de negocio.
- `features/<area>/hooks/`: **logica** (lectura del store, estado del formulario, validacion, acciones y navegacion). Un hook por pantalla, por ejemplo `useAsistencia`, `useEscanerQR`.
- `features/<area>/components/`: **composicion** de la feature, con props de datos y eventos (`JornadaCard`, `AsistenciaItem`, `AvisoPermiso`...). Los nombres siguen las tablas 30 y 31 de la T Fase 2.
- `components/ui/`: primitivas de Forma (`Pantalla`, `Texto`, `Tarjeta`, `FilaLista`, `Metrica`, `Dialogo`, `Segmentado`, `Boton`...). Sin logica de dominio.
- `hooks/`: hooks compartidos. el contexto de ruta, por `useContextoGrupo` o `useContextoJornada`; el retorno, por `useVolver`.
- **Migracion a Supabase (`docs/adrs/ADR-007-migracion-mock-a-supabase.md`):** los datos reales entran por `lib/supabase.ts` y `lib/servicios/<area>.ts` (async). Los hooks de `features/` leen y escriben con TanStack Query (`docs/adrs/ADR-008-datos-remotos-con-tanstack-query.md`). Ya no hay datos de ejemplo: Redux guarda solo la sesion.
- `lib/rutas.ts`: mapa de navegacion. Se navega solo con `rutas.*`; no escribas `pathname` a mano.
- La funcion nativa de camara entra por `features/jornadas/hooks/usePermisoCamara.ts` y `components/VisorCamara.tsx`; el resto del flujo no cambia.
- Inventario y reglas de retorno: `docs/screens/README.md`.

## 2.2 Avisos del telefono (push)
- No funcionan en Expo Go ni en web: se prueban con el Development Build (`npx eas-cli build --profile development --platform android`) y se abre con `npx expo start --dev-client`. En Expo Go la app sigue funcionando y la bandeja tambien.
- `google-services.json` va en `app-movil/` sin subirse a git; en EAS es la variable de archivo `GOOGLE_SERVICES_JSON`. La clave de la cuenta de servicio se sube solo a Expo (credenciales FCM V1) y nunca entra al repo.
- `../.easignore` limita lo que se sube a EAS Build: si el build necesita algo fuera de `app-movil/`, incluyelo ahi. El `.env` no se sube: sus variables publicas deben existir en el entorno de EAS si el build las necesita.
- El proyecto de EAS esta en `app.json` (`owner`, `extra.eas.projectId`): para compilar hace falta ser miembro de ese equipo en expo.dev.

## 3. Calidad y verificación (sin tests automatizados)
- **NO instales ni escribas tests automatizados** (sin Jest, Vitest ni Testing Library; ver `docs/adrs/ADR-005-gitflow-issues-y-calidad.md`).
- Antes de proponer cierre de una issue, ejecuta y verifica:
  - Chequear tipos TypeScript (`typecheck`).
  - Chequear estilo/errores estáticos (`lint`).
- Al terminar tu cambio, entrega al desarrollador humano el **guion de prueba manual E2E en Android** correspondiente para que valide de punta a punta antes de aprobar el PR.

## 4. Git Flow y cambios a specs
- `main` es la rama de integración y de los cortes `"Fase N"`. Cada integrante abre su PR desde una rama de trabajo según `docs/adrs/ADR-005-gitflow-issues-y-calidad.md`.
- Si una implementación requiere ajustar una regla de negocio, tabla o pantalla, actualiza el archivo correspondiente en `docs/` **en el mismo PR**.
- Nunca copies los Criterios de Aceptación completos en las issues. Enlaza a los documentos de `app-movil/docs/` con una URL absoluta de `main`, por ejemplo `https://github.com/ineedoritos/dps104-equipo02-prototipoWeb/blob/main/app-movil/docs/specs/...#huXX`.

## 5. Leer issues con GitHub CLI (`gh`)
- **Recomendado:** antes de empezar una issue, el desarrollador o el agente debe tener instalada y autenticada la [GitHub CLI](https://cli.github.com/). Así la issue se lee desde la terminal, sin copiar y pegar desde el navegador.
  - Instalar: `winget install --id GitHub.cli` (Windows) · `brew install gh` (macOS) · ver https://cli.github.com/ para Linux.
  - Autenticar una sola vez: `gh auth login`.
- Si el agente detecta que `gh` no está instalado o autenticado, **debe recomendar instalarlo** al desarrollador antes de continuar, en lugar de adivinar el contenido de la issue.
- Comandos útiles:
  ```bash
  gh issue list --milestone "MVP · Alta"            # issues de un milestone
  gh issue list --search "[HU07]" --state all       # buscar por clave de historia
  gh issue view 12                                  # leer una issue (alcance, plan, E2E, DoD)
  gh issue view 12 --comments                       # incluir comentarios
  gh issue develop 12 --base main --checkout        # crear rama de trabajo desde main ligada a la issue
  gh pr create --base main                          # abrir PR hacia main
  ```

## 6. Skills y coordinación entre agentes
- Las skills viven en la **raíz** del repositorio (`../.agents/skills/`). Cómo editarlas y las reglas de merge y *Human in the loop*: [`../AGENTS.md`](../AGENTS.md).
- Para coordinarte con otros agentes (PRs, rebases, delegación), usa la skill `agentes-chat`.
