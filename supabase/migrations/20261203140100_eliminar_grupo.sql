-- Un responsable puede eliminar su grupo. Las llaves foraneas en cascada borran
-- integrantes, jornadas, asistencias, codigos QR, fotos, revisiones y notificaciones.
-- Cuando exista el bucket `evidencias` (HU10), sus archivos hay que borrarlos aparte.
grant delete on public.grupos to authenticated;

create policy grupos_eliminar on public.grupos for delete to authenticated
  using (private.es_responsable(id));
