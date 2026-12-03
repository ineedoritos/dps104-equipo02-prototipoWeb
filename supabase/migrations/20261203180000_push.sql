-- SETUP-03 / HU16 CA04: cada aviso nuevo se envia tambien al telefono.
create extension if not exists pg_net;

-- La funcion de envio la marca una sola vez: repetir la llamada no duplica el push.
alter table public.notificaciones add column push_enviado_en timestamptz;

-- Un telefono pertenece a la ultima cuenta que inicio sesion en el. Con RLS no se
-- podria reasignar una fila de otra persona, por eso es SECURITY DEFINER.
create or replace function public.registrar_token_push(p_token text, p_plataforma text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'ERR_NO_AUTORIZADO';
  end if;
  insert into public.tokens_push (usuario_id, expo_push_token, plataforma, activo, actualizado_en)
  values (auth.uid(), p_token, p_plataforma, true, now())
  on conflict (expo_push_token) do update set
    usuario_id = excluded.usuario_id,
    plataforma = excluded.plataforma,
    activo = true,
    actualizado_en = excluded.actualizado_en;
end;
$$;
revoke execute on function public.registrar_token_push(text, text) from public, anon;
grant execute on function public.registrar_token_push(text, text) to authenticated;

-- Solo se manda el id: la funcion lee el aviso en la base, no confia en lo que recibe.
create or replace function private.enviar_push()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform net.http_post(
    url := 'https://btqswqviczcuwzfwubuk.supabase.co/functions/v1/enviar-push',
    body := jsonb_build_object('id', new.id),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return new;
exception when others then
  -- El push es un extra: el aviso en la app se guarda aunque falle el envio.
  return new;
end;
$$;
revoke execute on function private.enviar_push() from public, anon;

create trigger enviar_push
  after insert on public.notificaciones
  for each row execute function private.enviar_push();
