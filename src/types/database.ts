export type UserRole = 'customer' | 'admin';

/* ---------- Enums (match migrations 0004) ---------- */
export type ManagementFeeMode = 'fixed_monthly' | 'performance' | 'hybrid' | 'custom';
export type FeePeriod = 'monthly' | 'quarterly' | 'yearly';
export type ReportFrequency = 'weekly' | 'biweekly' | 'monthly';
export type SubscriptionRequestStatus = 'pending' | 'needs_info' | 'approved' | 'rejected' | 'cancelled';
export type SubscriptionStatus = 'pending' | 'active' | 'paused' | 'ended' | 'cancelled';
export type TradingAccountStatus = 'pending_setup' | 'managed' | 'paused' | 'closed';
export type AccountPlatform = 'mt4' | 'mt5' | 'ctrader' | 'other' | 'unknown';
export type TradeSide = 'buy' | 'sell';
export type InstrumentCategory = 'metal' | 'index' | 'futures' | 'forex' | 'other';
export type FinancialEntryType =
  | 'deposit'
  | 'withdrawal'
  | 'management_fee'
  | 'performance_fee'
  | 'subscription_fee'
  | 'adjustment_credit'
  | 'adjustment_debit'
  | 'trade_result';
export type FinancialDirection = 'credit' | 'debit';
export type WithdrawalStatus = 'pending' | 'approved' | 'processing' | 'completed' | 'rejected' | 'cancelled';
export type ReportPeriodType = 'weekly' | 'monthly' | 'quarterly';
export type ReviewStatus = 'pending' | 'approved' | 'hidden' | 'rejected';
export type TicketStatus = 'open' | 'pending' | 'answered' | 'closed';

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type Money = number; // USD, 2 decimals — no floats enter calculations

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          phone: string | null;
          business_name: string | null;
          role: UserRole;
          preferred_locale: string | null;
          created_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          phone?: string | null;
          business_name?: string | null;
          role?: UserRole;
          preferred_locale?: string | null;
          created_at?: string;
        };
        Update: {
          full_name?: string | null;
          phone?: string | null;
          business_name?: string | null;
          preferred_locale?: string | null;
        };
        Relationships: [];
      };
      management_plans: {
        Row: {
          id: string;
          slug: string;
          name_ar: string;
          name_en: string;
          description_ar: string | null;
          description_en: string | null;
          min_capital: number | null;
          currency: string;
          fee_mode: ManagementFeeMode;
          management_fee_amount: number | null;
          management_fee_period: FeePeriod | null;
          performance_fee_pct: number | null;
          report_frequency: ReportFrequency | null;
          features_ar: Json | null;
          features_en: Json | null;
          is_active: boolean;
          is_featured: boolean;
          sort_order: number;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          slug: string;
          name_ar: string;
          name_en: string;
          description_ar?: string | null;
          description_en?: string | null;
          min_capital?: number | null;
          currency?: string;
          fee_mode?: ManagementFeeMode;
          management_fee_amount?: number | null;
          management_fee_period?: FeePeriod | null;
          performance_fee_pct?: number | null;
          report_frequency?: ReportFrequency | null;
          features_ar?: Json | null;
          features_en?: Json | null;
          is_active?: boolean;
          is_featured?: boolean;
          sort_order?: number;
        };
        Update: {
          slug?: string;
          name_ar?: string;
          name_en?: string;
          description_ar?: string | null;
          description_en?: string | null;
          min_capital?: number | null;
          fee_mode?: ManagementFeeMode;
          management_fee_amount?: number | null;
          management_fee_period?: FeePeriod | null;
          performance_fee_pct?: number | null;
          report_frequency?: ReportFrequency | null;
          features_ar?: Json | null;
          features_en?: Json | null;
          is_active?: boolean;
          is_featured?: boolean;
          sort_order?: number;
        };
        Relationships: [];
      };
      subscription_requests: {
        Row: {
          id: string;
          request_number: string | null;
          user_id: string;
          plan_id: string;
          status: SubscriptionRequestStatus;
          requested_capital: number | null;
          capital_currency: string;
          broker_name: string | null;
          account_platform: AccountPlatform | null;
          contact_phone: string | null;
          contact_whatsapp: string | null;
          notes: string | null;
          admin_notes: string | null;
          status_reason: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          request_number?: string | null;
          user_id: string;
          plan_id: string;
          status?: SubscriptionRequestStatus;
          requested_capital?: number | null;
          capital_currency?: string;
          broker_name?: string | null;
          account_platform?: AccountPlatform | null;
          contact_phone?: string | null;
          contact_whatsapp?: string | null;
          notes?: string | null;
        };
        Update: {
          status?: SubscriptionRequestStatus;
          admin_notes?: string | null;
          status_reason?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'subscription_requests_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'subscription_requests_plan_id_fkey';
            columns: ['plan_id'];
            referencedRelation: 'management_plans';
            referencedColumns: ['id'];
          }
        ];
      };
      subscriptions: {
        Row: {
          id: string;
          user_id: string;
          plan_id: string;
          request_id: string | null;
          status: SubscriptionStatus;
          plan_name_ar: string;
          plan_name_en: string;
          fee_mode: ManagementFeeMode;
          management_fee_amount: number | null;
          management_fee_period: FeePeriod | null;
          performance_fee_pct: number | null;
          fee_terms_ar: string | null;
          fee_terms_en: string | null;
          agreed_capital: number | null;
          currency: string;
          start_date: string | null;
          end_date: string | null;
          activated_at: string | null;
          ended_at: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan_id: string;
          request_id?: string | null;
          status?: SubscriptionStatus;
          plan_name_ar: string;
          plan_name_en: string;
          fee_mode?: ManagementFeeMode;
          management_fee_amount?: number | null;
          management_fee_period?: FeePeriod | null;
          performance_fee_pct?: number | null;
          fee_terms_ar?: string | null;
          fee_terms_en?: string | null;
          agreed_capital?: number | null;
          currency?: string;
          start_date?: string | null;
          end_date?: string | null;
          created_by?: string | null;
        };
        Update: {
          status?: SubscriptionStatus;
          end_date?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'subscriptions_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'subscriptions_plan_id_fkey';
            columns: ['plan_id'];
            referencedRelation: 'management_plans';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'subscriptions_request_id_fkey';
            columns: ['request_id'];
            referencedRelation: 'subscription_requests';
            referencedColumns: ['id'];
          }
        ];
      };
      trading_accounts: {
        Row: {
          id: string;
          user_id: string;
          subscription_id: string | null;
          broker_name: string;
          account_ref: string;
          account_type: 'live' | 'demo';
          platform: AccountPlatform;
          currency: string;
          instruments: Json;
          status: TradingAccountStatus;
          linked_at: string | null;
          activated_at: string | null;
          notes: string | null;
          created_by: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subscription_id?: string | null;
          broker_name: string;
          account_ref: string;
          account_type?: 'live' | 'demo';
          platform?: AccountPlatform;
          currency?: string;
          instruments?: Json | null;
          status?: TradingAccountStatus;
          linked_at?: string | null;
          activated_at?: string | null;
          notes?: string | null;
          created_by?: string | null;
        };
        Update: {
          subscription_id?: string | null;
          broker_name?: string;
          account_ref?: string;
          account_type?: 'live' | 'demo';
          platform?: AccountPlatform;
          currency?: string;
          instruments?: Json | null;
          status?: TradingAccountStatus;
          linked_at?: string | null;
          activated_at?: string | null;
          notes?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'trading_accounts_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'trading_accounts_subscription_id_fkey';
            columns: ['subscription_id'];
            referencedRelation: 'subscriptions';
            referencedColumns: ['id'];
          }
        ];
      };
      instruments: {
        Row: {
          id: string;
          symbol: string;
          name_ar: string | null;
          name_en: string | null;
          category: InstrumentCategory;
          contract_specs: Json | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          symbol: string;
          name_ar?: string | null;
          name_en?: string | null;
          category?: InstrumentCategory;
          contract_specs?: Json | null;
          is_active?: boolean;
        };
        Update: {
          symbol?: string;
          name_ar?: string | null;
          name_en?: string | null;
          category?: InstrumentCategory;
          contract_specs?: Json | null;
          is_active?: boolean;
        };
        Relationships: [];
      };
      trades: {
        Row: {
          id: string;
          trading_account_id: string;
          ticket_ref: string | null;
          symbol: string;
          side: TradeSide;
          volume: number;
          opened_at: string;
          closed_at: string;
          open_price: number | null;
          close_price: number | null;
          pnl: number;
          commission: number;
          swap: number;
          source: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          trading_account_id: string;
          ticket_ref?: string | null;
          symbol: string;
          side: TradeSide;
          volume: number;
          opened_at: string;
          closed_at: string;
          open_price?: number | null;
          close_price?: number | null;
          pnl?: number;
          commission?: number;
          swap?: number;
          source?: string;
          notes?: string | null;
          created_by?: string | null;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'trades_trading_account_id_fkey';
            columns: ['trading_account_id'];
            referencedRelation: 'trading_accounts';
            referencedColumns: ['id'];
          }
        ];
      };
      account_snapshots: {
        Row: {
          id: string;
          trading_account_id: string;
          snapshot_date: string;
          balance: number;
          equity: number | null;
          floating_pnl: number | null;
          source: string;
          notes: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          trading_account_id: string;
          snapshot_date: string;
          balance: number;
          equity?: number | null;
          floating_pnl?: number | null;
          source?: string;
          notes?: string | null;
          created_by?: string | null;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'account_snapshots_trading_account_id_fkey';
            columns: ['trading_account_id'];
            referencedRelation: 'trading_accounts';
            referencedColumns: ['id'];
          }
        ];
      };
      financial_entries: {
        Row: {
          id: string;
          user_id: string;
          trading_account_id: string | null;
          subscription_id: string | null;
          type: FinancialEntryType;
          direction: FinancialDirection;
          amount: number;
          currency: string;
          reference: string | null;
          notes: string | null;
          related_entry_id: string | null;
          withdrawal_request_id: string | null;
          trade_id: string | null;
          created_by: string | null;
          posted_at: string;
          created_at: string;
        };
        Insert: {
          user_id: string;
          trading_account_id?: string | null;
          subscription_id?: string | null;
          type: FinancialEntryType;
          direction: FinancialDirection;
          amount: number;
          currency?: string;
          reference?: string | null;
          notes?: string | null;
          related_entry_id?: string | null;
          withdrawal_request_id?: string | null;
          trade_id?: string | null;
          created_by?: string | null;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'financial_entries_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'financial_entries_trading_account_id_fkey';
            columns: ['trading_account_id'];
            referencedRelation: 'trading_accounts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'financial_entries_subscription_id_fkey';
            columns: ['subscription_id'];
            referencedRelation: 'subscriptions';
            referencedColumns: ['id'];
          }
        ];
      };
      withdrawal_requests: {
        Row: {
          id: string;
          request_number: string | null;
          user_id: string;
          trading_account_id: string;
          amount: number;
          currency: string;
          method: string;
          destination_details: string | null;
          status: WithdrawalStatus;
          status_reason: string | null;
          client_notes: string | null;
          admin_notes: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          processed_at: string | null;
          completed_at: string | null;
          completion_ref: string | null;
          cancelled_at: string | null;
          financial_entry_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          request_number?: string | null;
          user_id: string;
          trading_account_id: string;
          amount: number;
          currency?: string;
          method?: string;
          destination_details?: string | null;
          status?: WithdrawalStatus;
          client_notes?: string | null;
        };
        Update: {
          status?: WithdrawalStatus;
          status_reason?: string | null;
          admin_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          processed_at?: string | null;
          completed_at?: string | null;
          completion_ref?: string | null;
          cancelled_at?: string | null;
          financial_entry_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'withdrawal_requests_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'withdrawal_requests_trading_account_id_fkey';
            columns: ['trading_account_id'];
            referencedRelation: 'trading_accounts';
            referencedColumns: ['id'];
          }
        ];
      };
      performance_reports: {
        Row: {
          id: string;
          trading_account_id: string;
          period_type: ReportPeriodType;
          period_start: string;
          period_end: string;
          title_ar: string | null;
          title_en: string | null;
          summary_ar: string | null;
          summary_en: string | null;
          metrics: Json | null;
          file_path: string | null;
          created_by: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          trading_account_id: string;
          period_type: ReportPeriodType;
          period_start: string;
          period_end: string;
          title_ar?: string | null;
          title_en?: string | null;
          summary_ar?: string | null;
          summary_en?: string | null;
          metrics?: Json | null;
          file_path?: string | null;
          created_by?: string | null;
        };
        Update: {
          title_ar?: string | null;
          title_en?: string | null;
          summary_ar?: string | null;
          summary_en?: string | null;
          metrics?: Json | null;
          file_path?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'performance_reports_trading_account_id_fkey';
            columns: ['trading_account_id'];
            referencedRelation: 'trading_accounts';
            referencedColumns: ['id'];
          }
        ];
      };
      reviews: {
        Row: {
          id: string;
          user_id: string;
          subscription_id: string;
          rating: number;
          comment: string;
          status: ReviewStatus;
          display_name: string | null;
          admin_notes: string | null;
          reviewed_by: string | null;
          reviewed_at: string | null;
          published_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          subscription_id: string;
          rating: number;
          comment: string;
          status?: ReviewStatus;
        };
        Update: {
          status?: ReviewStatus;
          display_name?: string | null;
          admin_notes?: string | null;
          reviewed_by?: string | null;
          reviewed_at?: string | null;
          published_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'reviews_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reviews_subscription_id_fkey';
            columns: ['subscription_id'];
            referencedRelation: 'subscriptions';
            referencedColumns: ['id'];
          }
        ];
      };
      support_tickets: {
        Row: {
          id: string;
          ticket_number: string | null;
          user_id: string;
          subject: string;
          status: TicketStatus;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          ticket_number?: string | null;
          user_id: string;
          subject: string;
          status?: TicketStatus;
        };
        Update: {
          status?: TicketStatus;
        };
        Relationships: [
          {
            foreignKeyName: 'support_tickets_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      support_messages: {
        Row: {
          id: string;
          ticket_id: string;
          sender_id: string;
          is_admin: boolean;
          body: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          ticket_id: string;
          sender_id: string;
          is_admin?: boolean;
          body: string;
        };
        Update: never;
        Relationships: [
          {
            foreignKeyName: 'support_messages_ticket_id_fkey';
            columns: ['ticket_id'];
            referencedRelation: 'support_tickets';
            referencedColumns: ['id'];
          }
        ];
      };
      notifications: {
        Row: {
          id: string;
          user_id: string;
          title_ar: string;
          title_en: string | null;
          body_ar: string | null;
          body_en: string | null;
          href: string | null;
          is_read: boolean;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          title_ar: string;
          title_en?: string | null;
          body_ar?: string | null;
          body_en?: string | null;
          href?: string | null;
          is_read?: boolean;
        };
        Update: {
          is_read?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_user_id_fkey';
            columns: ['user_id'];
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          }
        ];
      };
      audit_logs: {
        Row: {
          id: string;
          actor_id: string | null;
          actor_email: string | null;
          action: string;
          entity_type: string;
          entity_id: string | null;
          details: Json | null;
          created_at: string;
        };
        Insert: never; // service-role only
        Update: never;
        Relationships: [];
      };
      site_settings: {
        Row: {
          key: string;
          value_ar: string;
          value_en: string;
          updated_at: string;
        };
        Insert: {
          key: string;
          value_ar?: string;
          value_en?: string;
          updated_at?: string;
        };
        Update: {
          value_ar?: string;
          value_en?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      site_content: {
        Row: {
          key: string;
          content_ar: Json;
          content_en: Json;
          updated_at: string;
        };
        Insert: never;
        Update: never;
        Relationships: [];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      user_role: UserRole;
      management_fee_mode: ManagementFeeMode;
      fee_period: FeePeriod;
      report_frequency: ReportFrequency;
      subscription_request_status: SubscriptionRequestStatus;
      subscription_status: SubscriptionStatus;
      trading_account_status: TradingAccountStatus;
      account_platform: AccountPlatform;
      trade_side: TradeSide;
      instrument_category: InstrumentCategory;
      financial_entry_type: FinancialEntryType;
      withdrawal_status: WithdrawalStatus;
      report_period_type: ReportPeriodType;
      review_status: ReviewStatus;
      ticket_status: TicketStatus;
    };
    CompositeTypes: Record<string, never>;
  };
}

export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];
export type TablesInsert<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];
export type TablesUpdate<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];

export type Profile = Tables<'profiles'>;
export type ManagementPlan = Tables<'management_plans'>;
export type SubscriptionRequest = Tables<'subscription_requests'>;
export type Subscription = Tables<'subscriptions'>;
export type TradingAccount = Tables<'trading_accounts'>;
export type Instrument = Tables<'instruments'>;
export type Trade = Tables<'trades'>;
export type AccountSnapshot = Tables<'account_snapshots'>;
export type FinancialEntry = Tables<'financial_entries'>;
export type WithdrawalRequest = Tables<'withdrawal_requests'>;
export type PerformanceReport = Tables<'performance_reports'>;
export type Review = Tables<'reviews'>;
export type SupportTicket = Tables<'support_tickets'>;
export type SupportMessage = Tables<'support_messages'>;
export type Notification = Tables<'notifications'>;
export type AuditLog = Tables<'audit_logs'>;
export type SiteSetting = Tables<'site_settings'>;

/* ---------- Convenience joins used by the UI ---------- */

export type PlanListRow = Pick<
  ManagementPlan,
  | 'id'
  | 'slug'
  | 'name_ar'
  | 'name_en'
  | 'description_ar'
  | 'description_en'
  | 'min_capital'
  | 'currency'
  | 'fee_mode'
  | 'management_fee_amount'
  | 'management_fee_period'
  | 'performance_fee_pct'
  | 'report_frequency'
  | 'features_ar'
  | 'features_en'
  | 'is_featured'
  | 'sort_order'
>;

export type RequestWithPlan = SubscriptionRequest & {
  management_plans: Pick<ManagementPlan, 'name_ar' | 'name_en' | 'id'> | null;
};

export type SubscriptionWithPlan = Subscription & {
  management_plans: Pick<ManagementPlan, 'slug' | 'name_ar' | 'name_en'> | null;
};

export type AccountWithSubscription = TradingAccount & {
  subscriptions: Pick<Subscription, 'id' | 'status' | 'plan_name_ar' | 'plan_name_en'> | null;
};

export type ReportRequestDetails = SubscriptionRequest & {
  management_plans: Pick<
    ManagementPlan,
    'id' | 'name_ar' | 'name_en' | 'fee_mode' | 'management_fee_amount' | 'management_fee_period' | 'performance_fee_pct' | 'min_capital'
  > | null;
  profiles: Pick<Profile, 'id' | 'full_name' | 'phone' | 'role'> | null;
};

export type WithdrawalWithAccount = WithdrawalRequest & {
  trading_accounts: Pick<TradingAccount, 'broker_name' | 'account_ref' | 'currency'> | null;
};
