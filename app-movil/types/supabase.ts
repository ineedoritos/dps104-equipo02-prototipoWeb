// GENERADO a partir del esquema de Supabase. No editar a mano.
// Regenerar desde la raiz del repo despues de cada migracion:
//   npx supabase gen types typescript --linked --schema public > app-movil/types/supabase.ts
// (o con la herramienta generate_typescript_types del MCP de Supabase).
// Solo lo usa lib/servicios/; la interfaz usa types/dominio.ts (ADR-007).

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      asistencias: {
        Row: {
          actualizado_en: string
          actualizado_por: string
          duracion_minutos: number | null
          estado: string
          estado_validacion: string
          hora_entrada: string | null
          hora_salida: string | null
          id: string
          jornada_id: string
          minutos_reconocidos: number | null
          motivo_ajuste: string | null
          motivo_ausencia: string | null
          origen: string
          participante_id: string
          validado_por: string | null
        }
        ComputedFields: never
        Insert: {
          actualizado_en?: string
          actualizado_por: string
          duracion_minutos?: number | null
          estado: string
          estado_validacion?: string
          hora_entrada?: string | null
          hora_salida?: string | null
          id?: string
          jornada_id: string
          minutos_reconocidos?: number | null
          motivo_ajuste?: string | null
          motivo_ausencia?: string | null
          origen: string
          participante_id: string
          validado_por?: string | null
        }
        Update: {
          actualizado_en?: string
          actualizado_por?: string
          duracion_minutos?: number | null
          estado?: string
          estado_validacion?: string
          hora_entrada?: string | null
          hora_salida?: string | null
          id?: string
          jornada_id?: string
          minutos_reconocidos?: number | null
          motivo_ajuste?: string | null
          motivo_ausencia?: string | null
          origen?: string
          participante_id?: string
          validado_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "asistencias_actualizado_por_fkey"
            columns: ["actualizado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencias_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencias_participante_id_fkey"
            columns: ["participante_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "asistencias_validado_por_fkey"
            columns: ["validado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      codigos_qr: {
        Row: {
          codigo_hash: string
          creado_en: string
          expira_en: string
          generado_por: string
          id: string
          jornada_id: string
          revocado_en: string | null
        }
        ComputedFields: never
        Insert: {
          codigo_hash?: string
          creado_en?: string
          expira_en: string
          generado_por?: string
          id?: string
          jornada_id: string
          revocado_en?: string | null
        }
        Update: {
          codigo_hash?: string
          creado_en?: string
          expira_en?: string
          generado_por?: string
          id?: string
          jornada_id?: string
          revocado_en?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "codigos_qr_generado_por_fkey"
            columns: ["generado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "codigos_qr_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
        ]
      }
      fotos_jornada: {
        Row: {
          autor_id: string
          creado_en: string
          id: string
          jornada_id: string
          origen: string
          retirada_en: string | null
          retirada_por: string | null
          ruta_storage: string
        }
        ComputedFields: never
        Insert: {
          autor_id?: string
          creado_en?: string
          id?: string
          jornada_id: string
          origen?: string
          retirada_en?: string | null
          retirada_por?: string | null
          ruta_storage: string
        }
        Update: {
          autor_id?: string
          creado_en?: string
          id?: string
          jornada_id?: string
          origen?: string
          retirada_en?: string | null
          retirada_por?: string | null
          ruta_storage?: string
        }
        Relationships: [
          {
            foreignKeyName: "fotos_jornada_autor_id_fkey"
            columns: ["autor_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fotos_jornada_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "fotos_jornada_retirada_por_fkey"
            columns: ["retirada_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      grupos: {
        Row: {
          control_horas: boolean
          creado_en: string
          creado_por: string
          descripcion: string | null
          gps_habilitado: boolean
          id: string
          modalidad_asistencia: string
          radio_metros: number
          modo_fotos: string
          nombre: string
          notificaciones_habilitadas: boolean
          requiere_validacion: boolean
        }
        ComputedFields: never
        Insert: {
          control_horas?: boolean
          creado_en?: string
          creado_por?: string
          descripcion?: string | null
          gps_habilitado?: boolean
          id?: string
          
          nombre: string
          notificaciones_habilitadas?: boolean
          radio_metros?: number
          requiere_validacion?: boolean
        }
        Update: {
          control_horas?: boolean
          creado_en?: string
          creado_por?: string
          descripcion?: string | null
          gps_habilitado?: boolean
          id?: string
          
          nombre?: string
          notificaciones_habilitadas?: boolean
          radio_metros?: number
          requiere_validacion?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "grupos_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      integrantes_grupo: {
        Row: {
          grupo_id: string
          id: string
          retirado_en: string | null
          rol: string
          unido_en: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          grupo_id: string
          id?: string
          retirado_en?: string | null
          rol: string
          unido_en?: string
          usuario_id: string
        }
        Update: {
          grupo_id?: string
          id?: string
          retirado_en?: string | null
          rol?: string
          unido_en?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "integrantes_grupo_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "integrantes_grupo_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      jornadas: {
        Row: {
          cancelada: boolean
          control_horas: boolean
          creado_en: string
          creado_por: string
          descripcion: string
          fin_en: string
          gps_habilitado: boolean
          grupo_id: string
          id: string
          inicio_en: string
          modalidad_asistencia: string
          modo_fotos: string
          notificaciones_habilitadas: boolean
          ref_direccion: string | null
          ref_latitud: number | null
          ref_longitud: number | null
          ref_origen: string | null
          ref_precision_metros: number | null
          ref_ubicacion_en: string | null
          requiere_validacion: boolean
          titulo: string
        }
        ComputedFields: never
        Insert: {
          cancelada?: boolean
          control_horas: boolean
          creado_en?: string
          creado_por?: string
          descripcion: string
          fin_en: string
          gps_habilitado?: boolean
          grupo_id: string
          id?: string
          inicio_en: string
          modalidad_asistencia: string
          modo_fotos?: string
          notificaciones_habilitadas?: boolean
          radio_metros?: number
          ref_direccion?: string | null
          ref_latitud?: number | null
          ref_longitud?: number | null
          ref_origen?: string | null
          ref_precision_metros?: number | null
          ref_ubicacion_en?: string | null
          requiere_validacion?: boolean
          titulo: string
        }
        Update: {
          cancelada?: boolean
          control_horas?: boolean
          creado_en?: string
          creado_por?: string
          descripcion?: string
          fin_en?: string
          gps_habilitado?: boolean
          grupo_id?: string
          id?: string
          inicio_en?: string
          modalidad_asistencia?: string
          modo_fotos?: string
          notificaciones_habilitadas?: boolean
          radio_metros?: number
          ref_direccion?: string | null
          ref_latitud?: number | null
          ref_longitud?: number | null
          ref_origen?: string | null
          ref_precision_metros?: number | null
          ref_ubicacion_en?: string | null
          requiere_validacion?: boolean
          titulo?: string
        }
        Relationships: [
          {
            foreignKeyName: "jornadas_creado_por_fkey"
            columns: ["creado_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jornadas_grupo_id_fkey"
            columns: ["grupo_id"]
            isOneToOne: false
            referencedRelation: "grupos"
            referencedColumns: ["id"]
          },
        ]
      }
      notificaciones: {
        Row: {
          clave_unica: string
          creado_en: string
          id: string
          jornada_id: string | null
          leida: boolean
          mensaje: string
          tipo_evento: string
          titulo: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          clave_unica: string
          creado_en?: string
          id?: string
          jornada_id?: string | null
          leida?: boolean
          mensaje: string
          tipo_evento: string
          titulo: string
          usuario_id: string
        }
        Update: {
          clave_unica?: string
          creado_en?: string
          id?: string
          jornada_id?: string | null
          leida?: boolean
          mensaje?: string
          tipo_evento?: string
          titulo?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notificaciones_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notificaciones_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      solicitudes_revision: {
        Row: {
          creado_en: string
          estado: string
          id: string
          jornada_id: string
          motivo_resolucion: string | null
          motivo_solicitud: string
          participante_id: string
          resuelta_en: string | null
          resuelta_por: string | null
        }
        ComputedFields: never
        Insert: {
          creado_en?: string
          estado?: string
          id?: string
          jornada_id: string
          motivo_resolucion?: string | null
          motivo_solicitud: string
          participante_id?: string
          resuelta_en?: string | null
          resuelta_por?: string | null
        }
        Update: {
          creado_en?: string
          estado?: string
          id?: string
          jornada_id?: string
          motivo_resolucion?: string | null
          motivo_solicitud?: string
          participante_id?: string
          resuelta_en?: string | null
          resuelta_por?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "solicitudes_revision_jornada_id_fkey"
            columns: ["jornada_id"]
            isOneToOne: false
            referencedRelation: "jornadas"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_revision_participante_id_fkey"
            columns: ["participante_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "solicitudes_revision_resuelta_por_fkey"
            columns: ["resuelta_por"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      tokens_push: {
        Row: {
          activo: boolean
          actualizado_en: string
          expo_push_token: string
          id: string
          plataforma: string
          usuario_id: string
        }
        ComputedFields: never
        Insert: {
          activo?: boolean
          actualizado_en?: string
          expo_push_token: string
          id?: string
          plataforma: string
          usuario_id?: string
        }
        Update: {
          activo?: boolean
          actualizado_en?: string
          expo_push_token?: string
          id?: string
          plataforma?: string
          usuario_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tokens_push_usuario_id_fkey"
            columns: ["usuario_id"]
            isOneToOne: false
            referencedRelation: "usuarios"
            referencedColumns: ["id"]
          },
        ]
      }
      usuarios: {
        Row: {
          correo: string
          creado_en: string
          id: string
          nombre: string
        }
        ComputedFields: never
        Insert: {
          correo: string
          creado_en?: string
          id: string
          nombre: string
        }
        Update: {
          correo?: string
          creado_en?: string
          id?: string
          nombre?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      aprobar_asistencias: {
        Args: { p_asistencia_ids?: string[]; p_jornada_id: string }
        Returns: Json
      }
      eliminar_registro_asistencia: {
        Args: { p_jornada_id: string; p_participante_id: string }
        Returns: undefined
      }
      registrar_token_push: {
        Args: { p_plataforma: string; p_token: string }
        Returns: undefined
      }
      gestionar_integrante: {
        Args: {
          p_accion: string
          p_correo?: string
          p_grupo_id: string
          p_rol?: string
          p_sucesor_id?: string
          p_usuario_id?: string
        }
        Returns: undefined
      }
      obtener_reporte_grupo: {
        Args: { p_desde?: string; p_grupo_id: string; p_hasta?: string }
        Returns: {
          ausencias_total: number
          ausentes_sin_motivo: number
          justificadas: number
          minutos_pendientes: number
          minutos_reconocidos: number
          minutos_registrados: number
          motivos_justificadas: Json
          nombre: string
          presentes: number
          tasa_asistencia: number
          usuario_id: string
        }[]
      }
      registrar_asistencia_manual: {
        Args: {
          p_estado: string
          p_hora_entrada?: string
          p_hora_salida?: string
          p_jornada_id: string
          p_minutos_reconocidos?: number
          p_motivo_ajuste?: string
          p_motivo_ausencia?: string
          p_participante_id: string
        }
        Returns: Json
      }
      registrar_asistencia_qr: {
        Args: {
          p_codigo: string
          p_latitud?: number
          p_longitud?: number
          p_precision_metros?: number
        }
        Returns: Json
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const



