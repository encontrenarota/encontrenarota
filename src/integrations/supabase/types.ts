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
      business_events: {
        Row: {
          business_id: string
          created_at: string
          id: string
          kind: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          kind: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          kind?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_photos: {
        Row: {
          business_id: string
          created_at: string
          id: string
          is_main: boolean
          position: number
          storage_path: string | null
          url: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          is_main?: boolean
          position?: number
          storage_path?: string | null
          url: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          is_main?: boolean
          position?: number
          storage_path?: string | null
          url?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_photos_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_plan_subscriptions: {
        Row: {
          amount: number | null
          business_id: string
          charge_sent_at: string | null
          created_at: string
          expires_at: string
          id: string
          paid_at: string
          plan: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          business_id: string
          charge_sent_at?: string | null
          created_at?: string
          expires_at: string
          id?: string
          paid_at?: string
          plan: string
          whatsapp?: string | null
        }
        Update: {
          amount?: number | null
          business_id?: string
          charge_sent_at?: string | null
          created_at?: string
          expires_at?: string
          id?: string
          paid_at?: string
          plan?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "business_plan_subscriptions_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          address: string | null
          category: string
          city: string
          created_at: string
          description: string | null
          email: string | null
          google_reviews_url: string | null
          hours: NonNullable<Json>
          id: string
          instagram: string | null
          is_sample: boolean
          lat: number | null
          lng: number | null
          maps_url: string | null
          name: string
          owner_id: string | null
          payments: string[]
          phone: string | null
          plan: string
          price_range: string | null
          rejection_reason: string | null
          slug: string
          status: string
          subcategory: string | null
          updated_at: string
          verified: boolean
          website: string | null
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          address?: string | null
          category: string
          city: string
          created_at?: string
          description?: string | null
          email?: string | null
          google_reviews_url?: string | null
          hours?: NonNullable<Json>
          id?: string
          instagram?: string | null
          is_sample?: boolean
          lat?: number | null
          lng?: number | null
          maps_url?: string | null
          name: string
          owner_id?: string | null
          payments?: string[]
          phone?: string | null
          plan?: string
          price_range?: string | null
          rejection_reason?: string | null
          slug: string
          status?: string
          subcategory?: string | null
          updated_at?: string
          verified?: boolean
          website?: string | null
          whatsapp?: string | null
        }
        Update: {
          address?: string | null
          category?: string
          city?: string
          created_at?: string
          description?: string | null
          email?: string | null
          google_reviews_url?: string | null
          hours?: NonNullable<Json>
          id?: string
          instagram?: string | null
          is_sample?: boolean
          lat?: number | null
          lng?: number | null
          maps_url?: string | null
          name?: string
          owner_id?: string | null
          payments?: string[]
          phone?: string | null
          plan?: string
          price_range?: string | null
          rejection_reason?: string | null
          slug?: string
          status?: string
          subcategory?: string | null
          updated_at?: string
          verified?: boolean
          website?: string | null
          whatsapp?: string | null
        }
        Relationships: []
      }
      commercial_banners: {
        Row: {
          amount: number | null
          category: string
          created_at: string
          description: string | null
          expires_at: string
          id: string
          image_url: string
          is_demo: boolean
          mobile_image_url: string | null
          mobile_storage_path: string | null
          paid_at: string | null
          position: number
          starts_at: string
          status: string
          storage_path: string | null
          target_url: string
          title: string
          updated_at: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          amount?: number | null
          category?: string
          created_at?: string
          description?: string | null
          expires_at: string
          id?: string
          image_url: string
          is_demo?: boolean
          mobile_image_url?: string | null
          mobile_storage_path?: string | null
          paid_at?: string | null
          position?: number
          starts_at?: string
          status?: string
          storage_path?: string | null
          target_url: string
          title: string
          updated_at?: string
          whatsapp?: string | null
        }
        Update: {
          amount?: number | null
          category?: string
          created_at?: string
          description?: string | null
          expires_at?: string
          id?: string
          image_url?: string
          is_demo?: boolean
          mobile_image_url?: string | null
          mobile_storage_path?: string | null
          paid_at?: string | null
          position?: number
          starts_at?: string
          status?: string
          storage_path?: string | null
          target_url?: string
          title?: string
          updated_at?: string
          whatsapp?: string | null
        }
        Relationships: []
      }
      plan_interests: {
        Row: {
          business_id: string | null
          created_at: string
          email: string
          id: string
          name: string
          plan: string
          whatsapp: string | null
        }
        ComputedFields: never
        Insert: {
          business_id?: string | null
          created_at?: string
          email: string
          id?: string
          name: string
          plan: string
          whatsapp?: string | null
        }
        Update: {
          business_id?: string | null
          created_at?: string
          email?: string
          id?: string
          name?: string
          plan?: string
          whatsapp?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "plan_interests_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      review_replies: {
        Row: {
          body: string
          business_id: string
          created_at: string
          id: string
          review_id: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body: string
          business_id: string
          created_at?: string
          id?: string
          review_id: string
          updated_at?: string
        }
        Update: {
          body?: string
          business_id?: string
          created_at?: string
          id?: string
          review_id?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_replies_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_replies_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: true
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      review_reports: {
        Row: {
          business_id: string
          created_at: string
          id: string
          reason: string
          review_id: string
          status: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          reason: string
          review_id: string
          status?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          reason?: string
          review_id?: string
          status?: string
        }
        Relationships: [
          {
            foreignKeyName: "review_reports_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "review_reports_review_id_fkey"
            columns: ["review_id"]
            isOneToOne: false
            referencedRelation: "reviews"
            referencedColumns: ["id"]
          },
        ]
      }
      reviews: {
        Row: {
          author_name: string
          business_id: string
          comment: string | null
          created_at: string
          id: string
          rating: number
          user_id: string
        }
        ComputedFields: never
        Insert: {
          author_name?: string
          business_id: string
          comment?: string | null
          created_at?: string
          id?: string
          rating: number
          user_id: string
        }
        Update: {
          author_name?: string
          business_id?: string
          comment?: string | null
          created_at?: string
          id?: string
          rating?: number
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "reviews_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      site_branding: {
        Row: {
          slot: string
          storage_path: string
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          slot: string
          storage_path: string
          updated_at?: string
          url: string
        }
        Update: {
          slot?: string
          storage_path?: string
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
      site_pages: {
        Row: {
          body: string
          slug: string
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          body?: string
          slug: string
          title: string
          updated_at?: string
        }
        Update: {
          body?: string
          slug?: string
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      subcategories: {
        Row: {
          category: string
          created_at: string
          id: string
          name: string
          position: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          category: string
          created_at?: string
          id?: string
          name: string
          position?: number
          slug: string
        }
        Update: {
          category?: string
          created_at?: string
          id?: string
          name?: string
          position?: number
          slug?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      admin_transfer_business: {
        Args: { _business_id: string; _email: string }
        Returns: string
      }
      expire_business_plan_subscriptions: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      expire_commercial_banners: {
        Args: Record<PropertyKey, never>
        Returns: number
      }
      get_business_event_report: {
        Args: { _business_id: string; _days: number }
        Returns: Json
      }
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
      is_business_owner: { Args: { _business_id: string }; Returns: boolean }
      is_business_published: {
        Args: { _business_id: string }
        Returns: boolean
      }
    }
    Enums: {
      app_role: "admin" | "user"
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
      app_role: ["admin", "user"],
    },
  },
} as const
