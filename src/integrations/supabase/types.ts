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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      chat_cancellations: {
        Row: {
          confirmed_at: string | null
          conversation_id: string | null
          created_at: string
          email_status: string | null
          error: string | null
          expires_at: string
          finished_at: string | null
          gelato_order_id: string | null
          gelato_result: string | null
          gelato_status: string | null
          id: string
          order_name: string
          shopify_order_id: string | null
          shopify_result: string | null
          status: string
          visitor_hash: string | null
        }
        ComputedFields: never
        Insert: {
          confirmed_at?: string | null
          conversation_id?: string | null
          created_at?: string
          email_status?: string | null
          error?: string | null
          expires_at: string
          finished_at?: string | null
          gelato_order_id?: string | null
          gelato_result?: string | null
          gelato_status?: string | null
          id?: string
          order_name: string
          shopify_order_id?: string | null
          shopify_result?: string | null
          status?: string
          visitor_hash?: string | null
        }
        Update: {
          confirmed_at?: string | null
          conversation_id?: string | null
          created_at?: string
          email_status?: string | null
          error?: string | null
          expires_at?: string
          finished_at?: string | null
          gelato_order_id?: string | null
          gelato_result?: string | null
          gelato_status?: string | null
          id?: string
          order_name?: string
          shopify_order_id?: string | null
          shopify_result?: string | null
          status?: string
          visitor_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_cancellations_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_conversations: {
        Row: {
          cache_read_tokens: number
          cache_write_tokens: number
          cleared_at: string | null
          country: string | null
          escalated: boolean
          id: string
          input_tokens: number
          last_message_at: string
          locale: string
          message_count: number
          model: string | null
          order_lookups: number
          output_tokens: number
          page_path: string | null
          products_shown: string[]
          started_at: string
          visitor_hash: string | null
        }
        ComputedFields: never
        Insert: {
          cache_read_tokens?: number
          cache_write_tokens?: number
          cleared_at?: string | null
          country?: string | null
          escalated?: boolean
          id?: string
          input_tokens?: number
          last_message_at?: string
          locale?: string
          message_count?: number
          model?: string | null
          order_lookups?: number
          output_tokens?: number
          page_path?: string | null
          products_shown?: string[]
          started_at?: string
          visitor_hash?: string | null
        }
        Update: {
          cache_read_tokens?: number
          cache_write_tokens?: number
          cleared_at?: string | null
          country?: string | null
          escalated?: boolean
          id?: string
          input_tokens?: number
          last_message_at?: string
          locale?: string
          message_count?: number
          model?: string | null
          order_lookups?: number
          output_tokens?: number
          page_path?: string | null
          products_shown?: string[]
          started_at?: string
          visitor_hash?: string | null
        }
        Relationships: []
      }
      chat_knowledge: {
        Row: {
          content: NonNullable<Json>
          key: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          content: NonNullable<Json>
          key: string
          updated_at?: string
        }
        Update: {
          content?: NonNullable<Json>
          key?: string
          updated_at?: string
        }
        Relationships: []
      }
      chat_messages: {
        Row: {
          api_content: Json | null
          cards: Json | null
          content: string
          conversation_id: string
          created_at: string
          id: number
          role: string
        }
        ComputedFields: never
        Insert: {
          api_content?: Json | null
          cards?: Json | null
          content?: string
          conversation_id: string
          created_at?: string
          id?: never
          role: string
        }
        Update: {
          api_content?: Json | null
          cards?: Json | null
          content?: string
          conversation_id?: string
          created_at?: string
          id?: never
          role?: string
        }
        Relationships: [
          {
            foreignKeyName: "chat_messages_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      chat_rate: {
        Row: {
          bucket: string
          count: number
          expires_at: string
        }
        ComputedFields: never
        Insert: {
          bucket: string
          count?: number
          expires_at: string
        }
        Update: {
          bucket?: string
          count?: number
          expires_at?: string
        }
        Relationships: []
      }
      chat_reports: {
        Row: {
          created_at: string
          id: string
          kind: string
          period_end: string
          period_start: string
          report: string
          stats: NonNullable<Json>
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          kind: string
          period_end: string
          period_start: string
          report?: string
          stats?: NonNullable<Json>
        }
        Update: {
          created_at?: string
          id?: string
          kind?: string
          period_end?: string
          period_start?: string
          report?: string
          stats?: NonNullable<Json>
        }
        Relationships: []
      }
      chat_tickets: {
        Row: {
          conversation_id: string | null
          country: string | null
          created_at: string
          email: string
          email_error: string | null
          email_status: string
          id: string
          locale: string | null
          message: string
          name: string
          order_number: string | null
          topic: string
          transcript: string | null
          visitor_hash: string | null
        }
        ComputedFields: never
        Insert: {
          conversation_id?: string | null
          country?: string | null
          created_at?: string
          email: string
          email_error?: string | null
          email_status?: string
          id?: string
          locale?: string | null
          message: string
          name: string
          order_number?: string | null
          topic?: string
          transcript?: string | null
          visitor_hash?: string | null
        }
        Update: {
          conversation_id?: string | null
          country?: string | null
          created_at?: string
          email?: string
          email_error?: string | null
          email_status?: string
          id?: string
          locale?: string | null
          message?: string
          name?: string
          order_number?: string | null
          topic?: string
          transcript?: string | null
          visitor_hash?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "chat_tickets_conversation_id_fkey"
            columns: ["conversation_id"]
            isOneToOne: false
            referencedRelation: "chat_conversations"
            referencedColumns: ["id"]
          },
        ]
      }
      editor_events: {
        Row: {
          design_id: string | null
          handle: string | null
          id: number
          payload: NonNullable<Json>
          product_type: string | null
          session_key: string
          ts: string
          type: string
        }
        ComputedFields: never
        Insert: {
          design_id?: string | null
          handle?: string | null
          id?: never
          payload?: NonNullable<Json>
          product_type?: string | null
          session_key: string
          ts?: string
          type: string
        }
        Update: {
          design_id?: string | null
          handle?: string | null
          id?: never
          payload?: NonNullable<Json>
          product_type?: string | null
          session_key?: string
          ts?: string
          type?: string
        }
        Relationships: []
      }
      editor_sessions: {
        Row: {
          country: string | null
          created_at: string
          device: string | null
          email: string | null
          email_linked_at: string | null
          embedded: boolean | null
          first_handle: string | null
          id: string
          last_seen_at: string
          locale: string | null
          session_key: string
        }
        ComputedFields: never
        Insert: {
          country?: string | null
          created_at?: string
          device?: string | null
          email?: string | null
          email_linked_at?: string | null
          embedded?: boolean | null
          first_handle?: string | null
          id?: string
          last_seen_at?: string
          locale?: string | null
          session_key: string
        }
        Update: {
          country?: string | null
          created_at?: string
          device?: string | null
          email?: string | null
          email_linked_at?: string | null
          embedded?: boolean | null
          first_handle?: string | null
          id?: string
          last_seen_at?: string
          locale?: string | null
          session_key?: string
        }
        Relationships: []
      }
      gelato_orders: {
        Row: {
          carrier: string | null
          created_at: string
          delivered_at: string | null
          error: string | null
          fulfilled_at: string | null
          gelato_order_id: string | null
          id: string
          last_status: string | null
          payload: Json | null
          raw: Json | null
          shopify_fulfillment_gid: string | null
          shopify_order_gid: string | null
          shopify_order_id: string
          shopify_order_name: string | null
          status: string
          tracking_code: string | null
          tracking_url: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          carrier?: string | null
          created_at?: string
          delivered_at?: string | null
          error?: string | null
          fulfilled_at?: string | null
          gelato_order_id?: string | null
          id?: string
          last_status?: string | null
          payload?: Json | null
          raw?: Json | null
          shopify_fulfillment_gid?: string | null
          shopify_order_gid?: string | null
          shopify_order_id: string
          shopify_order_name?: string | null
          status?: string
          tracking_code?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Update: {
          carrier?: string | null
          created_at?: string
          delivered_at?: string | null
          error?: string | null
          fulfilled_at?: string | null
          gelato_order_id?: string | null
          id?: string
          last_status?: string | null
          payload?: Json | null
          raw?: Json | null
          shopify_fulfillment_gid?: string | null
          shopify_order_gid?: string | null
          shopify_order_id?: string
          shopify_order_name?: string | null
          status?: string
          tracking_code?: string | null
          tracking_url?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      generation_feedback: {
        Row: {
          comment: string | null
          created_at: string
          design_id: string
          handle: string | null
          id: string
          provider: string | null
          rating: string
          session_key: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          design_id: string
          handle?: string | null
          id?: string
          provider?: string | null
          rating: string
          session_key?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          design_id?: string
          handle?: string | null
          id?: string
          provider?: string | null
          rating?: string
          session_key?: string | null
        }
        Relationships: []
      }
      generations: {
        Row: {
          completed_at: string | null
          created_at: string
          design_id: string | null
          duration_ms: number | null
          error: string | null
          handle: string | null
          id: string
          input_image_url: string | null
          input_image_urls: Json | null
          layer_id: string | null
          output_image_url: string | null
          provider: string | null
          reference_image_url: string | null
          session_key: string | null
          status: string
          style_id: string | null
          style_label: string | null
          subject_kind: string | null
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          design_id?: string | null
          duration_ms?: number | null
          error?: string | null
          handle?: string | null
          id?: string
          input_image_url?: string | null
          input_image_urls?: Json | null
          layer_id?: string | null
          output_image_url?: string | null
          provider?: string | null
          reference_image_url?: string | null
          session_key?: string | null
          status?: string
          style_id?: string | null
          style_label?: string | null
          subject_kind?: string | null
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          design_id?: string | null
          duration_ms?: number | null
          error?: string | null
          handle?: string | null
          id?: string
          input_image_url?: string | null
          input_image_urls?: Json | null
          layer_id?: string | null
          output_image_url?: string | null
          provider?: string | null
          reference_image_url?: string | null
          session_key?: string | null
          status?: string
          style_id?: string | null
          style_label?: string | null
          subject_kind?: string | null
        }
        Relationships: []
      }
      product_configs: {
        Row: {
          category_gid: string | null
          created_at: string
          description_html: string | null
          enabled_product_types: string[]
          gelato_sku_map: NonNullable<Json>
          id: string
          is_consolidated: boolean
          is_freeform: boolean
          layouts: NonNullable<Json>
          map_styles: NonNullable<Json>
          product_type: string
          sales_channels: string[]
          seo_description: string | null
          seo_title: string | null
          shopify_handle: string
          sizes: NonNullable<Json>
          status: string
          tags: string[]
          template: NonNullable<Json>
          template_slug: string | null
          text_config: NonNullable<Json>
          title: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          category_gid?: string | null
          created_at?: string
          description_html?: string | null
          enabled_product_types?: string[]
          gelato_sku_map?: NonNullable<Json>
          id?: string
          is_consolidated?: boolean
          is_freeform?: boolean
          layouts?: NonNullable<Json>
          map_styles?: NonNullable<Json>
          product_type: string
          sales_channels?: string[]
          seo_description?: string | null
          seo_title?: string | null
          shopify_handle: string
          sizes?: NonNullable<Json>
          status?: string
          tags?: string[]
          template?: NonNullable<Json>
          template_slug?: string | null
          text_config?: NonNullable<Json>
          title: string
          updated_at?: string
        }
        Update: {
          category_gid?: string | null
          created_at?: string
          description_html?: string | null
          enabled_product_types?: string[]
          gelato_sku_map?: NonNullable<Json>
          id?: string
          is_consolidated?: boolean
          is_freeform?: boolean
          layouts?: NonNullable<Json>
          map_styles?: NonNullable<Json>
          product_type?: string
          sales_channels?: string[]
          seo_description?: string | null
          seo_title?: string | null
          shopify_handle?: string
          sizes?: NonNullable<Json>
          status?: string
          tags?: string[]
          template?: NonNullable<Json>
          template_slug?: string | null
          text_config?: NonNullable<Json>
          title?: string
          updated_at?: string
        }
        Relationships: []
      }
      reference_face_boxes: {
        Row: {
          boxes: NonNullable<Json>
          detected_at: string
          provider: string | null
          reference_url: string
        }
        ComputedFields: never
        Insert: {
          boxes: NonNullable<Json>
          detected_at?: string
          provider?: string | null
          reference_url: string
        }
        Update: {
          boxes?: NonNullable<Json>
          detected_at?: string
          provider?: string | null
          reference_url?: string
        }
        Relationships: []
      }
      shopify_app_installations: {
        Row: {
          access_token: string
          id: string
          installed_at: string
          scopes: string
          shop_domain: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          access_token: string
          id?: string
          installed_at?: string
          scopes: string
          shop_domain: string
          updated_at?: string
        }
        Update: {
          access_token?: string
          id?: string
          installed_at?: string
          scopes?: string
          shop_domain?: string
          updated_at?: string
        }
        Relationships: []
      }
      shopify_sync_state: {
        Row: {
          created_at: string
          id: string
          last_synced_at: string | null
          last_synced_payload: NonNullable<Json>
          product_config_id: string
          shopify_product_id: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          last_synced_at?: string | null
          last_synced_payload?: NonNullable<Json>
          product_config_id: string
          shopify_product_id?: string | null
          updated_at?: string
        }
        Update: {
          created_at?: string
          id?: string
          last_synced_at?: string | null
          last_synced_payload?: NonNullable<Json>
          product_config_id?: string
          shopify_product_id?: string | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "shopify_sync_state_product_config_id_fkey"
            columns: ["product_config_id"]
            isOneToOne: true
            referencedRelation: "product_configs"
            referencedColumns: ["id"]
          },
        ]
      }
      subscribers: {
        Row: {
          created_at: string
          email: string
          locale: string | null
          newsletter_consent: boolean
          newsletter_consent_at: string | null
          shopify_customer_id: string | null
          shopify_synced_at: string | null
          source_session_key: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          email: string
          locale?: string | null
          newsletter_consent?: boolean
          newsletter_consent_at?: string | null
          shopify_customer_id?: string | null
          shopify_synced_at?: string | null
          source_session_key?: string | null
        }
        Update: {
          created_at?: string
          email?: string
          locale?: string | null
          newsletter_consent?: boolean
          newsletter_consent_at?: string | null
          shopify_customer_id?: string | null
          shopify_synced_at?: string | null
          source_session_key?: string | null
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      chat_conversation_touch: {
        Args: {
          p_cache_read: number
          p_cache_write: number
          p_id: string
          p_input: number
          p_messages: number
          p_model: string
          p_order_lookups: number
          p_output: number
          p_products: string[]
        }
        Returns: undefined
      }
      chat_rate_hit: {
        Args: { p_bucket: string; p_max: number; p_ttl_seconds: number }
        Returns: boolean
      }
      sync_last_seen: { Args: Record<PropertyKey, never>; Returns: undefined }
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
