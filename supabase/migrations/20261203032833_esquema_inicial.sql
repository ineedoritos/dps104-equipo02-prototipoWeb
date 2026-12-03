-- =====================================================================
-- SETUP-02 · Esquema inicial (issue #10)
-- Contrato: app-movil/docs/database.md · Decisiones: ADR-002, ADR-006, ADR-007
-- Crea las 10 tablas (Alta + Media), funciones de ayuda, RLS, permisos
-- y los 3 triggers base. Los RPCs, los triggers de notificacion y el
-- bucket de Storage llegan en migraciones nuevas de su propia issue.
-- =====================================================================

-- 1. Zona horaria (ADR-006) ------------------------------------------
alter database postgres set timezone to 'America/El_Salvador';

-- 2. Esquema privado para funciones SECURITY DEFINER -----------------
-- No esta expuesto por la API de datos: nadie puede llamar estas
-- funciones por RPC, solo se usan dentro de politicas y triggers.
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;

-- 3. Tablas de prioridad Alta ---------------------------------------

create table public.usuarios (
  id uuid primary key references auth.users (id) on delete cascade,
  nombre text not null check (length(trim(nombre)) > 0),
  correo text not null unique check (correo = lower(trim(correo))),
  creado_en timestamptz not null default now()
);

create table public.grupos (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (length(trim(nombre)) > 0),
  descripcion text,
  modalidad_asistencia text not null default 'manual'
    check (modalidad_asistencia in ('manual', 'qr')),
  control_horas boolean not null default false,
  gps_habilitado boolean not null default false,
  modo_fotos text not null default 'no_permitidas'
    check (modo_fotos in ('no_permitidas', 'opcionales', 'obligatorias')),
  requiere_validacion boolean not null default false,
  notificaciones_habilitadas boolean not null default false,
  creado_por uuid not null default auth.uid() references public.usuarios (id),
  creado_en timestamptz not null default now(),
  constraint grupos_gps_solo_qr check (not gps_habilitado or modalidad_asistencia = 'qr')
);

create table public.integrantes_grupo (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  rol text not null check (rol in ('responsable', 'participante')),
  unido_en timestamptz not null default now(),
  retirado_en timestamptz
);

-- Sin membresias activas duplicadas en el mismo grupo.
create unique index integrantes_grupo_activo_unico
  on public.integrantes_grupo (grupo_id, usuario_id)
  where retirado_en is null;

create table public.jornadas (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos (id) on delete cascade,
  titulo text not null check (length(trim(titulo)) > 0),
  descripcion text not null check (length(trim(descripcion)) > 0),
  inicio_en timestamptz not null,
  fin_en timestamptz not null,
  cancelada boolean not null default false,
  -- Copia (snapshot) de la configuracion del grupo al crear (ADR-003).
  modalidad_asistencia text not null check (modalidad_asistencia in ('manual', 'qr')),
  control_horas boolean not null,
  gps_habilitado boolean not null default false,
  modo_fotos text not null default 'no_permitidas'
    check (modo_fotos in ('no_permitidas', 'opcionales', 'obligatorias')),
  requiere_validacion boolean not null default false,
  notificaciones_habilitadas boolean not null default false,
  -- Referencia GPS puntual (Media · HU11, spec 06).
  ref_latitud double precision check (ref_latitud between -90 and 90),
  ref_longitud double precision check (ref_longitud between -180 and 180),
  ref_ubicacion_en timestamptz,
  ref_precision_metros integer check (ref_precision_metros >= 0),
  ref_origen text check (ref_origen in ('gps', 'busqueda')),
  ref_direccion text,
  creado_por uuid not null default auth.uid() references public.usuarios (id),
  creado_en timestamptz not null default now(),
  constraint jornadas_fin_despues_de_inicio check (fin_en > inicio_en),
  constraint jornadas_mismo_dia check (
    (inicio_en at time zone 'America/El_Salvador')::date
      = (fin_en at time zone 'America/El_Salvador')::date
  ),
  constraint jornadas_gps_solo_qr check (not gps_habilitado or modalidad_asistencia = 'qr'),
  constraint jornadas_ref_completa check ((ref_latitud is null) = (ref_longitud is null))
);

create table public.codigos_qr (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.jornadas (id) on delete cascade,
  codigo_hash text not null unique check (length(codigo_hash) >= 16),
  expira_en timestamptz not null,
  revocado_en timestamptz,
  generado_por uuid not null default auth.uid() references public.usuarios (id),
  creado_en timestamptz not null default now()
);

create table public.asistencias (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.jornadas (id) on delete cascade,
  participante_id uuid not null references public.usuarios (id) on delete cascade,
  estado text not null check (estado in ('presente', 'ausente', 'justificada')),
  motivo_ausencia text,
  origen text not null check (origen in ('manual', 'qr')),
  hora_entrada timestamptz,
  hora_salida timestamptz,
  duracion_minutos integer check (duracion_minutos >= 0),
  minutos_reconocidos integer,
  motivo_ajuste text,
  estado_validacion text not null default 'aprobado'
    check (estado_validacion in ('aprobado', 'pendiente')),
  validado_por uuid references public.usuarios (id),
  actualizado_por uuid not null references public.usuarios (id),
  actualizado_en timestamptz not null default now(),
  constraint asistencias_unica unique (jornada_id, participante_id),
  constraint asistencias_justificada_con_motivo check (
    estado <> 'justificada' or length(trim(coalesce(motivo_ausencia, ''))) > 0
  ),
  constraint asistencias_ausencia_sin_horas check (
    estado = 'presente' or (
      hora_entrada is null and hora_salida is null and duracion_minutos is null
      and minutos_reconocidos is null and motivo_ajuste is null
    )
  ),
  constraint asistencias_salida_con_entrada check (hora_salida is null or hora_entrada is not null),
  constraint asistencias_salida_despues_de_entrada check (hora_salida is null or hora_salida > hora_entrada),
  constraint asistencias_minutos_en_rango check (
    minutos_reconocidos is null
    or (duracion_minutos is not null and minutos_reconocidos between 0 and duracion_minutos)
  ),
  constraint asistencias_ajuste_con_motivo check (
    minutos_reconocidos is null
    or minutos_reconocidos >= duracion_minutos
    or length(trim(coalesce(motivo_ajuste, ''))) > 0
  ),
  constraint asistencias_sin_autoaprobacion check (validado_por is null or validado_por <> participante_id)
);

-- 4. Tablas de prioridad Media (se crean ya para no migrar destructivamente)

create table public.fotos_jornada (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.jornadas (id) on delete cascade,
  autor_id uuid not null default auth.uid() references public.usuarios (id) on delete cascade,
  ruta_storage text not null unique,
  origen text not null default 'camara' check (origen in ('camara', 'galeria')),
  retirada_en timestamptz,
  retirada_por uuid references public.usuarios (id),
  creado_en timestamptz not null default now(),
  constraint fotos_retiro_completo check ((retirada_en is null) = (retirada_por is null))
);

create table public.solicitudes_revision (
  id uuid primary key default gen_random_uuid(),
  jornada_id uuid not null references public.jornadas (id) on delete cascade,
  participante_id uuid not null default auth.uid() references public.usuarios (id) on delete cascade,
  motivo_solicitud text not null check (length(trim(motivo_solicitud)) > 0),
  estado text not null default 'pendiente' check (estado in ('pendiente', 'resuelta', 'rechazada')),
  motivo_resolucion text,
  resuelta_por uuid references public.usuarios (id),
  creado_en timestamptz not null default now(),
  resuelta_en timestamptz,
  constraint solicitudes_resolucion_con_motivo check (
    estado = 'pendiente' or length(trim(coalesce(motivo_resolucion, ''))) > 0
  )
);

create unique index solicitudes_revision_pendiente_unica
  on public.solicitudes_revision (jornada_id, participante_id)
  where estado = 'pendiente';

create table public.notificaciones (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null references public.usuarios (id) on delete cascade,
  jornada_id uuid references public.jornadas (id) on delete cascade,
  tipo_evento text not null
    check (tipo_evento in ('asistencia_modificada', 'horas_actualizadas', 'solicitud_revision')),
  clave_unica text not null unique,
  titulo text not null,
  mensaje text not null,
  leida boolean not null default false,
  creado_en timestamptz not null default now()
);

create table public.tokens_push (
  id uuid primary key default gen_random_uuid(),
  usuario_id uuid not null default auth.uid() references public.usuarios (id) on delete cascade,
  expo_push_token text not null unique,
  plataforma text not null check (plataforma in ('android', 'ios')),
  activo boolean not null default true,
  actualizado_en timestamptz not null default now()
);

-- 5. Indices de llaves foraneas y de las consultas de RLS ------------
create index integrantes_grupo_usuario_activo_idx on public.integrantes_grupo (usuario_id) where retirado_en is null;
create index integrantes_grupo_usuario_idx on public.integrantes_grupo (usuario_id);
create index grupos_creado_por_idx on public.grupos (creado_por);
create index jornadas_grupo_inicio_idx on public.jornadas (grupo_id, inicio_en);
create index jornadas_creado_por_idx on public.jornadas (creado_por);
create index codigos_qr_jornada_idx on public.codigos_qr (jornada_id);
create index codigos_qr_generado_por_idx on public.codigos_qr (generado_por);
create index asistencias_participante_idx on public.asistencias (participante_id);
create index asistencias_validado_por_idx on public.asistencias (validado_por);
create index asistencias_actualizado_por_idx on public.asistencias (actualizado_por);
create index fotos_jornada_jornada_idx on public.fotos_jornada (jornada_id);
create index fotos_jornada_autor_idx on public.fotos_jornada (autor_id);
create index fotos_jornada_retirada_por_idx on public.fotos_jornada (retirada_por);
create index solicitudes_revision_jornada_idx on public.solicitudes_revision (jornada_id);
create index solicitudes_revision_participante_idx on public.solicitudes_revision (participante_id);
create index solicitudes_revision_resuelta_por_idx on public.solicitudes_revision (resuelta_por);
create index notificaciones_usuario_fecha_idx on public.notificaciones (usuario_id, creado_en desc);
create index notificaciones_jornada_idx on public.notificaciones (jornada_id);
create index tokens_push_usuario_idx on public.tokens_push (usuario_id);

-- 6. Funciones de ayuda para RLS (private, SECURITY DEFINER) ---------
-- Evitan la recursion de politicas sobre integrantes_grupo y asistencias.
-- Todas comparan contra auth.uid(), nunca contra un usuario recibido.

create or replace function private.es_integrante(p_grupo_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.integrantes_grupo ig
    where ig.grupo_id = p_grupo_id
      and ig.usuario_id = (select auth.uid())
      and ig.retirado_en is null
  );
$$;

create or replace function private.es_responsable(p_grupo_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.integrantes_grupo ig
    where ig.grupo_id = p_grupo_id
      and ig.usuario_id = (select auth.uid())
      and ig.retirado_en is null
      and ig.rol = 'responsable'
  );
$$;

create or replace function private.es_participante(p_grupo_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.integrantes_grupo ig
    where ig.grupo_id = p_grupo_id
      and ig.usuario_id = (select auth.uid())
      and ig.retirado_en is null
      and ig.rol = 'participante'
  );
$$;

-- Grupo al que pertenece una jornada (para politicas de tablas hijas).
create or replace function private.grupo_de_jornada(p_jornada_id uuid)
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select j.grupo_id from public.jornadas j where j.id = p_jornada_id;
$$;

-- Comparte algun grupo activo con el usuario (ver nombres de integrantes).
create or replace function private.comparte_grupo(p_usuario_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.integrantes_grupo mio
    join public.integrantes_grupo otro on otro.grupo_id = mio.grupo_id
    where mio.usuario_id = (select auth.uid())
      and mio.retirado_en is null
      and otro.usuario_id = p_usuario_id
  );
$$;

-- Historial (HU14): el usuario conserva acceso de lectura a grupos y
-- jornadas donde tiene asistencias, aunque haya salido del grupo.
create or replace function private.tiene_asistencia_en_grupo(p_grupo_id uuid)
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
    where j.grupo_id = p_grupo_id
      and a.participante_id = (select auth.uid())
  );
$$;

create or replace function private.tiene_asistencia_en_jornada(p_jornada_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.asistencias a
    where a.jornada_id = p_jornada_id
      and a.participante_id = (select auth.uid())
  );
$$;

-- Fotos (HU10 CA01): jornada en curso, no cancelada y con fotos permitidas.
create or replace function private.jornada_admite_fotos(p_jornada_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.jornadas j
    where j.id = p_jornada_id
      and not j.cancelada
      and j.modo_fotos <> 'no_permitidas'
      and now() between j.inicio_en and j.fin_en
  );
$$;

create or replace function private.jornada_cancelada(p_jornada_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select j.cancelada from public.jornadas j where j.id = p_jornada_id), true);
$$;

revoke execute on all functions in schema private from public, anon;
grant execute on all functions in schema private to authenticated;

-- 7. Triggers base ----------------------------------------------------

-- 7.1 auth.users -> public.usuarios (HU01). El nombre viene del registro
-- (user_metadata.nombre); solo se usa para mostrar, nunca para autorizar.
create or replace function private.crear_usuario_desde_auth()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.usuarios (id, nombre, correo)
  values (
    new.id,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), split_part(new.email, '@', 1)),
    lower(trim(new.email))
  );
  return new;
end;
$$;

create trigger crear_usuario_desde_auth
  after insert on auth.users
  for each row execute function private.crear_usuario_desde_auth();

-- 7.2 El creador del grupo queda como responsable (HU02 CA01).
create or replace function private.agregar_creador_como_responsable()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.integrantes_grupo (grupo_id, usuario_id, rol)
  values (new.id, new.creado_por, 'responsable');
  return new;
end;
$$;

create trigger agregar_creador_como_responsable
  after insert on public.grupos
  for each row execute function private.agregar_creador_como_responsable();

-- 7.3 Horario fijo si ya hay asistencias o fotos (HU05 CA03).
create or replace function private.bloquear_horario_con_registros()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (new.inicio_en, new.fin_en) is distinct from (old.inicio_en, old.fin_en)
     and (
       exists (select 1 from public.asistencias a where a.jornada_id = old.id)
       or exists (select 1 from public.fotos_jornada f where f.jornada_id = old.id)
     ) then
    raise exception 'ERR_HORARIO_BLOQUEADO'
      using hint = 'La jornada ya tiene registros: solo puedes cambiar el titulo y la descripcion.';
  end if;
  return new;
end;
$$;

create trigger bloquear_horario_con_registros
  before update on public.jornadas
  for each row execute function private.bloquear_horario_con_registros();

revoke execute on function private.crear_usuario_desde_auth() from public, anon, authenticated;
revoke execute on function private.agregar_creador_como_responsable() from public, anon, authenticated;
revoke execute on function private.bloquear_horario_con_registros() from public, anon, authenticated;

-- 8. RLS ---------------------------------------------------------------
alter table public.usuarios enable row level security;
alter table public.grupos enable row level security;
alter table public.integrantes_grupo enable row level security;
alter table public.jornadas enable row level security;
alter table public.codigos_qr enable row level security;
alter table public.asistencias enable row level security;
alter table public.fotos_jornada enable row level security;
alter table public.solicitudes_revision enable row level security;
alter table public.notificaciones enable row level security;
alter table public.tokens_push enable row level security;

-- usuarios
create policy usuarios_leer on public.usuarios for select to authenticated
  using (id = (select auth.uid()) or private.comparte_grupo(id));
create policy usuarios_editar_propio on public.usuarios for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

-- grupos (el creador puede leer su grupo recien creado: el trigger que
-- lo agrega como integrante corre despues del RETURNING del INSERT)
create policy grupos_leer on public.grupos for select to authenticated
  using (
    creado_por = (select auth.uid())
    or private.es_integrante(id)
    or private.tiene_asistencia_en_grupo(id)
  );
create policy grupos_crear on public.grupos for insert to authenticated
  with check (creado_por = (select auth.uid()));
create policy grupos_configurar on public.grupos for update to authenticated
  using (private.es_responsable(id))
  with check (private.es_responsable(id));

-- integrantes_grupo (escritura solo por RPC gestionar_integrante y trigger)
create policy integrantes_leer on public.integrantes_grupo for select to authenticated
  using (usuario_id = (select auth.uid()) or private.es_integrante(grupo_id));

-- jornadas
create policy jornadas_leer on public.jornadas for select to authenticated
  using (private.es_integrante(grupo_id) or private.tiene_asistencia_en_jornada(id));
create policy jornadas_crear on public.jornadas for insert to authenticated
  with check (private.es_responsable(grupo_id) and creado_por = (select auth.uid()));
create policy jornadas_editar on public.jornadas for update to authenticated
  using (private.es_responsable(grupo_id))
  with check (private.es_responsable(grupo_id));

-- codigos_qr (solo responsables del grupo de la jornada)
create policy codigos_qr_leer on public.codigos_qr for select to authenticated
  using (private.es_responsable(private.grupo_de_jornada(jornada_id)));
create policy codigos_qr_crear on public.codigos_qr for insert to authenticated
  with check (
    private.es_responsable(private.grupo_de_jornada(jornada_id))
    and generado_por = (select auth.uid())
  );
create policy codigos_qr_revocar on public.codigos_qr for update to authenticated
  using (private.es_responsable(private.grupo_de_jornada(jornada_id)))
  with check (private.es_responsable(private.grupo_de_jornada(jornada_id)));

-- asistencias (escritura solo por RPCs registrar_asistencia_*)
create policy asistencias_leer on public.asistencias for select to authenticated
  using (
    participante_id = (select auth.uid())
    or private.es_responsable(private.grupo_de_jornada(jornada_id))
  );

-- fotos_jornada (Media). Nota: retirar una foto propia siendo participante
-- deja la fila fuera de la politica de lectura; el servicio no debe pedir
-- la fila de vuelta (sin RETURNING / .select()) al retirar.
create policy fotos_leer on public.fotos_jornada for select to authenticated
  using (
    private.es_integrante(private.grupo_de_jornada(jornada_id))
    and (retirada_en is null or private.es_responsable(private.grupo_de_jornada(jornada_id)))
  );
create policy fotos_subir on public.fotos_jornada for insert to authenticated
  with check (
    autor_id = (select auth.uid())
    and private.es_integrante(private.grupo_de_jornada(jornada_id))
    and private.jornada_admite_fotos(jornada_id)
  );
create policy fotos_retirar on public.fotos_jornada for update to authenticated
  using (
    not private.jornada_cancelada(jornada_id)
    and (
      autor_id = (select auth.uid())
      or private.es_responsable(private.grupo_de_jornada(jornada_id))
    )
  )
  with check (
    not private.jornada_cancelada(jornada_id)
    and (retirada_por is null or retirada_por = (select auth.uid()))
    and (
      autor_id = (select auth.uid())
      or private.es_responsable(private.grupo_de_jornada(jornada_id))
    )
  );

-- solicitudes_revision (Media)
create policy solicitudes_leer on public.solicitudes_revision for select to authenticated
  using (
    participante_id = (select auth.uid())
    or private.es_responsable(private.grupo_de_jornada(jornada_id))
  );
create policy solicitudes_crear on public.solicitudes_revision for insert to authenticated
  with check (
    participante_id = (select auth.uid())
    and estado = 'pendiente'
    and private.es_participante(private.grupo_de_jornada(jornada_id))
    and not private.jornada_cancelada(jornada_id)
  );
create policy solicitudes_resolver on public.solicitudes_revision for update to authenticated
  using (private.es_responsable(private.grupo_de_jornada(jornada_id)))
  with check (
    private.es_responsable(private.grupo_de_jornada(jornada_id))
    and resuelta_por = (select auth.uid())
  );

-- notificaciones (Media; las inserta el servidor por trigger)
create policy notificaciones_leer on public.notificaciones for select to authenticated
  using (usuario_id = (select auth.uid()));
create policy notificaciones_marcar_leida on public.notificaciones for update to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

-- tokens_push (Media)
create policy tokens_push_propios on public.tokens_push for all to authenticated
  using (usuario_id = (select auth.uid()))
  with check (usuario_id = (select auth.uid()));

-- 9. Permisos de tabla (defensa en profundidad, ademas de RLS) ---------
-- Por defecto Supabase da todo a anon y authenticated. Aqui se deja a
-- anon sin acceso y a authenticated solo con lo que usa la app.
-- Las migraciones siguientes deben declarar sus propios GRANT.
revoke all on all tables in schema public from anon, authenticated;

grant select on public.usuarios to authenticated;
grant update (nombre) on public.usuarios to authenticated;

grant select, insert on public.grupos to authenticated;
grant update (
  nombre, descripcion, modalidad_asistencia, control_horas, gps_habilitado,
  modo_fotos, requiere_validacion, notificaciones_habilitadas
) on public.grupos to authenticated;

grant select on public.integrantes_grupo to authenticated;

grant select, insert on public.jornadas to authenticated;
grant update (
  titulo, descripcion, inicio_en, fin_en, cancelada,
  ref_latitud, ref_longitud, ref_ubicacion_en, ref_precision_metros, ref_origen, ref_direccion
) on public.jornadas to authenticated;

grant select, insert on public.codigos_qr to authenticated;
grant update (revocado_en) on public.codigos_qr to authenticated;

grant select on public.asistencias to authenticated;

grant select, insert on public.fotos_jornada to authenticated;
grant update (retirada_en, retirada_por) on public.fotos_jornada to authenticated;

grant select, insert on public.solicitudes_revision to authenticated;
grant update (estado, motivo_resolucion, resuelta_por, resuelta_en) on public.solicitudes_revision to authenticated;

grant select on public.notificaciones to authenticated;
grant update (leida) on public.notificaciones to authenticated;

grant select, insert, update, delete on public.tokens_push to authenticated;
