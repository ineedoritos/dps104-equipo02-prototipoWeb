-- HU16: los avisos los crea el servidor; la app solo los lee y los marca como leidos.
create or replace function private.notificar_cambio_asistencia()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jornada public.jornadas;
  v_tipo text;
  v_titulo text;
  v_mensaje text;
begin
  -- Nunca por una marca propia (por ejemplo, el escaneo QR del participante).
  if new.actualizado_por is null or new.actualizado_por = new.participante_id then
    return new;
  end if;
  select * into v_jornada from public.jornadas j where j.id = new.jornada_id;
  if not v_jornada.notificaciones_habilitadas then
    return new;
  end if;

  if tg_op = 'INSERT' then
    v_tipo := 'asistencia_modificada';
    v_titulo := 'Asistencia registrada';
    v_mensaje := 'Registraron tu asistencia en ' || v_jornada.titulo || '.';
  elsif new.estado is distinct from old.estado or new.motivo_ausencia is distinct from old.motivo_ausencia then
    v_tipo := 'asistencia_modificada';
    v_titulo := 'Asistencia actualizada';
    v_mensaje := 'Cambiaron tu asistencia en ' || v_jornada.titulo || '.';
  elsif (new.hora_entrada, new.hora_salida, new.minutos_reconocidos)
        is distinct from (old.hora_entrada, old.hora_salida, old.minutos_reconocidos) then
    v_tipo := 'horas_actualizadas';
    v_titulo := 'Horas actualizadas';
    v_mensaje := 'Cambiaron tus horas en ' || v_jornada.titulo || '.';
  elsif new.estado_validacion = 'aprobado' and old.estado_validacion is distinct from 'aprobado' then
    v_tipo := 'horas_actualizadas';
    v_titulo := 'Participación aprobada';
    v_mensaje := 'Aprobaron tu participación en ' || v_jornada.titulo || '.';
  else
    return new;
  end if;

  insert into public.notificaciones (usuario_id, jornada_id, tipo_evento, clave_unica, titulo, mensaje)
  values (
    new.participante_id, new.jornada_id, v_tipo,
    v_tipo || ':' || new.id || ':' || extract(epoch from coalesce(new.actualizado_en, now())),
    v_titulo, v_mensaje
  )
  on conflict (clave_unica) do nothing;
  return new;
end;
$$;

create trigger notificar_cambio_asistencia
  after insert or update on public.asistencias
  for each row execute function private.notificar_cambio_asistencia();

-- HU13: una solicitud nueva avisa a cada responsable activo del grupo.
create or replace function private.notificar_solicitud_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notificaciones (usuario_id, jornada_id, tipo_evento, clave_unica, titulo, mensaje)
  select ig.usuario_id, new.jornada_id, 'solicitud_revision',
         'solicitud_revision:' || new.id || ':' || ig.usuario_id,
         'Nueva solicitud de revisión',
         u.nombre || ' pidió revisar su registro en ' || j.titulo || '.'
    from public.jornadas j
    join public.integrantes_grupo ig
      on ig.grupo_id = j.grupo_id and ig.rol = 'responsable' and ig.retirado_en is null
    join public.usuarios u on u.id = new.participante_id
   where j.id = new.jornada_id
  on conflict (clave_unica) do nothing;
  return new;
end;
$$;

create trigger notificar_solicitud_revision
  after insert on public.solicitudes_revision
  for each row execute function private.notificar_solicitud_revision();

-- Las solicitudes de una jornada cancelada son de solo lectura.
drop policy solicitudes_resolver on public.solicitudes_revision;
create policy solicitudes_resolver on public.solicitudes_revision for update to authenticated
  using (
    private.es_responsable(private.grupo_de_jornada(jornada_id))
    and not private.jornada_cancelada(jornada_id)
  )
  with check (
    private.es_responsable(private.grupo_de_jornada(jornada_id))
    and resuelta_por = (select auth.uid())
  );

-- HU07: quitar la marca deja a la persona "sin registro". Repetirlo no falla.
create or replace function public.eliminar_registro_asistencia(p_jornada_id uuid, p_participante_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jornada public.jornadas;
  v_id uuid;
begin
  select * into v_jornada from public.jornadas j where j.id = p_jornada_id;
  if v_jornada.id is null or not private.es_responsable(v_jornada.grupo_id) then
    raise exception 'ERR_NO_AUTORIZADO';
  end if;
  if v_jornada.cancelada then
    raise exception 'ERR_JORNADA_CANCELADA';
  end if;

  delete from public.asistencias a
   where a.jornada_id = p_jornada_id and a.participante_id = p_participante_id
  returning a.id into v_id;

  if v_id is not null and v_jornada.notificaciones_habilitadas and p_participante_id <> auth.uid() then
    insert into public.notificaciones (usuario_id, jornada_id, tipo_evento, clave_unica, titulo, mensaje)
    values (
      p_participante_id, p_jornada_id, 'asistencia_modificada', 'registro_eliminado:' || v_id,
      'Asistencia actualizada', 'Quitaron tu registro en ' || v_jornada.titulo || '.'
    )
    on conflict (clave_unica) do nothing;
  end if;
end;
$$;

revoke execute on function private.notificar_cambio_asistencia() from public, anon;
revoke execute on function private.notificar_solicitud_revision() from public, anon;
revoke execute on function public.eliminar_registro_asistencia(uuid, uuid) from public, anon;
grant execute on function public.eliminar_registro_asistencia(uuid, uuid) to authenticated;
