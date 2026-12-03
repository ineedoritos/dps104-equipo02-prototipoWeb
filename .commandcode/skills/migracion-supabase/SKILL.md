---
name: migracion-supabase
description: Pasar funciones de app-movil del mock a Supabase, o cambiar datos remotos, formularios o estados de red. Usala antes de tocar lib/servicios, consultas, useAccion, migraciones SQL o pantallas con carga y guardado.
---

# Migracion a Supabase en app-movil

Lee primero `app-movil/docs/guia-migracion-supabase.md` (pasos, capas y errores ya cometidos). No repitas aqui su contenido.

## Antes de escribir
- Lee solo la issue, su spec, `app-movil/docs/database.md` y los ADR-007 y ADR-008.
- Si vas a apartarte de un ADR o a dejar algo temporal, dilo y pide permiso antes.
- Aplicar migraciones en el proyecto compartido necesita permiso de tu persona.

## Antes de hacer commit
- [ ] Ningun hook nuevo lee el mock para datos ya migrados.
- [ ] Cada lectura tiene carga, vacio, error con reintento y caso sin red.
- [ ] Cada escritura evita envios dobles; si crea algo, el reintento no duplica.
- [ ] Un cambio optimista se revierte y avisa al fallar, y no dice "guardado" antes de tiempo.
- [ ] Los avisos no tapan navegacion ni el boton principal.
- [ ] `npm run typecheck`, `npm run lint` y `npx expo export --platform android` pasan, encadenados con `&&` antes del commit.

## Al entregar
- Di que probaste y que no. Compilar no es probar en Android.
- Deja pasos E2E con modo avion, cambio de app, teclado y mala senal.
- La seccion de prueba humana del PR la completa solo una persona.
