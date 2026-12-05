# Mitigacion temporal de eliminacion de grupos

La eliminacion de grupos esta suspendida: borrar primero los archivos y despues
los registros no es atomico y una interrupcion puede causar perdida de fotos.
La migracion `20261204164653_bloquear_eliminacion_grupos_y_evidencias.sql`
agrega restricciones RLS para `authenticated` sobre DELETE de grupos y sobre
DELETE de objetos del bucket `evidencias`. Se combinan con AND con las politicas
permisivas existentes; no cambian la lectura, carga ni politicas de otros buckets.

## Compatibilidad y limites

- La app actual informa que la accion no esta disponible. Clientes antiguos y
  llamadas directas como `authenticated` quedan sujetos a las restricciones
  cuando la migracion este aplicada; una peticion ya iniciada antes de aplicarla
  puede no quedar cubierta.
- RLS puede filtrar filas sin producir error. Un cliente antiguo puede interpretar
  un resultado vacio como exito: comprobar los datos, no el mensaje de la app.
- Se bloquea tambien cualquier otra eliminacion de objetos de `evidencias` por
  `authenticated`, incluida la limpieza de archivos huerfanos. Retirar una foto
  conservando su archivo no requiere ese DELETE. Otros buckets siguen sujetos a
  sus propias politicas y permisos.
- `service_role`, propietarios y otros roles que omiten RLS no estan cubiertos.
  No usar credenciales privilegiadas para sortear la mitigacion. No recupera
  archivos ya borrados ni evita modificaciones por otras operaciones.
- No elimina las politicas originales. Para restaurar la funcionalidad hace falta
  una nueva migracion que retire ambas restricciones **solo despues** de contar
  con eliminacion recuperable, limpieza autonoma, autorizacion y pruebas reales.

## Verificacion antes de aplicar

La revision estatica comprueba que ambas politicas son restrictivas, se limitan
a DELETE de `authenticated` y que el predicado de Storage solo excluye
`evidencias`. No sustituye pruebas reales. En una instancia local o aislada,
aplicar con autorizacion y comprobar con un responsable activo: DELETE directo
del grupo no cambia filas; borrar un objeto de `evidencias` mediante Storage no
lo elimina; leer y subir siguen funcionando; y un bucket distinto conserva su
comportamiento anterior. Repetir con una version antigua de la app y con
peticiones directas. Verificar los objetos y registros, no solo las respuestas.
No usar datos reales ni aplicar la migracion al proyecto compartido sin permiso.
