-- Tambien el autor debe mantener su membresia para leer fotos o acceder a
-- sus archivos mediante la politica evidencias_leer de Storage.
-- El autor activo sigue viendo sus filas retiradas, necesario para UPDATE.
drop policy fotos_leer on public.fotos_jornada;
create policy fotos_leer on public.fotos_jornada for select to authenticated
  using (
    private.es_integrante(private.grupo_de_jornada(jornada_id))
    and (
      autor_id = (select auth.uid())
      or retirada_en is null
      or private.es_responsable(private.grupo_de_jornada(jornada_id))
    )
  );
