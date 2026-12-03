-- =====================================================================
-- Datos demo (SETUP-02). GENERADO por supabase/generar_seed.py a partir de
-- app-movil/data/*.json. No editar a mano: cambia el JSON y vuelve a generar.
--
-- Requisito: crear antes en Supabase Auth (Add user, auto confirm) estas cuentas:
--   carlos@ejemplo.com  (Carlos González)
--   maria@ejemplo.com  (María López)
--   diego@ejemplo.com  (Diego Ramírez)
--   sofia@ejemplo.com  (Sofía Martínez)
--   andres@ejemplo.com  (Andrés Castro)
-- Ejecutar en el SQL Editor (rol postgres). Se puede repetir sin duplicar.
-- =====================================================================

create temp table seed_usuarios (mock_id text primary key, correo text not null, nombre text not null, id uuid);
insert into seed_usuarios (mock_id, correo, nombre) values
  ('usr-01', 'carlos@ejemplo.com', 'Carlos González'),
  ('usr-02', 'maria@ejemplo.com', 'María López'),
  ('usr-03', 'diego@ejemplo.com', 'Diego Ramírez'),
  ('usr-04', 'sofia@ejemplo.com', 'Sofía Martínez'),
  ('usr-05', 'andres@ejemplo.com', 'Andrés Castro');

update seed_usuarios s set id = u.id from public.usuarios u where u.correo = lower(s.correo);

do $$
begin
  if exists (select 1 from seed_usuarios where id is null) then
    raise exception 'Faltan cuentas demo en Supabase Auth: %',
      (select string_agg(correo, ', ') from seed_usuarios where id is null);
  end if;
end $$;

-- Nombres visibles iguales al mock.
update public.usuarios u set nombre = s.nombre from seed_usuarios s where u.id = s.id;

insert into public.grupos (id, nombre, descripcion, modalidad_asistencia, control_horas, gps_habilitado, modo_fotos, requiere_validacion, notificaciones_habilitadas, creado_por, creado_en) values
  ('5f4359db-047c-57f9-b8c8-47e83cec4565', 'Banco de Alimentos', 'Entrega semanal de paquetes alimentarios en zona norte.', 'qr', true, false, 'opcionales', false, false, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-02T08:00:00-06:00'),
  ('dfdfebb7-df89-5447-b6f4-9575b28fad52', 'Fútbol Comunitario', 'Entrenamientos y partidos amistosos de los sábados.', 'manual', false, false, 'no_permitidas', false, false, (select id from seed_usuarios where mock_id = 'usr-02'), '2026-11-04T11:00:00-06:00'),
  ('682e4bb3-d6c4-5a75-91cb-f63563bbb414', 'Voluntariado Parroquial', 'Apoyo logístico en jornadas comunitarias y refuerzo escolar.', 'manual', true, false, 'no_permitidas', false, false, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-06T09:00:00-06:00')
on conflict (id) do nothing;

-- El trigger ya agrego a cada creador como responsable; las filas repetidas se omiten.
insert into public.integrantes_grupo (id, grupo_id, usuario_id, rol, unido_en, retirado_en) values
  ('6e2849c0-b800-5212-a212-e270ecbbdeb8', '5f4359db-047c-57f9-b8c8-47e83cec4565', (select id from seed_usuarios where mock_id = 'usr-01'), 'responsable', '2026-11-02T08:00:00-06:00', null),
  ('6f92f703-bc96-592e-8c72-83e353bc9ae5', '5f4359db-047c-57f9-b8c8-47e83cec4565', (select id from seed_usuarios where mock_id = 'usr-02'), 'participante', '2026-11-02T08:30:00-06:00', null),
  ('64b213b5-8ee5-54d6-95b0-312ee9fd320c', '5f4359db-047c-57f9-b8c8-47e83cec4565', (select id from seed_usuarios where mock_id = 'usr-03'), 'participante', '2026-11-03T09:00:00-06:00', null),
  ('7308cec5-e8df-58f6-9c04-bc0251c2e0b9', '5f4359db-047c-57f9-b8c8-47e83cec4565', (select id from seed_usuarios where mock_id = 'usr-04'), 'participante', '2026-11-03T10:00:00-06:00', '2026-11-15T18:00:00-06:00'),
  ('4b2c1967-0301-5f52-b8f2-76b04cc59521', 'dfdfebb7-df89-5447-b6f4-9575b28fad52', (select id from seed_usuarios where mock_id = 'usr-02'), 'responsable', '2026-11-04T11:00:00-06:00', null),
  ('8b3b2418-2dc8-5923-b78e-c8928b2da259', 'dfdfebb7-df89-5447-b6f4-9575b28fad52', (select id from seed_usuarios where mock_id = 'usr-01'), 'participante', '2026-11-04T11:30:00-06:00', null),
  ('c01b3e66-cf04-5a34-bb15-5c0bf0e04d05', 'dfdfebb7-df89-5447-b6f4-9575b28fad52', (select id from seed_usuarios where mock_id = 'usr-04'), 'participante', '2026-11-05T12:00:00-06:00', null),
  ('3c32b46d-2146-5799-8d9c-456bfd8102ec', '682e4bb3-d6c4-5a75-91cb-f63563bbb414', (select id from seed_usuarios where mock_id = 'usr-01'), 'responsable', '2026-11-06T09:00:00-06:00', null),
  ('f2d1b497-5140-51b1-b50e-848bcf65f6db', '682e4bb3-d6c4-5a75-91cb-f63563bbb414', (select id from seed_usuarios where mock_id = 'usr-03'), 'responsable', '2026-11-06T09:15:00-06:00', null)
on conflict  do nothing;

update public.integrantes_grupo ig set unido_en = g.creado_en
from public.grupos g where ig.grupo_id = g.id and ig.usuario_id = g.creado_por
  and g.id in ('5f4359db-047c-57f9-b8c8-47e83cec4565', 'dfdfebb7-df89-5447-b6f4-9575b28fad52', '682e4bb3-d6c4-5a75-91cb-f63563bbb414');

insert into public.jornadas (id, grupo_id, titulo, descripcion, inicio_en, fin_en, cancelada, modalidad_asistencia, control_horas, gps_habilitado, modo_fotos, requiere_validacion, notificaciones_habilitadas, ref_latitud, ref_longitud, ref_ubicacion_en, ref_precision_metros, ref_origen, ref_direccion, creado_por, creado_en) values
  ('a42cabca-6cf9-5769-96e9-f29fa030ad91', '5f4359db-047c-57f9-b8c8-47e83cec4565', 'Clasificación de víveres', 'Recepción y armado de canastas básicas para familias de la comunidad.', '2026-11-25T19:00:00-06:00', '2026-11-25T23:00:00-06:00', false, 'qr', true, false, 'opcionales', false, false, null, null, null, null, null, null, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-20T09:00:00-06:00'),
  ('57673253-4698-5e5c-86b7-87efc00f71f2', '5f4359db-047c-57f9-b8c8-47e83cec4565', 'Ruta de entrega sector B', 'Distribución puerta a puerta en el sector B con equipo de apoyo.', '2026-11-28T08:00:00-06:00', '2026-11-28T12:00:00-06:00', false, 'qr', true, true, 'no_permitidas', false, false, 13.7013, -89.2244, '2026-11-21T10:00:00-06:00', 12, 'gps', 'San Salvador', (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-21T10:00:00-06:00'),
  ('98fa08f0-57f7-51f9-85e1-fb7fe5c2b01b', '5f4359db-047c-57f9-b8c8-47e83cec4565', 'Inventario de bodega', 'Conteo mensual de granos básicos y productos no perecederos.', '2026-11-18T09:00:00-06:00', '2026-11-18T12:30:00-06:00', false, 'qr', true, false, 'obligatorias', false, false, null, null, null, null, null, null, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-15T14:00:00-06:00'),
  ('48f32bb0-1b52-57c3-9c4e-3ec890c509da', '5f4359db-047c-57f9-b8c8-47e83cec4565', 'Jornada extraordinaria por lluvia', 'Reprogramada por condiciones climáticas en la zona.', '2026-11-22T14:00:00-06:00', '2026-11-22T17:00:00-06:00', true, 'qr', true, false, 'no_permitidas', false, false, null, null, null, null, null, null, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-19T08:00:00-06:00'),
  ('f698707a-f549-525b-8bcc-ba8d490e906c', 'dfdfebb7-df89-5447-b6f4-9575b28fad52', 'Entrenamiento táctico', 'Práctica semanal en cancha principal.', '2026-11-25T18:00:00-06:00', '2026-11-25T22:00:00-06:00', false, 'manual', false, false, 'no_permitidas', false, false, null, null, null, null, null, null, (select id from seed_usuarios where mock_id = 'usr-02'), '2026-11-20T12:00:00-06:00'),
  ('6c479f74-467d-5a43-830f-4170654809a0', '682e4bb3-d6c4-5a75-91cb-f63563bbb414', 'Refuerzo escolar de matemáticas', 'Acompañamiento a estudiantes de primaria.', '2026-11-29T09:00:00-06:00', '2026-11-29T11:30:00-06:00', false, 'manual', true, false, 'no_permitidas', false, false, null, null, null, null, null, null, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-22T15:00:00-06:00'),
  ('44775642-fb75-56b4-8aa4-81af1ce44d00', '5f4359db-047c-57f9-b8c8-47e83cec4565', 'Jornada de entrega con validación', 'Entrega vespertina con registro horario y aprobación previa.', '2026-11-26T08:00:00-06:00', '2026-11-26T18:00:00-06:00', false, 'manual', true, false, 'no_permitidas', true, false, null, null, null, null, null, null, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-25T16:00:00-06:00'),
  ('015572e7-a4c3-5170-8d62-3c0864b35fcd', 'dfdfebb7-df89-5447-b6f4-9575b28fad52', 'Clínica deportiva validada', 'Sesión práctica con validación previa de asistencia.', '2026-11-24T15:00:00-06:00', '2026-11-24T17:30:00-06:00', false, 'manual', false, false, 'no_permitidas', true, false, null, null, null, null, null, null, (select id from seed_usuarios where mock_id = 'usr-02'), '2026-11-23T12:00:00-06:00')
on conflict (id) do nothing;

insert into public.asistencias (id, jornada_id, participante_id, estado, motivo_ausencia, origen, hora_entrada, hora_salida, duracion_minutos, minutos_reconocidos, motivo_ajuste, estado_validacion, validado_por, actualizado_por, actualizado_en) values
  ('14857f80-2636-53b9-aaaa-65871a6eac2b', 'a42cabca-6cf9-5769-96e9-f29fa030ad91', (select id from seed_usuarios where mock_id = 'usr-02'), 'presente', null, 'qr', '2026-11-25T19:05:00-06:00', '2026-11-25T21:15:00-06:00', 130, 130, null, 'aprobado', (select id from seed_usuarios where mock_id = 'usr-01'), (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-25T21:15:00-06:00'),
  ('84f79c22-8240-54fa-973e-7bfb8d53b053', '98fa08f0-57f7-51f9-85e1-fb7fe5c2b01b', (select id from seed_usuarios where mock_id = 'usr-02'), 'presente', null, 'qr', '2026-11-18T09:04:00-06:00', '2026-11-18T12:24:00-06:00', 200, 180, 'Llegó tarde al conteo inicial y se retiró unos minutos antes.', 'aprobado', (select id from seed_usuarios where mock_id = 'usr-01'), (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-18T12:35:00-06:00'),
  ('a47c22fa-de4c-5dc1-9fa3-0185c58ea2d2', '98fa08f0-57f7-51f9-85e1-fb7fe5c2b01b', (select id from seed_usuarios where mock_id = 'usr-03'), 'justificada', 'Consulta médica programada en la mañana.', 'manual', null, null, null, null, null, 'aprobado', (select id from seed_usuarios where mock_id = 'usr-01'), (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-18T12:40:00-06:00'),
  ('6214a53e-1808-56fb-a52c-f6b3525d37f7', '48f32bb0-1b52-57c3-9c4e-3ec890c509da', (select id from seed_usuarios where mock_id = 'usr-02'), 'ausente', null, 'manual', null, null, null, null, null, 'aprobado', (select id from seed_usuarios where mock_id = 'usr-01'), (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-22T17:05:00-06:00'),
  ('7fc883c9-c684-547e-8c65-271b70758a11', 'f698707a-f549-525b-8bcc-ba8d490e906c', (select id from seed_usuarios where mock_id = 'usr-01'), 'presente', null, 'manual', null, null, null, null, null, 'aprobado', (select id from seed_usuarios where mock_id = 'usr-02'), (select id from seed_usuarios where mock_id = 'usr-02'), '2026-11-25T18:10:00-06:00'),
  ('0974314c-3b06-5379-bb98-aa4b4ca7612f', 'f698707a-f549-525b-8bcc-ba8d490e906c', (select id from seed_usuarios where mock_id = 'usr-04'), 'ausente', null, 'manual', null, null, null, null, null, 'aprobado', (select id from seed_usuarios where mock_id = 'usr-02'), (select id from seed_usuarios where mock_id = 'usr-02'), '2026-11-25T18:10:00-06:00'),
  ('693cc01c-710d-57f8-ad3e-7c02b9f5fece', '44775642-fb75-56b4-8aa4-81af1ce44d00', (select id from seed_usuarios where mock_id = 'usr-02'), 'presente', null, 'manual', '2026-11-26T08:05:00-06:00', '2026-11-26T11:45:00-06:00', 220, 220, null, 'pendiente', null, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-26T11:50:00-06:00'),
  ('5e959d49-bb38-56ca-a21b-63b33cc90399', '44775642-fb75-56b4-8aa4-81af1ce44d00', (select id from seed_usuarios where mock_id = 'usr-03'), 'presente', null, 'manual', '2026-11-26T08:15:00-06:00', null, null, null, null, 'pendiente', null, (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-26T08:20:00-06:00'),
  ('66d0ae5c-dfd3-56a3-9954-2ce8bcc01384', '015572e7-a4c3-5170-8d62-3c0864b35fcd', (select id from seed_usuarios where mock_id = 'usr-04'), 'presente', null, 'manual', null, null, null, null, null, 'aprobado', (select id from seed_usuarios where mock_id = 'usr-02'), (select id from seed_usuarios where mock_id = 'usr-02'), '2026-11-24T17:35:00-06:00'),
  ('3fac9a2d-f34b-5259-b9d1-f205826b99b2', '015572e7-a4c3-5170-8d62-3c0864b35fcd', (select id from seed_usuarios where mock_id = 'usr-01'), 'presente', null, 'manual', null, null, null, null, null, 'pendiente', null, (select id from seed_usuarios where mock_id = 'usr-02'), '2026-11-24T17:40:00-06:00')
on conflict (id) do nothing;

insert into public.solicitudes_revision (id, jornada_id, participante_id, motivo_solicitud, estado, motivo_resolucion, resuelta_por, creado_en, resuelta_en) values
  ('3789ac51-364d-56b8-8400-3f217f33cc4d', 'a42cabca-6cf9-5769-96e9-f29fa030ad91', (select id from seed_usuarios where mock_id = 'usr-03'), 'Estuve en la clasificación de víveres desde las 19:15 y no aparezco en la lista.', 'pendiente', null, null, '2026-11-26T17:40:00-06:00', null),
  ('a2e576fb-cc71-5153-a680-24512ee47fbd', '98fa08f0-57f7-51f9-85e1-fb7fe5c2b01b', (select id from seed_usuarios where mock_id = 'usr-02'), 'Me retiré unos minutos antes del cierre; solicito confirmar mis minutos reconocidos.', 'resuelta', 'Revisamos la bitácora del inventario y confirmamos 180 minutos reconocidos.', (select id from seed_usuarios where mock_id = 'usr-01'), '2026-11-18T14:10:00-06:00', '2026-11-18T16:20:00-06:00'),
  ('00ebcf0e-b193-58c6-939b-7f891647e302', 'f698707a-f549-525b-8bcc-ba8d490e906c', (select id from seed_usuarios where mock_id = 'usr-04'), 'Creo que sí asistí al entrenamiento de ese día aunque llegué tarde.', 'rechazada', 'No encontramos registro de llegada ni confirmación con el cuerpo técnico.', (select id from seed_usuarios where mock_id = 'usr-02'), '2026-11-25T22:30:00-06:00', '2026-11-26T09:15:00-06:00'),
  ('684df6ad-8163-539f-be6a-797039248748', 'f698707a-f549-525b-8bcc-ba8d490e906c', (select id from seed_usuarios where mock_id = 'usr-01'), 'Solicito validar que mi asistencia quedó registrada para el reporte semanal.', 'pendiente', null, null, '2026-11-26T15:00:00-06:00', null)
on conflict (id) do nothing;

insert into public.notificaciones (id, usuario_id, jornada_id, tipo_evento, clave_unica, titulo, mensaje, leida, creado_en) values
  ('cd222d28-9a00-5dbf-8f43-92310aa9a07c', (select id from seed_usuarios where mock_id = 'usr-02'), '98fa08f0-57f7-51f9-85e1-fb7fe5c2b01b', 'horas_actualizadas', 'horas_actualizadas:asi-02:2026-11-18T12:35:00-06:00', 'Horas actualizadas', 'Se ajustaron tus horas en Inventario de bodega (3 h reconocidas).', false, '2026-11-26T18:30:00-06:00'),
  ('ac051983-6c22-5776-b2fe-3c0bfec6e1a4', (select id from seed_usuarios where mock_id = 'usr-02'), 'f698707a-f549-525b-8bcc-ba8d490e906c', 'solicitud_revision', 'solicitud_revision:seed-jor-05-usr-04', 'Nueva solicitud de revisión', 'Sofía Martínez pidió revisar su asistencia en Entrenamiento táctico.', false, '2026-11-26T16:15:00-06:00'),
  ('ad0370ed-22bb-5d44-892d-c42af70fd2fb', (select id from seed_usuarios where mock_id = 'usr-02'), 'a42cabca-6cf9-5769-96e9-f29fa030ad91', 'asistencia_modificada', 'asistencia_modificada:asi-01:2026-11-25T21:15:00-06:00', 'Asistencia actualizada', 'Tu registro en Clasificación de víveres quedó marcado como presente.', false, '2026-11-25T21:20:00-06:00'),
  ('84dbf97d-46ca-56f2-b2ac-241eaadb884a', (select id from seed_usuarios where mock_id = 'usr-02'), '98fa08f0-57f7-51f9-85e1-fb7fe5c2b01b', 'asistencia_modificada', 'asistencia_modificada:asi-02:2026-11-18T12:30:00-06:00', 'Asistencia confirmada', 'Se registró tu participación en Inventario de bodega.', true, '2026-11-24T10:00:00-06:00'),
  ('9ace2655-5466-5a07-8486-24e1a5c531d1', (select id from seed_usuarios where mock_id = 'usr-01'), 'a42cabca-6cf9-5769-96e9-f29fa030ad91', 'solicitud_revision', 'solicitud_revision:seed-jor-01-usr-03', 'Nueva solicitud de revisión', 'Diego Ramírez pidió revisar su registro en Clasificación de víveres.', false, '2026-11-26T17:40:00-06:00'),
  ('149396b5-dabf-5181-8759-f555714b716e', (select id from seed_usuarios where mock_id = 'usr-01'), 'f698707a-f549-525b-8bcc-ba8d490e906c', 'asistencia_modificada', 'asistencia_modificada:asi-05:2026-11-25T18:10:00-06:00', 'Asistencia registrada', 'Quedaste marcado como presente en Entrenamiento táctico.', true, '2026-11-25T18:12:00-06:00'),
  ('9fd5f1be-b2ac-5765-8bf9-da26edfc15dd', (select id from seed_usuarios where mock_id = 'usr-03'), '98fa08f0-57f7-51f9-85e1-fb7fe5c2b01b', 'asistencia_modificada', 'asistencia_modificada:asi-03:2026-11-18T12:40:00-06:00', 'Ausencia justificada', 'Se registró tu ausencia justificada en Inventario de bodega.', false, '2026-11-25T09:15:00-06:00'),
  ('352a893c-174f-54d6-9c68-9ff84a2c8d9c', (select id from seed_usuarios where mock_id = 'usr-04'), 'f698707a-f549-525b-8bcc-ba8d490e906c', 'asistencia_modificada', 'asistencia_modificada:asi-06:2026-11-25T18:10:00-06:00', 'Asistencia registrada', 'Se actualizó tu estado a ausente en Entrenamiento táctico.', false, '2026-11-25T18:15:00-06:00')
on conflict (id) do nothing;

drop table seed_usuarios;
