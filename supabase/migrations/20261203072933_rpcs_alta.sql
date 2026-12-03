-- RPCs de prioridad Alta (docs/database.md, seccion 4): HU03, HU07, HU08, HU09 y HU15.
-- Son SECURITY DEFINER y validan con auth.uid(); solo authenticated puede ejecutarlas.

-- El token del QR es opaco y lo genera la base (HU08a).
alter table public.codigos_qr
  alter column codigo_hash set default replace(gen_random_uuid()::text, '-', '');

-- HU03 ----------------------------------------------------------------
create or replace function public.gestionar_integrante(
  p_grupo_id uuid,
  p_accion text,
  p_correo text default null,
  p_usuario_id uuid default null,
  p_rol text default null,
  p_sucesor_id uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_yo uuid := auth.uid();
  v_objetivo uuid;
  v_rol_actual text;
  v_otros_responsables boolean;
begin
  if v_yo is null then
    raise exception 'ERR_NO_AUTORIZADO';
  end if;

  -- Serializa los cambios del grupo: dos peticiones no pueden dejarlo sin responsables.
  perform 1 from public.grupos g where g.id = p_grupo_id for no key update;

  if p_accion = 'salir' then
    if not private.es_integrante(p_grupo_id) then
      raise exception 'ERR_NO_AUTORIZADO';
    end if;
    v_objetivo := v_yo;
  else
    if not private.es_responsable(p_grupo_id) then
      raise exception 'ERR_NO_AUTORIZADO';
    end if;
    v_objetivo := p_usuario_id;
  end if;

  if p_accion = 'agregar' then
    if p_rol is null or p_rol not in ('responsable', 'participante') then
      raise exception 'ERR_NO_AUTORIZADO';
    end if;
    select u.id into v_objetivo
      from public.usuarios u
     where u.correo = lower(trim(p_correo));
    if v_objetivo is null then
      raise exception 'ERR_USUARIO_NO_ENCONTRADO';
    end if;
    if exists (
      select 1 from public.integrantes_grupo ig
       where ig.grupo_id = p_grupo_id and ig.usuario_id = v_objetivo and ig.retirado_en is null
    ) then
      raise exception 'ERR_YA_ES_INTEGRANTE';
    end if;
    insert into public.integrantes_grupo (grupo_id, usuario_id, rol)
    values (p_grupo_id, v_objetivo, p_rol);
    return;
  end if;

  if p_accion is null or p_accion not in ('cambiar_rol', 'retirar', 'salir') then
    raise exception 'ERR_NO_AUTORIZADO';
  end if;

  select ig.rol into v_rol_actual
    from public.integrantes_grupo ig
   where ig.grupo_id = p_grupo_id and ig.usuario_id = v_objetivo and ig.retirado_en is null;
  if v_rol_actual is null then
    raise exception 'ERR_USUARIO_NO_ENCONTRADO';
  end if;

  if p_accion = 'cambiar_rol' and (p_rol is null or p_rol not in ('responsable', 'participante')) then
    raise exception 'ERR_NO_AUTORIZADO';
  end if;

  v_otros_responsables := exists (
    select 1 from public.integrantes_grupo ig
     where ig.grupo_id = p_grupo_id and ig.usuario_id <> v_objetivo
       and ig.rol = 'responsable' and ig.retirado_en is null
  );

  if v_rol_actual = 'responsable' and not v_otros_responsables
     and (p_accion <> 'cambiar_rol' or p_rol <> 'responsable') then
    if p_accion <> 'salir' then
      raise exception 'ERR_ULTIMO_RESPONSABLE';
    end if;
    update public.integrantes_grupo ig
       set rol = 'responsable'
     where ig.grupo_id = p_grupo_id and ig.usuario_id = p_sucesor_id
       and ig.usuario_id <> v_yo and ig.retirado_en is null;
    if not found then
      raise exception 'ERR_ULTIMO_RESPONSABLE';
    end if;
  end if;

  update public.integrantes_grupo ig
     set rol = case when p_accion = 'cambiar_rol' then p_rol else ig.rol end,
         retirado_en = case when p_accion = 'cambiar_rol' then null else now() end
   where ig.grupo_id = p_grupo_id and ig.usuario_id = v_objetivo and ig.retirado_en is null;
end;
$$;

-- Solapamiento de horas de un participante con otras jornadas no canceladas.
create or replace function private.hay_solapamiento(
  p_participante_id uuid,
  p_jornada_id uuid,
  p_entrada timestamptz,
  p_salida timestamptz
)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
      from public.asistencias a
      join public.jornadas j on j.id = a.jornada_id
     where a.participante_id = p_participante_id
       and a.jornada_id <> p_jornada_id
       and not j.cancelada
       and a.hora_entrada is not null
       and a.hora_salida is not null
       and p_entrada < a.hora_salida
       and coalesce(p_salida, p_entrada + interval '1 second') > a.hora_entrada
  );
$$;

-- HU07 y HU09 -----------------------------------------------------------
create or replace function public.registrar_asistencia_manual(
  p_jornada_id uuid,
  p_participante_id uuid,
  p_estado text,
  p_motivo_ausencia text default null,
  p_hora_entrada timestamptz default null,
  p_hora_salida timestamptz default null,
  p_minutos_reconocidos integer default null,
  p_motivo_ajuste text default null
)
returns public.asistencias
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_jornada public.jornadas;
  v_motivo_ausencia text;
  v_motivo_ajuste text;
  v_duracion integer;
  v_reconocidos integer;
  v_fila public.asistencias;
begin
  select * into v_jornada from public.jornadas j where j.id = p_jornada_id;
  if v_jornada.id is null or not private.es_responsable(v_jornada.grupo_id) then
    raise exception 'ERR_NO_AUTORIZADO';
  end if;
  if v_jornada.cancelada then
    raise exception 'ERR_JORNADA_CANCELADA';
  end if;
  if now() < v_jornada.inicio_en then
    raise exception 'ERR_JORNADA_NO_INICIADA';
  end if;
  if not exists (
    select 1 from public.integrantes_grupo ig
     where ig.grupo_id = v_jornada.grupo_id and ig.usuario_id = p_participante_id
       and ig.rol = 'participante' and ig.retirado_en is null
  ) then
    raise exception 'ERR_NO_ELEGIBLE';
  end if;
  if p_estado is null or p_estado not in ('presente', 'ausente', 'justificada') then
    raise exception 'ERR_NO_ELEGIBLE';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(p_participante_id::text, 0));

  if p_estado = 'justificada' then
    v_motivo_ausencia := nullif(trim(p_motivo_ausencia), '');
    if v_motivo_ausencia is null then
      raise exception 'ERR_MOTIVO_OBLIGATORIO';
    end if;
  end if;

  if p_estado <> 'presente' then
    p_hora_entrada := null;
    p_hora_salida := null;
    p_minutos_reconocidos := null;
  elsif p_hora_entrada is not null or p_hora_salida is not null or p_minutos_reconocidos is not null then
    if not v_jornada.control_horas
       or p_hora_entrada is null
       or p_hora_entrada < v_jornada.inicio_en
       or p_hora_entrada > least(now(), v_jornada.fin_en)
       or (p_hora_salida is not null
           and (p_hora_salida <= p_hora_entrada or p_hora_salida > least(now(), v_jornada.fin_en))) then
      raise exception 'ERR_HORA_INVALIDA';
    end if;
    if private.hay_solapamiento(p_participante_id, p_jornada_id, p_hora_entrada, p_hora_salida) then
      raise exception 'ERR_SOLAPAMIENTO_HORAS';
    end if;
    if p_hora_salida is not null then
      v_duracion := floor(extract(epoch from (p_hora_salida - p_hora_entrada)) / 60);
      v_reconocidos := coalesce(p_minutos_reconocidos, v_duracion);
      if v_reconocidos < 0 or v_reconocidos > v_duracion then
        raise exception 'ERR_HORA_INVALIDA';
      end if;
      if v_reconocidos < v_duracion then
        v_motivo_ajuste := nullif(trim(p_motivo_ajuste), '');
        if v_motivo_ajuste is null then
          raise exception 'ERR_MOTIVO_OBLIGATORIO';
        end if;
      end if;
    elsif p_minutos_reconocidos is not null then
      raise exception 'ERR_HORA_INVALIDA';
    end if;
  end if;

  insert into public.asistencias as a (
    jornada_id, participante_id, estado, motivo_ausencia, origen, hora_entrada, hora_salida,
    duracion_minutos, minutos_reconocidos, motivo_ajuste, estado_validacion, validado_por,
    actualizado_por, actualizado_en
  ) values (
    p_jornada_id, p_participante_id, p_estado, v_motivo_ausencia, 'manual', p_hora_entrada, p_hora_salida,
    v_duracion, v_reconocidos, v_motivo_ajuste,
    case when v_jornada.requiere_validacion then 'pendiente' else 'aprobado' end, null,
    auth.uid(), now()
  )
  on conflict (jornada_id, participante_id) do update set
    estado = excluded.estado,
    motivo_ausencia = excluded.motivo_ausencia,
    hora_entrada = excluded.hora_entrada,
    hora_salida = excluded.hora_salida,
    duracion_minutos = excluded.duracion_minutos,
    minutos_reconocidos = excluded.minutos_reconocidos,
    motivo_ajuste = excluded.motivo_ajuste,
    estado_validacion = excluded.estado_validacion,
    validado_por = null,
    actualizado_por = excluded.actualizado_por,
    actualizado_en = excluded.actualizado_en
  returning a.* into v_fila;

  return v_fila;
end;
$$;

-- HU08 ------------------------------------------------------------------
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
  -- La comprobacion de cercania llega con HU11. Hasta entonces no se acepta sin verificarla.
  if v_jornada.gps_habilitado then
    raise exception 'ERR_NO_ELEGIBLE'
      using hint = 'Esta jornada pide comprobar la cercania, que aun no esta disponible. Pide al responsable que te registre.';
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

-- HU15 ------------------------------------------------------------------
create or replace function public.obtener_reporte_grupo(
  p_grupo_id uuid,
  p_desde date default null,
  p_hasta date default null
)
returns table (
  usuario_id uuid,
  nombre text,
  presentes integer,
  ausentes_sin_motivo integer,
  justificadas integer,
  ausencias_total integer,
  tasa_asistencia numeric,
  minutos_registrados integer,
  minutos_reconocidos integer,
  minutos_pendientes integer,
  motivos_justificadas jsonb
)
language plpgsql
stable
security definer
set search_path = ''
as $$
#variable_conflict use_column
begin
  if not private.es_responsable(p_grupo_id) then
    raise exception 'ERR_NO_AUTORIZADO';
  end if;

  return query
  with registros as (
    select a.*, j.inicio_en
      from public.asistencias a
      join public.jornadas j on j.id = a.jornada_id
     where j.grupo_id = p_grupo_id
       and not j.cancelada
       and (p_desde is null or (j.inicio_en at time zone 'America/El_Salvador')::date >= p_desde)
       and (p_hasta is null or (j.inicio_en at time zone 'America/El_Salvador')::date <= p_hasta)
  ),
  personas as (
    select ig.usuario_id from public.integrantes_grupo ig
     where ig.grupo_id = p_grupo_id and ig.rol = 'participante' and ig.retirado_en is null
    union
    select r.participante_id from registros r
  )
  select
    u.id,
    u.nombre,
    count(*) filter (where r.estado = 'presente')::integer,
    count(*) filter (where r.estado = 'ausente')::integer,
    count(*) filter (where r.estado = 'justificada')::integer,
    count(*) filter (where r.estado in ('ausente', 'justificada'))::integer,
    round(100.0 * count(*) filter (where r.estado = 'presente') / nullif(count(r.id), 0)),
    coalesce(sum(r.duracion_minutos), 0)::integer,
    coalesce(sum(r.minutos_reconocidos) filter (where r.estado_validacion = 'aprobado'), 0)::integer,
    coalesce(sum(r.minutos_reconocidos) filter (where r.estado_validacion = 'pendiente'), 0)::integer,
    coalesce(
      jsonb_agg(jsonb_build_object('fecha', r.inicio_en, 'motivo', r.motivo_ausencia) order by r.inicio_en)
        filter (where r.estado = 'justificada'),
      '[]'::jsonb
    )
  from personas p
  join public.usuarios u on u.id = p.usuario_id
  left join registros r on r.participante_id = u.id
  group by u.id, u.nombre
  order by u.nombre;
end;
$$;

-- Permisos ----------------------------------------------------------------
revoke execute on function private.hay_solapamiento(uuid, uuid, timestamptz, timestamptz) from public, anon, authenticated;
revoke execute on function public.gestionar_integrante(uuid, text, text, uuid, text, uuid) from public, anon;
revoke execute on function public.registrar_asistencia_manual(uuid, uuid, text, text, timestamptz, timestamptz, integer, text) from public, anon;
revoke execute on function public.registrar_asistencia_qr(text, double precision, double precision, integer) from public, anon;
revoke execute on function public.obtener_reporte_grupo(uuid, date, date) from public, anon;
grant execute on function public.gestionar_integrante(uuid, text, text, uuid, text, uuid) to authenticated;
grant execute on function public.registrar_asistencia_manual(uuid, uuid, text, text, timestamptz, timestamptz, integer, text) to authenticated;
grant execute on function public.registrar_asistencia_qr(text, double precision, double precision, integer) to authenticated;
grant execute on function public.obtener_reporte_grupo(uuid, date, date) to authenticated;
