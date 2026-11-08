// Generated from the live Supabase schema (Supabase connector, 2026-11-07). Regenerate after each migration.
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
      ai_outputs: {
        Row: {
          cache_key: string
          created_at: string
          error: string
          id: string
          kind: string
          model: string
          output: Json
          status: string
          wedding_id: string
        }
        Insert: {
          cache_key: string
          created_at?: string
          error?: string
          id?: string
          kind: string
          model?: string
          output?: Json
          status: string
          wedding_id: string
        }
        Update: {
          cache_key?: string
          created_at?: string
          error?: string
          id?: string
          kind?: string
          model?: string
          output?: Json
          status?: string
          wedding_id?: string
        }
        Relationships: []
      }
      ai_usage: {
        Row: {
          created_at: string
          feature: string
          id: string
          model: string
          outcome: string
          wedding_id: string | null
        }
        Insert: {
          created_at?: string
          feature: string
          id?: string
          model?: string
          outcome: string
          wedding_id?: string | null
        }
        Update: {
          created_at?: string
          feature?: string
          id?: string
          model?: string
          outcome?: string
          wedding_id?: string | null
        }
        Relationships: []
      }
      audit_events: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: Json
          entity_key: string
          entity_type: string
          id: string
          schedule_version: number | null
          wedding_id: string
        }
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          entity_key?: string
          entity_type?: string
          id?: string
          schedule_version?: number | null
          wedding_id: string
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: Json
          entity_key?: string
          entity_type?: string
          id?: string
          schedule_version?: number | null
          wedding_id?: string
        }
        Relationships: []
      }
      budget_lines: {
        Row: {
          category: string
          committed_inr: number
          created_at: string
          estimated_inr: number
          id: string
          paid_inr: number
          sort: number
          updated_at: string
          wedding_id: string
        }
        Insert: {
          category: string
          committed_inr?: number
          created_at?: string
          estimated_inr?: number
          id?: string
          paid_inr?: number
          sort?: number
          updated_at?: string
          wedding_id: string
        }
        Update: {
          category?: string
          committed_inr?: number
          created_at?: string
          estimated_inr?: number
          id?: string
          paid_inr?: number
          sort?: number
          updated_at?: string
          wedding_id?: string
        }
        Relationships: []
      }
      contact_submissions: {
        Row: {
          created_at: string
          email: string
          enquiry_type: string
          id: string
          message: string
          name: string
          phone: string
        }
        Insert: {
          created_at?: string
          email: string
          enquiry_type: string
          id?: string
          message: string
          name: string
          phone?: string
        }
        Update: {
          created_at?: string
          email?: string
          enquiry_type?: string
          id?: string
          message?: string
          name?: string
          phone?: string
        }
        Relationships: []
      }
      dependencies: {
        Row: {
          created_at: string
          from_task_id: string
          id: string
          key: string
          reason: string
          to_task_id: string
          wedding_id: string
        }
        Insert: {
          created_at?: string
          from_task_id: string
          id?: string
          key: string
          reason?: string
          to_task_id: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          from_task_id?: string
          id?: string
          key?: string
          reason?: string
          to_task_id?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "dependencies_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "dependencies_wedding_id_from_task_id_fkey"
            columns: ["wedding_id", "from_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["wedding_id", "id"]
          },
          {
            foreignKeyName: "dependencies_wedding_id_to_task_id_fkey"
            columns: ["wedding_id", "to_task_id"]
            isOneToOne: false
            referencedRelation: "tasks"
            referencedColumns: ["wedding_id", "id"]
          },
        ]
      }
      events: {
        Row: {
          created_at: string
          event_date: string
          guest_count: number
          id: string
          key: string
          name: string
          notes: string
          sort: number
          time_of_day: string
          updated_at: string
          venue: string
          venue_area: string
          wedding_id: string
        }
        Insert: {
          created_at?: string
          event_date: string
          guest_count: number
          id?: string
          key: string
          name: string
          notes?: string
          sort?: number
          time_of_day: string
          updated_at?: string
          venue?: string
          venue_area?: string
          wedding_id: string
        }
        Update: {
          created_at?: string
          event_date?: string
          guest_count?: number
          id?: string
          key?: string
          name?: string
          notes?: string
          sort?: number
          time_of_day?: string
          updated_at?: string
          venue?: string
          venue_area?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "events_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      guests: {
        Row: {
          city: string
          created_at: string
          event_keys: string[]
          groups: string[]
          id: string
          name: string
          notes: string
          party_size: number
          phone: string
          rsvp: string
          updated_at: string
          wedding_id: string
        }
        Insert: {
          city?: string
          created_at?: string
          event_keys?: string[]
          groups?: string[]
          id?: string
          name: string
          notes?: string
          party_size?: number
          phone?: string
          rsvp?: string
          updated_at?: string
          wedding_id: string
        }
        Update: {
          city?: string
          created_at?: string
          event_keys?: string[]
          groups?: string[]
          id?: string
          name?: string
          notes?: string
          party_size?: number
          phone?: string
          rsvp?: string
          updated_at?: string
          wedding_id?: string
        }
        Relationships: []
      }
      message_drafts: {
        Row: {
          approved_at: string | null
          approved_by: string | null
          body: string
          change_version: number
          channel: string
          created_at: string
          delivery_status: string
          edited: boolean
          id: string
          recipient_email: string | null
          recipient_key: string
          recipient_kind: string
          recipient_name: string
          recipient_role: string
          source: string
          status: string
          subject: string
          updated_at: string
          wedding_id: string
        }
        Insert: {
          approved_at?: string | null
          approved_by?: string | null
          body: string
          change_version: number
          channel?: string
          created_at?: string
          delivery_status?: string
          edited?: boolean
          id?: string
          recipient_email?: string | null
          recipient_key: string
          recipient_kind: string
          recipient_name: string
          recipient_role?: string
          source: string
          status?: string
          subject: string
          updated_at?: string
          wedding_id: string
        }
        Update: {
          approved_at?: string | null
          approved_by?: string | null
          body?: string
          change_version?: number
          channel?: string
          created_at?: string
          delivery_status?: string
          edited?: boolean
          id?: string
          recipient_email?: string | null
          recipient_key?: string
          recipient_kind?: string
          recipient_name?: string
          recipient_role?: string
          source?: string
          status?: string
          subject?: string
          updated_at?: string
          wedding_id?: string
        }
        Relationships: []
      }
      planner_proposals: {
        Row: {
          applied_version: number | null
          change_new_date: string | null
          change_task_key: string | null
          decision_note: string | null
          revision: number
          affects: string[]
          created_at: string
          decided_at: string | null
          decided_by: string | null
          detail: string
          id: string
          proposed_by: string | null
          proposer_key: string
          proposer_name: string
          status: string
          submitted_on: string
          title: string
          updated_at: string
          wedding_id: string
        }
        Insert: {
          applied_version?: number | null
          change_new_date?: string | null
          change_task_key?: string | null
          decision_note?: string | null
          revision?: number
          affects: string[]
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          detail: string
          id?: string
          proposed_by?: string | null
          proposer_key?: string
          proposer_name?: string
          status?: string
          submitted_on?: string
          title: string
          updated_at?: string
          wedding_id: string
        }
        Update: {
          applied_version?: number | null
          change_new_date?: string | null
          change_task_key?: string | null
          decision_note?: string | null
          revision?: number
          affects?: string[]
          created_at?: string
          decided_at?: string | null
          decided_by?: string | null
          detail?: string
          id?: string
          proposed_by?: string | null
          proposer_key?: string
          proposer_name?: string
          status?: string
          submitted_on?: string
          title?: string
          updated_at?: string
          wedding_id?: string
        }
        Relationships: []
      }
      plan_generations: {
        Row: {
          activated_at: string | null
          activated_by: string | null
          created_at: string
          created_by: string | null
          id: string
          source: string
          status: string
          template_version: string
          wedding_id: string
        }
        Insert: {
          activated_at?: string | null
          activated_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          source: string
          status?: string
          template_version?: string
          wedding_id: string
        }
        Update: {
          activated_at?: string | null
          activated_by?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          source?: string
          status?: string
          template_version?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_generations_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      plan_items: {
        Row: {
          decided_at: string | null
          decided_by: string | null
          decision: string
          generation_id: string
          id: string
          item_key: string
          kind: string
          payload: Json
          proposed: Json
          sort: number
          updated_at: string
          wedding_id: string
        }
        Insert: {
          decided_at?: string | null
          decided_by?: string | null
          decision?: string
          generation_id: string
          id?: string
          item_key: string
          kind: string
          payload: Json
          proposed: Json
          sort?: number
          updated_at?: string
          wedding_id: string
        }
        Update: {
          decided_at?: string | null
          decided_by?: string | null
          decision?: string
          generation_id?: string
          id?: string
          item_key?: string
          kind?: string
          payload?: Json
          proposed?: Json
          sort?: number
          updated_at?: string
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "plan_items_wedding_id_generation_id_fkey"
            columns: ["wedding_id", "generation_id"]
            isOneToOne: false
            referencedRelation: "plan_generations"
            referencedColumns: ["wedding_id", "id"]
          },
        ]
      }
      profiles: {
        Row: {
          created_at: string
          email: string
          full_name: string
          id: string
          updated_at: string
        }
        Insert: {
          created_at?: string
          email: string
          full_name: string
          id: string
          updated_at?: string
        }
        Update: {
          created_at?: string
          email?: string
          full_name?: string
          id?: string
          updated_at?: string
        }
        Relationships: []
      }
      tasks: {
        Row: {
          schedule_flag: string | null
          base_status: string
          category: string
          created_at: string
          deadline: string
          description: string
          due_date: string
          event_id: string | null
          generation_id: string | null
          id: string
          key: string
          milestone: string
          owner_key: string
          owner_name: string
          priority: string
          start_date: string
          title: string
          updated_at: string
          vendor_key: string | null
          version: number
          wedding_id: string
        }
        Insert: {
          schedule_flag?: string | null
          base_status?: string
          category?: string
          created_at?: string
          deadline: string
          description?: string
          due_date: string
          event_id?: string | null
          generation_id?: string | null
          id?: string
          key: string
          milestone?: string
          owner_key: string
          owner_name?: string
          priority?: string
          start_date: string
          title: string
          updated_at?: string
          vendor_key?: string | null
          version?: number
          wedding_id: string
        }
        Update: {
          schedule_flag?: string | null
          base_status?: string
          category?: string
          created_at?: string
          deadline?: string
          description?: string
          due_date?: string
          event_id?: string | null
          generation_id?: string | null
          id?: string
          key?: string
          milestone?: string
          owner_key?: string
          owner_name?: string
          priority?: string
          start_date?: string
          title?: string
          updated_at?: string
          vendor_key?: string | null
          version?: number
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "tasks_generation_id_fkey"
            columns: ["generation_id"]
            isOneToOne: false
            referencedRelation: "plan_generations"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "tasks_wedding_id_event_id_fkey"
            columns: ["wedding_id", "event_id"]
            isOneToOne: false
            referencedRelation: "events"
            referencedColumns: ["wedding_id", "id"]
          },
          {
            foreignKeyName: "tasks_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      vendors: {
        Row: {
          category: string
          contact_name: string
          created_at: string
          deliverables: string[]
          email: string
          event_keys: string[]
          id: string
          key: string
          name: string
          notes: string
          payment_amount_inr: number | null
          payment_due: string | null
          phone: string
          status: string
          updated_at: string
          wedding_id: string
        }
        Insert: {
          category?: string
          contact_name?: string
          created_at?: string
          deliverables?: string[]
          email?: string
          event_keys?: string[]
          id?: string
          key: string
          name: string
          notes?: string
          payment_amount_inr?: number | null
          payment_due?: string | null
          phone?: string
          status?: string
          updated_at?: string
          wedding_id: string
        }
        Update: {
          category?: string
          contact_name?: string
          created_at?: string
          deliverables?: string[]
          email?: string
          event_keys?: string[]
          id?: string
          key?: string
          name?: string
          notes?: string
          payment_amount_inr?: number | null
          payment_due?: string | null
          phone?: string
          status?: string
          updated_at?: string
          wedding_id?: string
        }
        Relationships: []
      }
      wedding_memberships: {
        Row: {
          created_at: string
          display_name: string
          id: string
          invited_email: string | null
          person_key: string | null
          relation: string
          role: Database["public"]["Enums"]["wedding_role"]
          updated_at: string
          user_id: string | null
          wedding_id: string
        }
        Insert: {
          created_at?: string
          display_name?: string
          id?: string
          invited_email?: string | null
          person_key?: string | null
          relation?: string
          role: Database["public"]["Enums"]["wedding_role"]
          updated_at?: string
          user_id?: string | null
          wedding_id: string
        }
        Update: {
          created_at?: string
          display_name?: string
          id?: string
          invited_email?: string | null
          person_key?: string | null
          relation?: string
          role?: Database["public"]["Enums"]["wedding_role"]
          updated_at?: string
          user_id?: string | null
          wedding_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "wedding_memberships_wedding_id_fkey"
            columns: ["wedding_id"]
            isOneToOne: false
            referencedRelation: "weddings"
            referencedColumns: ["id"]
          },
        ]
      }
      weddings: {
        Row: {
          schedule_version: number
          budget_inr: number
          city: string
          couple_names: string
          created_at: string
          created_by: string | null
          guest_count: number
          has_planner: boolean
          id: string
          partner_a: string
          partner_b: string
          planning_mode: string
          seed_key: string | null
          timezone: string
          updated_at: string
          wedding_date: string
        }
        Insert: {
          schedule_version?: number
          budget_inr: number
          city?: string
          couple_names: string
          created_at?: string
          created_by?: string | null
          guest_count: number
          has_planner?: boolean
          id?: string
          partner_a?: string
          partner_b?: string
          planning_mode?: string
          seed_key?: string | null
          timezone?: string
          updated_at?: string
          wedding_date: string
        }
        Update: {
          schedule_version?: number
          budget_inr?: number
          city?: string
          couple_names?: string
          created_at?: string
          created_by?: string | null
          guest_count?: number
          has_planner?: boolean
          id?: string
          partner_a?: string
          partner_b?: string
          planning_mode?: string
          seed_key?: string | null
          timezone?: string
          updated_at?: string
          wedding_date?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      activate_plan: {
        Args: { p_actor: string; p_generation: string }
        Returns: Json
      }
      apply_schedule_change: { Args: { p: Json }; Returns: Json }
      set_task_done: { Args: { p_wedding: string; p_task_key: string; p_done: boolean; p_actor: string }; Returns: Json }
      create_wedding_with_plan: { Args: { p: Json }; Returns: Json }
      is_wedding_member: { Args: { target_wedding: string }; Returns: boolean }
      my_membership: {
        Args: { target_wedding: string }
        Returns: {
          person_key: string
          role: Database["public"]["Enums"]["wedding_role"]
        }[]
      }
    }
    Enums: {
      wedding_role: "Couple" | "Partner" | "Family" | "Planner"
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
      wedding_role: ["Couple", "Partner", "Family", "Planner"],
    },
  },
} as const
