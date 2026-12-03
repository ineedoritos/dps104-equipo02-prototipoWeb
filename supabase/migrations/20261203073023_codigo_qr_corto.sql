-- El codigo del QR se puede escribir a mano (spec 06): 10 caracteres hexadecimales aleatorios.
alter table public.codigos_qr
  alter column codigo_hash set default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
