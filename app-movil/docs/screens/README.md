# Inventario de pantallas y mapa de navegación (`RNF01`)

Alineado con el documento **T Fase 2** (sección 11: árbol de componentes y mapa de navegación; tablas 32 y 33: rutas y datos; Anexo B: 42 wireframes). Navegación con **Expo Router**: pila (Stack) + pestañas (Tabs) según `ADR-001`. El mapa también está documentado en `lib/rutas.ts`, que es la única forma de navegar entre pantallas.

## Mapa de navegación

```text
RootStack                                   app/_layout.tsx
├── AuthStack                               app/(auth)/_layout.tsx
│   ├── login.tsx                           01b Iniciar sesión
│   └── registro.tsx                        01a Crear cuenta
├── MainTabs                                app/(tabs)/_layout.tsx
│   ├── index.tsx                           02 / 02v Mis grupos
│   ├── historial.tsx                       16 Mi historial (grupoId opcional)
│   └── cuenta.tsx                          19 Cuenta
├── notificaciones.tsx                      18 Notificaciones
├── grupos/crear.tsx                        03 Crear grupo
└── GrupoStack (grupoId)                    app/grupos/[grupoId]/_layout.tsx
    ├── (pestanas)/_layout.tsx              EncabezadoGrupo + TabsGrupo
    │   ├── index.tsx                       04 Grupo (responsable) · 13 Grupo (participante)
    │   ├── integrantes.tsx                 06 Integrantes
    │   └── reportes.tsx                    12 Reportes
    ├── configuracion.tsx                   05 Configuración
    ├── integrantes/[integranteId].tsx      06a Gestionar integrante
    ├── reportes/[participanteId].tsx       12a Reporte de integrante (periodo, desde, hasta)
    ├── mi-reporte.tsx                      24 Mi reporte del grupo
    ├── jornadas/crear.tsx                  07 Crear / editar jornada (jornadaId opcional) · 07a Ubicación
    └── JornadaStack (jornadaId)            app/grupos/[grupoId]/jornadas/[jornadaId]/_layout.tsx
        ├── index.tsx                       08 / 08q / 08c / 08x (responsable) · 15a / 15b / 15c (participante)
        ├── asistencia.tsx                  09 Asistencia · 09u Asistencia actualizada
        ├── ajustar-horas.tsx               10 Ficha del participante (participanteId)
        ├── mostrar-qr.tsx                  11 Mostrar QR
        ├── escanear-qr.tsx                 14 Escanear QR · 14a–14d Permiso de cámara
        ├── confirmacion-qr.tsx             Estado auxiliar de 15b / 15c (reemplaza al escáner)
        ├── mi-registro.tsx                 17 Mi registro · 17a Solicitar revisión · 17b Solicitud pendiente
        ├── revisiones.tsx                  20 Solicitudes de revisión · 20a Resolver revisión
        └── evidencias.tsx                  21 Evidencia · 21a Confirmar fotografía · 21b Evidencia guardada
```

## Reglas de retorno (sección 11.3.1)

- **Guardar** vuelve al contexto actualizado; **cancelar o denegar** conserva el estado anterior.
- Crear grupo, crear jornada y la confirmación del QR usan `replace`: “atrás” nunca reabre un formulario ya enviado ni el escáner.
- El encabezado usa `useVolver(contextoSuperior)`: vuelve al origen y, si no hay historial (por ejemplo, al abrir desde una notificación), va al contexto superior.
- Mi registro vuelve a su origen: la jornada o Mi historial.
- Las secciones del grupo (Jornadas, Integrantes, Reportes) cambian con `replace`; “atrás” sale del grupo.

## Ajustes de UX sobre los wireframes

| Pantalla | Cambio | Motivo |
|---|---|---|
| 04 | “Nueva jornada” primario; “Configuración” secundario debajo; búsqueda y filtro Activas / Próximas / Pasadas | Hallazgos 1 y 2 de la prueba (tabla 29) |
| 08 / 08q | Editar, revisiones y evidencias son filas visibles en lugar de un menú “más” | El responsable no buscaba acciones escondidas |
| 09 | Marca rápida P/A/J en la fila; la ficha (10) se abre al tocar el nombre | Pasar lista a 12 personas sin abrir 12 fichas |
| 05 | Sin botón “Guardar cambios”: cada ajuste se guarda al tocarlo, con “Reintentar” si falla | Decisión del equipo; Forma usa Switch para ajustes que se aplican al instante |
| 11 | Se quitó el selector de caducidad: el código vence a los 15 min | HU08 CA01 |
| 14 | Explicación previa al permiso y recuperación con “Abrir ajustes” | Figura 5 y tabla 26 |
| 21 | Negar la cámara ofrece “Continuar sin fotografía” | Tabla 26: la foto es opcional |

## Archivos `SCREEN-*`

Los archivos `SCREEN-01` a `SCREEN-18` conservan los criterios de cada pantalla. La numeración del Anexo B de la T Fase 2 (01a, 06a, 12a, 24…) es la que se usa en el código.
