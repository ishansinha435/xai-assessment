/**
 * Database types for Grok SDR System
 * 
 * These types match the Supabase schema defined in supabase/migrations/001_initial_schema.sql
 * 
 * Note: These are manually maintained. For automatic generation, use:
 *   npx supabase gen types typescript --project-id shenjwmlucrkfwnwsqdz > src/types/database.ts
 */

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      leads: {
        Row: {
          id: string
          owner_id: string
          full_name: string
          email: string
          company: string
          title: string | null
          linkedin_url: string | null
          source: string | null
          stage: string
          score: number | null
          last_qualified_at: string | null
          notes: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          full_name: string
          email: string
          company: string
          title?: string | null
          linkedin_url?: string | null
          source?: string | null
          stage?: string
          score?: number | null
          last_qualified_at?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          full_name?: string
          email?: string
          company?: string
          title?: string | null
          linkedin_url?: string | null
          source?: string | null
          stage?: string
          score?: number | null
          last_qualified_at?: string | null
          notes?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      activities: {
        Row: {
          id: string
          owner_id: string
          lead_id: string
          type: string
          payload: Json
          status: string
          model: string | null
          latency_ms: number | null
          tokens_in: number | null
          tokens_out: number | null
          cost_est_usd: number | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          lead_id: string
          type: string
          payload: Json
          status: string
          model?: string | null
          latency_ms?: number | null
          tokens_in?: number | null
          tokens_out?: number | null
          cost_est_usd?: number | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          lead_id?: string
          type?: string
          payload?: Json
          status?: string
          model?: string | null
          latency_ms?: number | null
          tokens_in?: number | null
          tokens_out?: number | null
          cost_est_usd?: number | null
          created_at?: string
        }
      }
      eval_cases: {
        Row: {
          id: string
          owner_id: string
          name: string
          category: string
          input: Json
          expected: Json
          notes: string | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          name: string
          category: string
          input: Json
          expected: Json
          notes?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          name?: string
          category?: string
          input?: Json
          expected?: Json
          notes?: string | null
          created_at?: string
        }
      }
      eval_results: {
        Row: {
          id: string
          owner_id: string
          case_id: string
          model: string
          output: Json
          scores: Json
          latency_ms: number | null
          tokens_in: number | null
          tokens_out: number | null
          cost_est_usd: number | null
          failure_tags: string[] | null
          created_at: string
        }
        Insert: {
          id?: string
          owner_id: string
          case_id: string
          model: string
          output: Json
          scores: Json
          latency_ms?: number | null
          tokens_in?: number | null
          tokens_out?: number | null
          cost_est_usd?: number | null
          failure_tags?: string[] | null
          created_at?: string
        }
        Update: {
          id?: string
          owner_id?: string
          case_id?: string
          model?: string
          output?: Json
          scores?: Json
          latency_ms?: number | null
          tokens_in?: number | null
          tokens_out?: number | null
          cost_est_usd?: number | null
          failure_tags?: string[] | null
          created_at?: string
        }
      }
    }
    Views: {}
    Functions: {}
    Enums: {}
  }
}

// Helper types for application use
export type Lead = Database['public']['Tables']['leads']['Row']
export type LeadInsert = Database['public']['Tables']['leads']['Insert']
export type LeadUpdate = Database['public']['Tables']['leads']['Update']

export type Activity = Database['public']['Tables']['activities']['Row']
export type ActivityInsert = Database['public']['Tables']['activities']['Insert']

export type EvalCase = Database['public']['Tables']['eval_cases']['Row']
export type EvalCaseInsert = Database['public']['Tables']['eval_cases']['Insert']

export type EvalResult = Database['public']['Tables']['eval_results']['Row']
export type EvalResultInsert = Database['public']['Tables']['eval_results']['Insert']

// Pipeline stages
export const LEAD_STAGES = ['new', 'qualified', 'outreach', 'meeting', 'closed_won', 'closed_lost'] as const
export type LeadStage = typeof LEAD_STAGES[number]

// Activity types
export const ACTIVITY_TYPES = [
  'lead_created',
  'stage_changed',
  'note_added',
  'grok_qualify',
  'grok_score',
  'grok_outreach',
  'eval_run',
  'degraded_mode'
] as const
export type ActivityType = typeof ACTIVITY_TYPES[number]

// Activity status
export const ACTIVITY_STATUSES = ['success', 'failed', 'degraded'] as const
export type ActivityStatus = typeof ACTIVITY_STATUSES[number]

// Eval categories
export const EVAL_CATEGORIES = ['qualification', 'outreach', 'edge_case', 'ambiguity'] as const
export type EvalCategory = typeof EVAL_CATEGORIES[number]
