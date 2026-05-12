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
    PostgrestVersion: "14.1"
  }
  public: {
    Tables: {
      applications: {
        Row: {
          address_city: string | null
          address_standardized: string | null
          address_state: string | null
          address_street1: string | null
          address_street2: string | null
          address_zip: string | null
          application_number: string
          assigned_to: string | null
          child_dob: string | null
          child_name: string
          created_at: string
          id: string
          parent_email: string | null
          parent_name: string
          priority: string | null
          region: string | null
          status: string
          submitted_at: string
          updated_at: string
        }
        Insert: {
          address_city?: string | null
          address_standardized?: string | null
          address_state?: string | null
          address_street1?: string | null
          address_street2?: string | null
          address_zip?: string | null
          application_number: string
          assigned_to?: string | null
          child_dob?: string | null
          child_name: string
          created_at?: string
          id?: string
          parent_email?: string | null
          parent_name: string
          priority?: string | null
          region?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Update: {
          address_city?: string | null
          address_standardized?: string | null
          address_state?: string | null
          address_street1?: string | null
          address_street2?: string | null
          address_zip?: string | null
          application_number?: string
          assigned_to?: string | null
          child_dob?: string | null
          child_name?: string
          created_at?: string
          id?: string
          parent_email?: string | null
          parent_name?: string
          priority?: string | null
          region?: string | null
          status?: string
          submitted_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      audit_batches: {
        Row: {
          batch_number: string
          completed_at: string | null
          created_at: string
          created_by: string | null
          id: string
          population_end_date: string
          population_start_date: string
          random_seed: string | null
          region: string | null
          sample_percentage: number | null
          sample_size: number
          status: string
          total_population: number
          updated_at: string
        }
        Insert: {
          batch_number: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          population_end_date: string
          population_start_date: string
          random_seed?: string | null
          region?: string | null
          sample_percentage?: number | null
          sample_size: number
          status?: string
          total_population: number
          updated_at?: string
        }
        Update: {
          batch_number?: string
          completed_at?: string | null
          created_at?: string
          created_by?: string | null
          id?: string
          population_end_date?: string
          population_start_date?: string
          random_seed?: string | null
          region?: string | null
          sample_percentage?: number | null
          sample_size?: number
          status?: string
          total_population?: number
          updated_at?: string
        }
        Relationships: []
      }
      audit_log: {
        Row: {
          action: string
          details: Json | null
          entity_id: string | null
          entity_type: string
          id: string
          ip_address: string | null
          timestamp: string
          user_id: string | null
          user_name: string | null
        }
        Insert: {
          action: string
          details?: Json | null
          entity_id?: string | null
          entity_type: string
          id?: string
          ip_address?: string | null
          timestamp?: string
          user_id?: string | null
          user_name?: string | null
        }
        Update: {
          action?: string
          details?: Json | null
          entity_id?: string | null
          entity_type?: string
          id?: string
          ip_address?: string | null
          timestamp?: string
          user_id?: string | null
          user_name?: string | null
        }
        Relationships: []
      }
      document_decisions: {
        Row: {
          ai_assist_snapshot: Json | null
          created_at: string
          decision: Database["public"]["Enums"]["decision_type"]
          document_id: string
          extracted_fields_snapshot: Json | null
          id: string
          reason_codes: string[] | null
          reviewer_id: string | null
          reviewer_notes: string | null
          validation_results_snapshot: Json | null
        }
        Insert: {
          ai_assist_snapshot?: Json | null
          created_at?: string
          decision: Database["public"]["Enums"]["decision_type"]
          document_id: string
          extracted_fields_snapshot?: Json | null
          id?: string
          reason_codes?: string[] | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          validation_results_snapshot?: Json | null
        }
        Update: {
          ai_assist_snapshot?: Json | null
          created_at?: string
          decision?: Database["public"]["Enums"]["decision_type"]
          document_id?: string
          extracted_fields_snapshot?: Json | null
          id?: string
          reason_codes?: string[] | null
          reviewer_id?: string | null
          reviewer_notes?: string | null
          validation_results_snapshot?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "document_decisions_document_id_fkey"
            columns: ["document_id"]
            isOneToOne: false
            referencedRelation: "documents"
            referencedColumns: ["id"]
          },
        ]
      }
      documents: {
        Row: {
          address_raw: string | null
          address_standardized: string | null
          address_validation_notes: string | null
          address_validation_status:
            | Database["public"]["Enums"]["validation_status"]
            | null
          application_id: string | null
          classification_processed_at: string | null
          classification_rationale: string | null
          created_at: string
          doc_type:
            | Database["public"]["Enums"]["doc_classification_type"]
            | null
          doc_type_confidence: number | null
          extracted_fields: Json | null
          extraction_processed_at: string | null
          file_hash: string | null
          file_name: string
          file_path: string
          file_size: number | null
          id: string
          intake_channel: string
          intake_timestamp: string
          intake_user_id: string | null
          mime_type: string
          ocr_blocks: Json | null
          ocr_processed_at: string | null
          ocr_text: string | null
          overall_confidence: number | null
          page_count: number | null
          page_images: Json | null
          processing_completed_at: string | null
          processing_error: string | null
          processing_started_at: string | null
          processing_status: string | null
          quality_flags: string[] | null
          reason_code: string | null
          review_notes: string | null
          review_priority: Database["public"]["Enums"]["review_priority"] | null
          reviewed_at: string | null
          reviewed_by: string | null
          source_notes: string | null
          status: string
          updated_at: string
          validation_results: Json | null
          version_history: Json | null
        }
        Insert: {
          address_raw?: string | null
          address_standardized?: string | null
          address_validation_notes?: string | null
          address_validation_status?:
            | Database["public"]["Enums"]["validation_status"]
            | null
          application_id?: string | null
          classification_processed_at?: string | null
          classification_rationale?: string | null
          created_at?: string
          doc_type?:
            | Database["public"]["Enums"]["doc_classification_type"]
            | null
          doc_type_confidence?: number | null
          extracted_fields?: Json | null
          extraction_processed_at?: string | null
          file_hash?: string | null
          file_name: string
          file_path: string
          file_size?: number | null
          id?: string
          intake_channel?: string
          intake_timestamp?: string
          intake_user_id?: string | null
          mime_type: string
          ocr_blocks?: Json | null
          ocr_processed_at?: string | null
          ocr_text?: string | null
          overall_confidence?: number | null
          page_count?: number | null
          page_images?: Json | null
          processing_completed_at?: string | null
          processing_error?: string | null
          processing_started_at?: string | null
          processing_status?: string | null
          quality_flags?: string[] | null
          reason_code?: string | null
          review_notes?: string | null
          review_priority?:
            | Database["public"]["Enums"]["review_priority"]
            | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_notes?: string | null
          status?: string
          updated_at?: string
          validation_results?: Json | null
          version_history?: Json | null
        }
        Update: {
          address_raw?: string | null
          address_standardized?: string | null
          address_validation_notes?: string | null
          address_validation_status?:
            | Database["public"]["Enums"]["validation_status"]
            | null
          application_id?: string | null
          classification_processed_at?: string | null
          classification_rationale?: string | null
          created_at?: string
          doc_type?:
            | Database["public"]["Enums"]["doc_classification_type"]
            | null
          doc_type_confidence?: number | null
          extracted_fields?: Json | null
          extraction_processed_at?: string | null
          file_hash?: string | null
          file_name?: string
          file_path?: string
          file_size?: number | null
          id?: string
          intake_channel?: string
          intake_timestamp?: string
          intake_user_id?: string | null
          mime_type?: string
          ocr_blocks?: Json | null
          ocr_processed_at?: string | null
          ocr_text?: string | null
          overall_confidence?: number | null
          page_count?: number | null
          page_images?: Json | null
          processing_completed_at?: string | null
          processing_error?: string | null
          processing_started_at?: string | null
          processing_status?: string | null
          quality_flags?: string[] | null
          reason_code?: string | null
          review_notes?: string | null
          review_priority?:
            | Database["public"]["Enums"]["review_priority"]
            | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          source_notes?: string | null
          status?: string
          updated_at?: string
          validation_results?: Json | null
          version_history?: Json | null
        }
        Relationships: [
          {
            foreignKeyName: "fk_documents_application"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      eligibility_checklists: {
        Row: {
          application_id: string
          completed_at: string | null
          completed_by: string | null
          created_at: string
          id: string
          items: Json | null
          updated_at: string
        }
        Insert: {
          application_id: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          items?: Json | null
          updated_at?: string
        }
        Update: {
          application_id?: string
          completed_at?: string | null
          completed_by?: string | null
          created_at?: string
          id?: string
          items?: Json | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "eligibility_checklists_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
      providers: {
        Row: {
          accreditation_expiry: string | null
          accreditation_status: string | null
          address_city: string | null
          address_state: string | null
          address_street1: string | null
          address_street2: string | null
          address_zip: string | null
          compliance_checklist: Json | null
          contact_email: string | null
          contact_phone: string | null
          created_at: string
          id: string
          last_audit_date: string | null
          name: string
          status: string
          total_amount: number | null
          total_transactions: number | null
          type: string
          updated_at: string
          website: string | null
        }
        Insert: {
          accreditation_expiry?: string | null
          accreditation_status?: string | null
          address_city?: string | null
          address_state?: string | null
          address_street1?: string | null
          address_street2?: string | null
          address_zip?: string | null
          compliance_checklist?: Json | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          last_audit_date?: string | null
          name: string
          status?: string
          total_amount?: number | null
          total_transactions?: number | null
          type: string
          updated_at?: string
          website?: string | null
        }
        Update: {
          accreditation_expiry?: string | null
          accreditation_status?: string | null
          address_city?: string | null
          address_state?: string | null
          address_street1?: string | null
          address_street2?: string | null
          address_zip?: string | null
          compliance_checklist?: Json | null
          contact_email?: string | null
          contact_phone?: string | null
          created_at?: string
          id?: string
          last_audit_date?: string | null
          name?: string
          status?: string
          total_amount?: number | null
          total_transactions?: number | null
          type?: string
          updated_at?: string
          website?: string | null
        }
        Relationships: []
      }
      transactions: {
        Row: {
          amount: number
          application_id: string | null
          audit_batch_id: string | null
          audit_findings: Json | null
          audit_status: string | null
          audited_at: string | null
          audited_by: string | null
          category: string
          created_at: string
          description: string | null
          id: string
          provider_id: string | null
          provider_name: string
          reason_code: string | null
          receipt_confidence: number | null
          receipt_extracted_fields: Json | null
          receipt_file_name: string | null
          receipt_file_path: string | null
          receipt_mime_type: string | null
          receipt_quality_flags: string[] | null
          receipt_validation_results: Json | null
          request_date: string
          review_notes: string | null
          reviewed_at: string | null
          reviewed_by: string | null
          status: string
          updated_at: string
        }
        Insert: {
          amount: number
          application_id?: string | null
          audit_batch_id?: string | null
          audit_findings?: Json | null
          audit_status?: string | null
          audited_at?: string | null
          audited_by?: string | null
          category: string
          created_at?: string
          description?: string | null
          id?: string
          provider_id?: string | null
          provider_name: string
          reason_code?: string | null
          receipt_confidence?: number | null
          receipt_extracted_fields?: Json | null
          receipt_file_name?: string | null
          receipt_file_path?: string | null
          receipt_mime_type?: string | null
          receipt_quality_flags?: string[] | null
          receipt_validation_results?: Json | null
          request_date?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Update: {
          amount?: number
          application_id?: string | null
          audit_batch_id?: string | null
          audit_findings?: Json | null
          audit_status?: string | null
          audited_at?: string | null
          audited_by?: string | null
          category?: string
          created_at?: string
          description?: string | null
          id?: string
          provider_id?: string | null
          provider_name?: string
          reason_code?: string | null
          receipt_confidence?: number | null
          receipt_extracted_fields?: Json | null
          receipt_file_name?: string | null
          receipt_file_path?: string | null
          receipt_mime_type?: string | null
          receipt_quality_flags?: string[] | null
          receipt_validation_results?: Json | null
          request_date?: string
          review_notes?: string | null
          reviewed_at?: string | null
          reviewed_by?: string | null
          status?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_application_id_fkey"
            columns: ["application_id"]
            isOneToOne: false
            referencedRelation: "applications"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      decision_type: "accept" | "reject" | "needs_info"
      doc_classification_type:
        | "utility_bill"
        | "lease_mortgage"
        | "drivers_license"
        | "state_id"
        | "voter_registration"
        | "government_letter"
        | "affidavit"
        | "irs_transcript"
        | "w2"
        | "pay_stub"
        | "iep_504"
        | "birth_certificate"
        | "naturalization_cert"
        | "consular_report"
        | "us_passport"
        | "permanent_resident_card"
        | "immigration_order"
        | "dhs_documentation"
        | "other"
      review_priority: "high" | "medium" | "low"
      validation_status:
        | "valid"
        | "invalid"
        | "partial"
        | "not_found"
        | "pending"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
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
      decision_type: ["accept", "reject", "needs_info"],
      doc_classification_type: [
        "utility_bill",
        "lease_mortgage",
        "drivers_license",
        "state_id",
        "voter_registration",
        "government_letter",
        "affidavit",
        "irs_transcript",
        "w2",
        "pay_stub",
        "iep_504",
        "birth_certificate",
        "naturalization_cert",
        "consular_report",
        "us_passport",
        "permanent_resident_card",
        "immigration_order",
        "dhs_documentation",
        "other",
      ],
      review_priority: ["high", "medium", "low"],
      validation_status: [
        "valid",
        "invalid",
        "partial",
        "not_found",
        "pending",
      ],
    },
  },
} as const
