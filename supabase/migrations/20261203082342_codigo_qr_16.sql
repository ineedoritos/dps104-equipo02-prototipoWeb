-- Corrige `codigo_qr_corto`: la tabla exige al menos 16 caracteres y con 10 no se podia generar ningun QR.
alter table public.codigos_qr
  alter column codigo_hash set default substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
