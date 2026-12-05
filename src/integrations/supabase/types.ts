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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      cohorts: {
        Row: {
          community_id: string
          created_at: string
          end_date: string
          id: string
          name: string
          start_date: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          end_date: string
          id?: string
          name: string
          start_date: string
          updated_at?: string
        }
        Update: {
          community_id?: string
          created_at?: string
          end_date?: string
          id?: string
          name?: string
          start_date?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "cohorts_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      communities: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          logo_path: string | null
          logo_url: string | null
          name: string
          primary_color: string | null
          secondary_color: string | null
          slug: string
          updated_at: string
          welcome_body: string | null
          welcome_cta_label: string | null
          welcome_cta_url: string | null
          welcome_hero_path: string | null
          welcome_subtitle: string | null
          welcome_title: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          logo_path?: string | null
          logo_url?: string | null
          name: string
          primary_color?: string | null
          secondary_color?: string | null
          slug: string
          updated_at?: string
          welcome_body?: string | null
          welcome_cta_label?: string | null
          welcome_cta_url?: string | null
          welcome_hero_path?: string | null
          welcome_subtitle?: string | null
          welcome_title?: string | null
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          logo_path?: string | null
          logo_url?: string | null
          name?: string
          primary_color?: string | null
          secondary_color?: string | null
          slug?: string
          updated_at?: string
          welcome_body?: string | null
          welcome_cta_label?: string | null
          welcome_cta_url?: string | null
          welcome_hero_path?: string | null
          welcome_subtitle?: string | null
          welcome_title?: string | null
        }
        Relationships: []
      }
      community_fields: {
        Row: {
          canonicalize: boolean
          community_id: string
          created_at: string
          extract_tags: boolean
          field_type: Database["public"]["Enums"]["community_field_type"]
          help_text: string | null
          id: string
          is_active: boolean
          key: string
          label: string
          options: NonNullable<Json>
          order_index: number
          required: boolean
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          canonicalize?: boolean
          community_id: string
          created_at?: string
          extract_tags?: boolean
          field_type: Database["public"]["Enums"]["community_field_type"]
          help_text?: string | null
          id?: string
          is_active?: boolean
          key: string
          label: string
          options?: NonNullable<Json>
          order_index?: number
          required?: boolean
          updated_at?: string
        }
        Update: {
          canonicalize?: boolean
          community_id?: string
          created_at?: string
          extract_tags?: boolean
          field_type?: Database["public"]["Enums"]["community_field_type"]
          help_text?: string | null
          id?: string
          is_active?: boolean
          key?: string
          label?: string
          options?: NonNullable<Json>
          order_index?: number
          required?: boolean
          updated_at?: string
        }
        Relationships: []
      }
      community_roles: {
        Row: {
          community_id: string
          created_at: string
          id: string
          role: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          id?: string
          role: string
          user_id: string
        }
        Update: {
          community_id?: string
          created_at?: string
          id?: string
          role?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "community_roles_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      community_tag_taxonomy: {
        Row: {
          category: string | null
          community_id: string
          created_at: string
          id: string
          is_seed: boolean
          tag: string
        }
        ComputedFields: never
        Insert: {
          category?: string | null
          community_id: string
          created_at?: string
          id?: string
          is_seed?: boolean
          tag: string
        }
        Update: {
          category?: string | null
          community_id?: string
          created_at?: string
          id?: string
          is_seed?: boolean
          tag?: string
        }
        Relationships: []
      }
      connections: {
        Row: {
          community_id: string
          created_at: string
          from_user_id: string
          id: string
          notes: string | null
          to_user_id: string
          type: Database["public"]["Enums"]["connection_type"]
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          from_user_id: string
          id?: string
          notes?: string | null
          to_user_id: string
          type?: Database["public"]["Enums"]["connection_type"]
          updated_at?: string
        }
        Update: {
          community_id?: string
          created_at?: string
          from_user_id?: string
          id?: string
          notes?: string | null
          to_user_id?: string
          type?: Database["public"]["Enums"]["connection_type"]
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "connections_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      issue_reports: {
        Row: {
          community_id: string
          created_at: string
          description: string
          id: string
          page_url: string | null
          reporter_email: string
          status: string
          subject: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          description: string
          id?: string
          page_url?: string | null
          reporter_email: string
          status?: string
          subject: string
          user_id: string
        }
        Update: {
          community_id?: string
          created_at?: string
          description?: string
          id?: string
          page_url?: string | null
          reporter_email?: string
          status?: string
          subject?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "issue_reports_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      notifications: {
        Row: {
          actor_profile_id: string | null
          community_id: string
          connection_id: string | null
          created_at: string | null
          id: string
          message: string
          read: boolean | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          actor_profile_id?: string | null
          community_id: string
          connection_id?: string | null
          created_at?: string | null
          id?: string
          message: string
          read?: boolean | null
          type: Database["public"]["Enums"]["notification_type"]
          user_id: string
        }
        Update: {
          actor_profile_id?: string | null
          community_id?: string
          connection_id?: string | null
          created_at?: string | null
          id?: string
          message?: string
          read?: boolean | null
          type?: Database["public"]["Enums"]["notification_type"]
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "notifications_actor_profile_id_fkey"
            columns: ["actor_profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "notifications_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_cohorts: {
        Row: {
          cohort_id: string
          community_id: string
          id: string
          is_initial: boolean
          joined_at: string
          profile_id: string
        }
        ComputedFields: never
        Insert: {
          cohort_id: string
          community_id: string
          id?: string
          is_initial?: boolean
          joined_at?: string
          profile_id: string
        }
        Update: {
          cohort_id?: string
          community_id?: string
          id?: string
          is_initial?: boolean
          joined_at?: string
          profile_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profile_cohorts_cohort_id_fkey"
            columns: ["cohort_id"]
            isOneToOne: false
            referencedRelation: "cohorts"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_cohorts_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "profile_cohorts_profile_id_fkey"
            columns: ["profile_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_field_values: {
        Row: {
          community_id: string
          created_at: string
          field_id: string
          id: string
          profile_id: string
          updated_at: string
          value: Json | null
          value_canonical: string | null
        }
        ComputedFields: never
        Insert: {
          community_id: string
          created_at?: string
          field_id: string
          id?: string
          profile_id: string
          updated_at?: string
          value?: Json | null
          value_canonical?: string | null
        }
        Update: {
          community_id?: string
          created_at?: string
          field_id?: string
          id?: string
          profile_id?: string
          updated_at?: string
          value?: Json | null
          value_canonical?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "profile_field_values_field_id_fkey"
            columns: ["field_id"]
            isOneToOne: false
            referencedRelation: "community_fields"
            referencedColumns: ["id"]
          },
        ]
      }
      profile_tags: {
        Row: {
          community_id: string
          confidence: number | null
          created_at: string
          id: string
          is_seed: boolean
          model_version: string | null
          profile_id: string
          source_field_id: string | null
          source_field_key: string | null
          tag: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          confidence?: number | null
          created_at?: string
          id?: string
          is_seed?: boolean
          model_version?: string | null
          profile_id: string
          source_field_id?: string | null
          source_field_key?: string | null
          tag: string
        }
        Update: {
          community_id?: string
          confidence?: number | null
          created_at?: string
          id?: string
          is_seed?: boolean
          model_version?: string | null
          profile_id?: string
          source_field_id?: string | null
          source_field_key?: string | null
          tag?: string
        }
        Relationships: []
      }
      profiles: {
        Row: {
          avatar_url: string | null
          can_offer: string | null
          city: string | null
          community_id: string
          created_at: string
          email: string
          full_name: string
          hidden_from_directory: boolean
          id: string
          looking_for: string | null
          occupation: Database["public"]["Enums"]["occupation_field"] | null
          organization: string | null
          organization_canonical: string | null
          phone: string | null
          role: string | null
          role_canonical: string | null
          social_account: string | null
          terms_accepted_at: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          avatar_url?: string | null
          can_offer?: string | null
          city?: string | null
          community_id: string
          created_at?: string
          email: string
          full_name: string
          hidden_from_directory?: boolean
          id?: string
          looking_for?: string | null
          occupation?: Database["public"]["Enums"]["occupation_field"] | null
          organization?: string | null
          organization_canonical?: string | null
          phone?: string | null
          role?: string | null
          role_canonical?: string | null
          social_account?: string | null
          terms_accepted_at?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          avatar_url?: string | null
          can_offer?: string | null
          city?: string | null
          community_id?: string
          created_at?: string
          email?: string
          full_name?: string
          hidden_from_directory?: boolean
          id?: string
          looking_for?: string | null
          occupation?: Database["public"]["Enums"]["occupation_field"] | null
          organization?: string | null
          organization_canonical?: string | null
          phone?: string | null
          role?: string | null
          role_canonical?: string | null
          social_account?: string | null
          terms_accepted_at?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "profiles_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
        ]
      }
      tag_extraction_jobs: {
        Row: {
          community_id: string
          id: string
          processed_at: string | null
          profile_id: string
          requested_at: string
          status: string
        }
        ComputedFields: never
        Insert: {
          community_id: string
          id?: string
          processed_at?: string | null
          profile_id: string
          requested_at?: string
          status?: string
        }
        Update: {
          community_id?: string
          id?: string
          processed_at?: string | null
          profile_id?: string
          requested_at?: string
          status?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          created_at: string
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      connections_graph: {
        Row: {
          community_id: string | null
          created_at: string | null
          from_user_id: string | null
          id: string | null
          to_user_id: string | null
          type: Database["public"]["Enums"]["connection_type"] | null
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          community_id?: string | null
          created_at?: string | null
          from_user_id?: string | null
          id?: string | null
          to_user_id?: string | null
          type?: Database["public"]["Enums"]["connection_type"] | null
          updated_at?: string | null
        }
        Update: {
          community_id?: string | null
          created_at?: string | null
          from_user_id?: string | null
          id?: string | null
          to_user_id?: string | null
          type?: Database["public"]["Enums"]["connection_type"] | null
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "connections_community_id_fkey"
            columns: ["community_id"]
            isOneToOne: false
            referencedRelation: "communities"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_from_user_id_fkey"
            columns: ["from_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "connections_to_user_id_fkey"
            columns: ["to_user_id"]
            isOneToOne: false
            referencedRelation: "profiles"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Functions: {
      admin_find_user_id_by_email: { Args: { _email: string }; Returns: string }
      admin_get_emails_for_user_ids: {
        Args: { _user_ids: string[] }
        Returns: {
          email: string
          user_id: string
        }[]
      }
      can_use_debug: { Args: Record<PropertyKey, never>; Returns: boolean }
      current_community_id: {
        Args: Record<PropertyKey, never>
        Returns: string
      }
      enqueue_tag_extraction: {
        Args: { _community_id: string; _profile_id: string }
        Returns: undefined
      }
      get_active_cohort: {
        Args: Record<PropertyKey, never>
        Returns: {
          end_date: string
          id: string
          name: string
          start_date: string
        }[]
      }
      get_available_cohorts_for_user: {
        Args: { p_profile_id: string }
        Returns: {
          end_date: string
          id: string
          name: string
          start_date: string
        }[]
      }
      get_connected_profile_ids: {
        Args: { _user_id: string }
        Returns: string[]
      }
      get_connection_notes: {
        Args: { _connection_id: string }
        Returns: string
      }
      get_connections_in_cohort: {
        Args: { p_cohort_id: string }
        Returns: {
          created_at: string
          from_user_id: string
          id: string
          notes: string
          to_user_id: string
          type: Database["public"]["Enums"]["connection_type"]
          updated_at: string
        }[]
      }
      get_profile_contact: {
        Args: { _profile_id: string }
        Returns: {
          email: string
          phone: string
        }[]
      }
      get_profiles_directory: {
        Args: Record<PropertyKey, never>
        Returns: {
          avatar_url: string
          can_offer: string
          city: string
          full_name: string
          id: string
          looking_for: string
          occupation: Database["public"]["Enums"]["occupation_field"]
          organization: string
        }[]
      }
      get_profiles_in_cohort: {
        Args: { p_cohort_id: string }
        Returns: {
          avatar_url: string
          can_offer: string
          city: string
          full_name: string
          id: string
          looking_for: string
          occupation: Database["public"]["Enums"]["occupation_field"]
          organization: string
        }[]
      }
      get_user_cohorts: {
        Args: { p_profile_id: string }
        Returns: {
          end_date: string
          id: string
          is_initial: boolean
          joined_at: string
          name: string
          start_date: string
        }[]
      }
      get_user_initial_cohort: {
        Args: { p_profile_id: string }
        Returns: {
          end_date: string
          id: string
          name: string
          start_date: string
        }[]
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_community_admin: {
        Args: { _community_id: string; _user_id: string }
        Returns: boolean
      }
      set_connection_notes: {
        Args: { _connection_id: string; _notes: string }
        Returns: undefined
      }
    }
    Enums: {
      app_role: "admin" | "moderator" | "user"
      community_field_type:
        | "short_text"
        | "long_text"
        | "select"
        | "multi_select"
        | "number"
        | "date"
        | "phone"
        | "url"
        | "checkbox"
      connection_type:
        | "want_to_talk"
        | "talked_continue"
        | "collaborated"
        | "no_followup"
      notification_type:
        | "connection_added"
        | "connection_removed"
        | "connection_updated"
      occupation_field:
        | "philanthropy"
        | "cultural_center"
        | "entrepreneurship"
        | "artist"
        | "other"
        | "local_authority"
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
    Enums: {
      app_role: ["admin", "moderator", "user"],
      community_field_type: [
        "short_text",
        "long_text",
        "select",
        "multi_select",
        "number",
        "date",
        "phone",
        "url",
        "checkbox",
      ],
      connection_type: [
        "want_to_talk",
        "talked_continue",
        "collaborated",
        "no_followup",
      ],
      notification_type: [
        "connection_added",
        "connection_removed",
        "connection_updated",
      ],
      occupation_field: [
        "philanthropy",
        "cultural_center",
        "entrepreneurship",
        "artist",
        "other",
        "local_authority",
      ],
    },
  },
} as const
