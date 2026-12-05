import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { createInterface } from 'node:readline/promises';
import { fileURLToPath } from 'node:url';

import { createClient } from '@supabase/supabase-js';

// Uso: node scripts/probar-solicitud-push.mjs <id-jornada>
// Crea una solicitud real con la cuenta indicada; no modifica la sesion del telefono.
const envPath = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envPath)) loadEnvFile(envPath);

const jornadaId = process.argv[2];
const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const clave = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

if (!jornadaId || !url || !clave) {
  console.error('Uso: node scripts/probar-solicitud-push.mjs <id-jornada>');
  console.error('Configura EXPO_PUBLIC_SUPABASE_URL y EXPO_PUBLIC_SUPABASE_ANON_KEY en app-movil/.env.');
  process.exit(1);
}

if (!process.stdin.isTTY || !process.stdout.isTTY) {
  console.error('Ejecuta el script en una terminal interactiva para introducir tus credenciales.');
  process.exit(1);
}

const entrada = createInterface({ input: process.stdin, output: process.stdout });
const correo = (await entrada.question('Correo del participante: ')).trim();
entrada.close();

// El modo crudo evita mostrar la contrasena o guardarla en el historial de la terminal.
async function pedirContrasena() {
  process.stdout.write('Contrasena: ');
  process.stdin.setRawMode(true);
  process.stdin.resume();
  let valor = '';
  try {
    for await (const datos of process.stdin) {
      for (const caracter of datos.toString('utf8')) {
        if (caracter === '\u0003') throw new Error('Cancelado.');
        if (caracter === '\r' || caracter === '\n') return valor;
        if (caracter === '\u007f' || caracter === '\b') valor = valor.slice(0, -1);
        else valor += caracter;
      }
    }
    throw new Error('No se pudo leer la contrasena.');
  } finally {
    process.stdin.setRawMode(false);
    process.stdin.pause();
    process.stdout.write('\n');
  }
}

try {
  const contrasena = await pedirContrasena();
  const supabase = createClient(url, clave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data, error: errorAcceso } = await supabase.auth.signInWithPassword({ email: correo, password: contrasena });
  if (errorAcceso) throw errorAcceso;

  const id = randomUUID();
  const { error } = await supabase.from('solicitudes_revision').insert({
    id,
    jornada_id: jornadaId,
    participante_id: data.user.id,
    motivo_solicitud: 'Prueba de notificaciones: revisar mi registro.',
  });
  if (error) {
    if (error.code === '23505') {
      throw new Error('Ya existe una solicitud pendiente o el identificador esta duplicado. No se creo otra.');
    }
    throw error;
  }
  console.log(`Solicitud de prueba creada: ${id}`);
  console.log('Revisa la bandeja y las notificaciones de Android en la cuenta responsable.');
} catch (error) {
  console.error(`No se pudo crear la solicitud: ${error.message}`);
  process.exitCode = 1;
}
