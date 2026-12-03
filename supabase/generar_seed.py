"""Genera supabase/seed.sql a partir del mock de la app movil (app-movil/data/*.json).

Uso (desde la raiz del repositorio):  python supabase/generar_seed.py

- Los IDs del mock (usr-01, grp-01...) se convierten en UUID deterministas,
  asi el seed se puede ejecutar varias veces sin duplicar filas.
- Las cuentas NO se crean aqui: se crean en Supabase Auth (Add user, auto confirm)
  con los correos de data/usuarios.json. El seed las busca por correo.
- Las fotos de ejemplo no se siembran: apuntan a imagenes locales de la app
  y llegan con Storage en HU10-DB.
"""
import json
import os
import uuid

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATOS = os.path.join(RAIZ, "app-movil", "data")
NS = uuid.UUID("6f1c2d1e-5b0a-4f3e-9c8d-2a7b1e0f4d11")


def cargar(nombre):
    with open(os.path.join(DATOS, nombre), encoding="utf-8") as f:
        return json.load(f)


def uid(mock_id):
    return str(uuid.uuid5(NS, mock_id))


def lit(valor):
    if valor is None:
        return "null"
    if isinstance(valor, bool):
        return "true" if valor else "false"
    if isinstance(valor, (int, float)):
        return repr(valor)
    return "'" + str(valor).replace("'", "''") + "'"


def usuario(mock_id):
    if mock_id is None:
        return "null"
    return f"(select id from seed_usuarios where mock_id = {lit(mock_id)})"


def insertar(tabla, columnas, filas, conflicto="(id)"):
    if not filas:
        return ""
    valores = ",\n  ".join("(" + ", ".join(f) + ")" for f in filas)
    return (f"insert into public.{tabla} ({', '.join(columnas)}) values\n  {valores}\n"
            f"on conflict {conflicto} do nothing;\n\n")


usuarios = cargar("usuarios.json")
grupos = cargar("grupos.json")
integrantes = cargar("integrantes.json")
jornadas = cargar("jornadas.json")
asistencias = cargar("asistenciasGrupo.json")
solicitudes = cargar("solicitudesRevision.json")
notificaciones = cargar("notificaciones.json")

sql = ["""-- =====================================================================
-- Datos demo (SETUP-02). GENERADO por supabase/generar_seed.py a partir de
-- app-movil/data/*.json. No editar a mano: cambia el JSON y vuelve a generar.
--
-- Requisito: crear antes en Supabase Auth (Add user, auto confirm) estas cuentas:
""" + "".join(f"--   {u['correo']}  ({u['nombre']})\n" for u in usuarios) + """-- Ejecutar en el SQL Editor (rol postgres). Se puede repetir sin duplicar.
-- =====================================================================

create temp table seed_usuarios (mock_id text primary key, correo text not null, nombre text not null, id uuid);
""",
       "insert into seed_usuarios (mock_id, correo, nombre) values\n  "
       + ",\n  ".join(f"({lit(u['id'])}, {lit(u['correo'])}, {lit(u['nombre'])})" for u in usuarios)
       + ";\n\n",
       """update seed_usuarios s set id = u.id from public.usuarios u where u.correo = lower(s.correo);

do $$
begin
  if exists (select 1 from seed_usuarios where id is null) then
    raise exception 'Faltan cuentas demo en Supabase Auth: %',
      (select string_agg(correo, ', ') from seed_usuarios where id is null);
  end if;
end $$;

-- Nombres visibles iguales al mock.
update public.usuarios u set nombre = s.nombre from seed_usuarios s where u.id = s.id;

"""]

sql.append(insertar("grupos",
    ["id", "nombre", "descripcion", "modalidad_asistencia", "control_horas", "gps_habilitado",
     "modo_fotos", "requiere_validacion", "notificaciones_habilitadas", "creado_por", "creado_en"],
    [[lit(uid(g["id"])), lit(g["nombre"]), lit(g["descripcion"]), lit(g["modalidad_asistencia"]),
      lit(g["control_horas"]), lit(g["gps_habilitado"]), lit(g["modo_fotos"]),
      lit(g["requiere_validacion"]), lit(g["notificaciones_habilitadas"]),
      usuario(g["creado_por"]), lit(g["creado_en"])] for g in grupos]))

sql.append("-- El trigger ya agrego a cada creador como responsable; las filas repetidas se omiten.\n")
sql.append(insertar("integrantes_grupo",
    ["id", "grupo_id", "usuario_id", "rol", "unido_en", "retirado_en"],
    [[lit(uid(i["id"])), lit(uid(i["grupo_id"])), usuario(i["usuario_id"]), lit(i["rol"]),
      lit(i["unido_en"]), lit(i["retirado_en"])] for i in integrantes], conflicto=""))
sql.append("""update public.integrantes_grupo ig set unido_en = g.creado_en
from public.grupos g where ig.grupo_id = g.id and ig.usuario_id = g.creado_por
  and g.id in (""" + ", ".join(lit(uid(g["id"])) for g in grupos) + """);

""")

col_j = ["id", "grupo_id", "titulo", "descripcion", "inicio_en", "fin_en", "cancelada",
         "modalidad_asistencia", "control_horas", "gps_habilitado", "modo_fotos", "requiere_validacion",
         "notificaciones_habilitadas", "ref_latitud", "ref_longitud", "ref_ubicacion_en",
         "ref_precision_metros", "ref_origen", "ref_direccion", "creado_por", "creado_en"]
sql.append(insertar("jornadas", col_j,
    [[lit(uid(j[c])) if c in ("id", "grupo_id") else usuario(j[c]) if c == "creado_por" else lit(j[c])
      for c in col_j] for j in jornadas]))

col_a = ["id", "jornada_id", "participante_id", "estado", "motivo_ausencia", "origen", "hora_entrada",
         "hora_salida", "duracion_minutos", "minutos_reconocidos", "motivo_ajuste", "estado_validacion",
         "validado_por", "actualizado_por", "actualizado_en"]
usr_a = {"participante_id", "validado_por", "actualizado_por"}
sql.append(insertar("asistencias", col_a,
    [[lit(uid(a[c])) if c in ("id", "jornada_id") else usuario(a[c]) if c in usr_a else lit(a[c])
      for c in col_a] for a in asistencias]))

col_s = ["id", "jornada_id", "participante_id", "motivo_solicitud", "estado", "motivo_resolucion",
         "resuelta_por", "creado_en", "resuelta_en"]
usr_s = {"participante_id", "resuelta_por"}
sql.append(insertar("solicitudes_revision", col_s,
    [[lit(uid(s[c])) if c in ("id", "jornada_id") else usuario(s[c]) if c in usr_s else lit(s[c])
      for c in col_s] for s in solicitudes]))

col_n = ["id", "usuario_id", "jornada_id", "tipo_evento", "clave_unica", "titulo", "mensaje", "leida", "creado_en"]
sql.append(insertar("notificaciones", col_n,
    [[lit(uid(n["id"])) if c == "id" else usuario(n[c]) if c == "usuario_id"
      else (lit(uid(n[c])) if n[c] else "null") if c == "jornada_id" else lit(n[c])
      for c in col_n] for n in notificaciones]))

sql.append("drop table seed_usuarios;\n")

with open(os.path.join(RAIZ, "supabase", "seed.sql"), "w", encoding="utf-8", newline="\n") as f:
    f.write("".join(sql))
print("supabase/seed.sql generado")
