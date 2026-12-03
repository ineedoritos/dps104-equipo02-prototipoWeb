-- HU12: un responsable aprueba registros pendientes de su jornada.
-- Omite, sin error, los propios y los de horas incompletas.
create or replace function public.aprobar_asistencias(p_jornada_id uuid, p_asistencia_ids uuid[] default null)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_jornada public.jornadas;
  v_candidatos integer;
  v_aprobados integer;
begin
  select * into v_jornada from public.jornadas j where j.id = p_jornada_id;
  if v_jornada.id is null or not private.es_responsable(v_jornada.grupo_id) then
    raise exception 'ERR_NO_AUTORIZADO';
  end if;
  if v_jornada.cancelada then
    raise exception 'ERR_JORNADA_CANCELADA';
  end if;

  select count(*) into v_candidatos
    from public.asistencias a
   where a.jornada_id = p_jornada_id
     and a.estado_validacion = 'pendiente'
     and (p_asistencia_ids is null or a.id = any (p_asistencia_ids));

  update public.asistencias a set
    estado_validacion = 'aprobado',
    validado_por = v_yo,
    actualizado_por = v_yo,
    actualizado_en = now()
  where a.jornada_id = p_jornada_id
    and a.estado_validacion = 'pendiente'
    and (p_asistencia_ids is null or a.id = any (p_asistencia_ids))
    and a.participante_id <> v_yo
    and not (
      v_jornada.control_horas and a.estado = 'presente'
      and (a.hora_entrada is null or a.hora_salida is null)
    );
  get diagnostics v_aprobados = row_count;

  return jsonb_build_object('aprobados', v_aprobados, 'omitidos', v_candidatos - v_aprobados);
end;
$$;

revoke execute on function public.aprobar_asistencias(uuid, uuid[]) from public, anon;
grant execute on function public.aprobar_asistencias(uuid, uuid[]) to authenticated;
