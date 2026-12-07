# SCREEN-09 · Asistencia y correcciones (Pasar lista)

- **Wireflow:** `09 Asistencia y correcciones`
- **Ruta Expo Router:** `app/grupos/[grupoId]/jornadas/[jornadaId]/asistencia.tsx`
- **Rol:** Responsable activo · **Prioridad:** Alta *(Validación previa es Media · `HU12`)*
- **Spec:** `docs/specs/02-jornadas-y-asistencia.md#hu07` · `docs/specs/04-funciones-media.md#hu12`
- **Tablas / RPC:** `asistencias`, `integrantes_grupo`, RPC `registrar_asistencia_manual`

## Contenido y acciones
- Encabezado: título de la jornada, horario y modalidad (*ej. "Manual · con horas"* o *"Registrada por QR · corrección excepcional"*).
- Leyenda rápida: `P presente` · `A ausente` · `J justificada`.
- Lista únicamente de integrantes activos con rol actual **`participante`** (sin responsables):
  - Nombre del participante.
  - Botones de estado `P` | `A` | `J`. En jornada manual, quienes no tienen registro empiezan con `P` en el borrador. Las marcas guardadas se conservan y los valores por defecto se registran al guardar la lista. En modo QR, quienes no tienen registro empiezan sin marca.
  - Si `J` está seleccionado: campo obligatorio **`Motivo de la ausencia`** (texto breve informativo, sin adjuntos). Al tocar `J`, el campo recibe el foco y abre el teclado.
- **[Media · `HU13`]** Si se abre desde una solicitud de revisión (**Corregir asistencia**), la lista muestra solo a quien la pidió, con un aviso y la acción **Ver toda la lista**. Mientras está filtrada, **Guardar asistencia** solo guarda a esa persona.
  - Si `P` está seleccionado y `jornada.control_horas === true`: resumen de horas (*ej. "Entrada 8:02 · Salida 12:00"*) + acción **`Registrar / Ajustar horas ›`** → `SCREEN-10`.
  - Si `jornada.control_horas === false`: ocultar cualquier campo o enlace de horas (`HU09 CA05`).
  - **[Media · `HU12`]** Si `requiere_validacion === true`: muestra badge `Pendiente` / `Aprobado` en cada participante con registro, botón **Aprobar** individual (oculto en el registro propio `validado_por <> participante_id` y deshabilitado si tiene entrada sin salida) y acción superior **Aprobar los completos (N)** con resumen de aprobados y omitidos. Si la jornada no exige validación, lo indica en la cabecera. Al editar asistencia u horas de un registro aprobado, regresa a `pendiente`.
- Pie con resumen en vivo (*"4 presentes · 1 ausente · 1 justificada"*) + botón **Guardar cambios** → ejecuta `registrar_asistencia_manual` y regresa a `SCREEN-08`.

## Estados obligatorios (`RNF04`)
- **Validación:** bloquear guardado si hay un `J` sin motivo; advertir visualmente si cambiar de `P` a `A`/`J` limpiará horas registradas (`HU07 CA04`).
- **Cargando / Vacío / Error:** estado vacío si el grupo no tiene participantes activos; error visible con reintento seguro sin duplicar registros.
