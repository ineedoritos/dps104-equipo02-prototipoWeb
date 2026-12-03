-- La funcion `enviar-push` no pide sesion (la llama la base), asi que exige un secreto
-- que se genera aqui, queda cifrado en Vault y nunca sale de Supabase.
select vault.create_secret(
  replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'push_secreto'
);

create or replace function public.es_secreto_push(p_secreto text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from vault.decrypted_secrets s
    where s.name = 'push_secreto' and s.decrypted_secret = p_secreto
  );
$$;
revoke execute on function public.es_secreto_push(text) from public, anon, authenticated;
grant execute on function public.es_secreto_push(text) to service_role;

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
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-push-secreto', (select s.decrypted_secret from vault.decrypted_secrets s where s.name = 'push_secreto')
    )
  );
  return new;
exception when others then
  -- El push es un extra: el aviso en la app se guarda aunque falle el envio.
  return new;
end;
$$;
