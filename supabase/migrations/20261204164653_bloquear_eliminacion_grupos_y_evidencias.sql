-- Mitigacion temporal: aun no existe una eliminacion recuperable que coordine
-- Postgres y Storage. Las politicas restrictivas se combinan con AND con todas
-- las permisivas, incluso si se agrega otra politica permisiva posteriormente.
-- Solo afectan DELETE de authenticated; service_role y otros roles con BYPASSRLS
-- no quedan protegidos por estas politicas.
create policy grupos_bloquear_eliminacion_temporal
  on public.grupos as restrictive for delete to authenticated
  using (false);

create policy evidencias_bloquear_eliminacion_temporal
  on storage.objects as restrictive for delete to authenticated
  using (bucket_id <> 'evidencias');
