// Envia al telefono un aviso recien creado (SETUP-03). La llama un trigger de `notificaciones`.
//
// No hay sesion de usuario: la llama la base con un secreto guardado en Vault. Solo recibe el
// id, lee el aviso y lo marca antes de enviar, asi que repetir la llamada no duplica.
import { createClient } from 'jsr:@supabase/supabase-js@2';

const URL_EXPO = 'https://exp.host/--/api/v2/push/send';

interface Ticket {
  status: 'ok' | 'error';
  details?: { error?: string };
}

Deno.serve(async (peticion) => {
  const { id } = await peticion.json().catch(() => ({ id: null }));
  if (typeof id !== 'string') return new Response('Falta el id', { status: 400 });

  // La llave de servidor solo existe dentro de Supabase (RNF03).
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  if (!(await db.rpc('es_secreto_push', { p_secreto: peticion.headers.get('x-push-secreto') ?? '' })).data) {
    return new Response('No autorizado', { status: 401 });
  }
  const marcar = (valor: string | null) => db.from('notificaciones').update({ push_enviado_en: valor }).eq('id', id);

  const { data: aviso, error } = await marcar(new Date().toISOString())
    .is('push_enviado_en', null)
    .select('usuario_id')
    .maybeSingle();
  if (error) return new Response('No se pudo leer el aviso', { status: 500 });
  if (!aviso) return Response.json({ enviados: 0 });

  const { data: tokens } = await db
    .from('tokens_push')
    .select('expo_push_token')
    .eq('usuario_id', aviso.usuario_id)
    .eq('activo', true);
  if (!tokens?.length) return Response.json({ enviados: 0 });

  const respuesta = await fetch(URL_EXPO, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(
      tokens.map(({ expo_push_token }) => ({
        to: expo_push_token,
        // El telefono puede estar sin sesion o pertenecer ya a otra cuenta.
        // Nunca incluir datos del aviso, tampoco en campos adicionales.
        title: 'Registro de actividades',
        body: 'Abre la aplicación para revisar tus avisos.',
        ttl: 3600,
        channelId: 'default',
      })),
    ),
  }).catch(() => null);

  if (!respuesta?.ok) {
    await marcar(null);
    return new Response('No se pudo enviar', { status: 502 });
  }

  // Los telefonos que desinstalaron la app dejan de recibir.
  const { data: tickets } = (await respuesta.json()) as { data: Ticket[] };
  const muertos = tokens
    .filter((_, i) => tickets[i]?.details?.error === 'DeviceNotRegistered')
    .map((t) => t.expo_push_token);
  if (muertos.length) await db.from('tokens_push').update({ activo: false }).in('expo_push_token', muertos);

  return Response.json({ enviados: tokens.length - muertos.length });
});
