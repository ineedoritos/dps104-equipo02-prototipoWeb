-- HU11: la cercania se comprueba en el servidor. La posicion del participante no se guarda.
create or replace function private.distancia_metros(
  p_lat1 double precision, p_lon1 double precision, p_lat2 double precision, p_lon2 double precision
)
returns double precision
language sql
immutable
set search_path = ''
as $$
  -- Haversine con el radio medio de la Tierra.
  select 2 * 6371000 * asin(least(1, sqrt(
    power(sin(radians(p_lat2 - p_lat1) / 2), 2)
    + cos(radians(p_lat1)) * cos(radians(p_lat2)) * power(sin(radians(p_lon2 - p_lon1) / 2), 2)
  )));
$$;

create or replace function public.registrar_asistencia_qr(
  p_codigo text,
  p_latitud double precision default null,
  p_longitud double precision default null,
  p_precision_metros integer default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_jornada public.jornadas;
  v_previa public.asistencias;
  v_fila public.asistencias;
  v_tipo text;
  v_estado_validacion text;
  v_duracion integer;
begin
  select j.* into v_jornada
    from public.codigos_qr c
    join public.jornadas j on j.id = c.jornada_id
   where c.codigo_hash = p_codigo and c.revocado_en is null and c.expira_en >= now();
  if v_jornada.id is null then
    raise exception 'ERR_QR_INVALIDO_O_VENCIDO';
  end if;
  if v_yo is null or not exists (
    select 1 from public.integrantes_grupo ig
     where ig.grupo_id = v_jornada.grupo_id and ig.usuario_id = v_yo
       and ig.rol = 'participante' and ig.retirado_en is null
  ) then
    raise exception 'ERR_NO_ELEGIBLE';
  end if;
  if v_jornada.cancelada then
    raise exception 'ERR_JORNADA_CANCELADA';
  end if;
  if v_jornada.modalidad_asistencia <> 'qr' or now() > v_jornada.fin_en then
    raise exception 'ERR_QR_INVALIDO_O_VENCIDO';
  end if;
  if now() < v_jornada.inicio_en then
    raise exception 'ERR_JORNADA_NO_INICIADA';
  end if;
  -- HU11: ubicacion puntual con precision de 50 m o mejor y a 100 m o menos de la referencia.
  if v_jornada.gps_habilitado then
    if p_latitud is null or p_longitud is null or p_precision_metros is null or p_precision_metros > 50 then
      raise exception 'ERR_GPS_SIN_PRECISION';
    end if;
    if v_jornada.ref_latitud is null or v_jornada.ref_longitud is null then
      raise exception 'ERR_NO_ELEGIBLE' using hint = 'La jornada aún no tiene un lugar confirmado. Pide al responsable que lo confirme o que te registre.';
    end if;
    if private.distancia_metros(p_latitud, p_longitud, v_jornada.ref_latitud, v_jornada.ref_longitud) > 100 then
      raise exception 'ERR_GPS_FUERA_DE_RADIO';
    end if;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(v_yo::text, 0));

  select * into v_previa from public.asistencias a
   where a.jornada_id = v_jornada.id and a.participante_id = v_yo;
  v_estado_validacion := case when v_jornada.requiere_validacion then 'pendiente' else 'aprobado' end;

  if not v_jornada.control_horas then
    if v_previa.estado = 'presente' then
      return jsonb_build_object('tipo_marca', 'ya_registrada', 'duplicado', true, 'asistencia', to_jsonb(v_previa));
    end if;
    v_tipo := 'presencia';
  elsif v_previa.estado = 'presente' and v_previa.hora_entrada is not null then
    if v_previa.hora_salida is not null or now() <= v_previa.hora_entrada then
      return jsonb_build_object('tipo_marca', 'completa', 'duplicado', true, 'asistencia', to_jsonb(v_previa));
    end if;
    v_tipo := 'salida';
  else
    v_tipo := 'entrada';
  end if;

  if v_tipo = 'salida' then
    if private.hay_solapamiento(v_yo, v_jornada.id, v_previa.hora_entrada, now()) then
      raise exception 'ERR_SOLAPAMIENTO_HORAS';
    end if;
    v_duracion := floor(extract(epoch from (now() - v_previa.hora_entrada)) / 60);
    update public.asistencias a set
      hora_salida = now(),
      duracion_minutos = v_duracion,
      minutos_reconocidos = v_duracion,
      motivo_ajuste = null,
      estado_validacion = v_estado_validacion,
      validado_por = null,
      actualizado_por = v_yo,
      actualizado_en = now()
    where a.id = v_previa.id
    returning a.* into v_fila;
  else
    if v_tipo = 'entrada' and private.hay_solapamiento(v_yo, v_jornada.id, now(), null) then
      raise exception 'ERR_SOLAPAMIENTO_HORAS';
    end if;
    insert into public.asistencias as a (
      jornada_id, participante_id, estado, origen, hora_entrada, estado_validacion, actualizado_por, actualizado_en
    ) values (
      v_jornada.id, v_yo, 'presente', 'qr', case when v_tipo = 'entrada' then now() end,
      v_estado_validacion, v_yo, now()
    )
    on conflict (jornada_id, participante_id) do update set
      estado = 'presente',
      motivo_ausencia = null,
      origen = 'qr',
      hora_entrada = excluded.hora_entrada,
      estado_validacion = excluded.estado_validacion,
      validado_por = null,
      actualizado_por = excluded.actualizado_por,
      actualizado_en = excluded.actualizado_en
    returning a.* into v_fila;
  end if;

  return jsonb_build_object('tipo_marca', v_tipo, 'duplicado', false, 'asistencia', to_jsonb(v_fila));
end;
$$;
