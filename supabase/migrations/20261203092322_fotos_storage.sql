-- HU10: bucket privado de evidencias. Ruta: <grupo_id>/<jornada_id>/<uuid>.<ext>
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('evidencias', 'evidencias', false, 10485760, array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

-- Se lee un archivo si su fila es visible (RLS de `fotos_jornada`) o si soy responsable del grupo.
create policy evidencias_leer on storage.objects for select to authenticated
  using (
    bucket_id = 'evidencias'
    and (
      private.es_responsable(((storage.foldername(name))[1])::uuid)
      or exists (select 1 from public.fotos_jornada f where f.ruta_storage = storage.objects.name)
    )
  );

create policy evidencias_subir on storage.objects for insert to authenticated
  with check (
    bucket_id = 'evidencias'
    and private.es_integrante(((storage.foldername(name))[1])::uuid)
    and private.grupo_de_jornada(((storage.foldername(name))[2])::uuid)::text = (storage.foldername(name))[1]
    and private.jornada_admite_fotos(((storage.foldername(name))[2])::uuid)
  );

-- Solo se borran archivos al eliminar el grupo; retirar una foto conserva el archivo.
create policy evidencias_borrar on storage.objects for delete to authenticated
  using (bucket_id = 'evidencias' and private.es_responsable(((storage.foldername(name))[1])::uuid));

-- El autor debe seguir viendo su fila retirada: Postgres exige que la fila nueva de un
-- UPDATE cumpla la politica de lectura, y sin esto no podria retirar su propia foto.
drop policy fotos_leer on public.fotos_jornada;
create policy fotos_leer on public.fotos_jornada for select to authenticated
  using (
    autor_id = (select auth.uid())
    or (
      private.es_integrante(private.grupo_de_jornada(jornada_id))
      and (retirada_en is null or private.es_responsable(private.grupo_de_jornada(jornada_id)))
    )
  );

-- La ruta debe ser la de su jornada: si no, una fila ajena daria acceso a archivos de otro grupo.
drop policy fotos_subir on public.fotos_jornada;
create policy fotos_subir on public.fotos_jornada for insert to authenticated
  with check (
    autor_id = (select auth.uid())
    and private.es_integrante(private.grupo_de_jornada(jornada_id))
    and private.jornada_admite_fotos(jornada_id)
    and ruta_storage like private.grupo_de_jornada(jornada_id)::text || '/' || jornada_id::text || '/%'
  );
