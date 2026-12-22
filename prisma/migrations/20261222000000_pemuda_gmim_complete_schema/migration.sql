-- Pemuda GMIM Finance — Complete Additive Schema Migration & Supabase RLS
-- Migration: 20261222000000_pemuda_gmim_complete_schema
-- Non-destructive: uses IF NOT EXISTS / ADD VALUE IF NOT EXISTS / ADD COLUMN IF NOT EXISTS.

-- 1. Enum updates & new enums
ALTER TYPE "Role" ADD VALUE IF NOT EXISTS 'OWNER';

DO $$ BEGIN
  CREATE TYPE "TelegramDraftStatus" AS ENUM ('PENDING_OWNER', 'NEEDS_INFO', 'NEEDS_CORRECTION', 'CONFIRMED', 'REJECTED', 'CANCELLED');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "SavingsMutationType" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'CORRECTION');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "OfferingHandoverStatus" AS ENUM ('BELUM_DISERAHKAN', 'DISERAHKAN', 'TERVERIFIKASI');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  CREATE TYPE "ObligationStatus" AS ENUM ('BELUM_LUNAS', 'SEBAGIAN', 'LUNAS', 'DIBEBASKAN');
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 2. Existing table enhancements
ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "must_change_password" BOOLEAN NOT NULL DEFAULT false;

-- 3. Previously missing tables from schema.prisma
CREATE TABLE IF NOT EXISTS "fundraising_activities" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'LAINNYA',
    "period" TEXT NOT NULL,
    "responsible_name" TEXT,
    "target_amount" DECIMAL(19,2) NOT NULL,
    "capital_amount" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "expense_amount" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "actual_revenue" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'AKTIF',
    "due_date" TIMESTAMP(3) NOT NULL,
    "description" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fundraising_activities_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "fundraising_items" (
    "id" TEXT NOT NULL,
    "activity_id" TEXT NOT NULL,
    "product_name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "sold_quantity" INTEGER NOT NULL DEFAULT 0,
    "unit_price" DECIMAL(19,2) NOT NULL,
    "total_amount" DECIMAL(19,2) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fundraising_items_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "fundraising_expenses" (
    "id" TEXT NOT NULL,
    "activity_id" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "expense_date" TIMESTAMP(3) NOT NULL,
    "receipt_url" TEXT,
    "tx_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fundraising_expenses_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "fundraising_item_receivables" (
    "id" TEXT NOT NULL,
    "activity_id" TEXT NOT NULL,
    "buyer_name" TEXT NOT NULL,
    "phone_number" TEXT,
    "product_name" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unit_price" DECIMAL(19,2) NOT NULL,
    "total_amount" DECIMAL(19,2) NOT NULL,
    "paid_amount" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "remaining_amount" DECIMAL(19,2) NOT NULL,
    "due_date" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'BELUM_BAYAR',
    "notes" TEXT,
    "is_public_visible" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fundraising_item_receivables_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "fundraising_payments" (
    "id" TEXT NOT NULL,
    "receivable_id" TEXT NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "payment_date" TIMESTAMP(3) NOT NULL,
    "cash_bank_id" TEXT NOT NULL,
    "tx_id" TEXT,
    "receipt_url" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "fundraising_payments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "internal_owner_debts" (
    "id" TEXT NOT NULL,
    "borrower_name" TEXT NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "repaid_amount" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "remaining_amount" DECIMAL(19,2) NOT NULL,
    "loan_date" TIMESTAMP(3) NOT NULL,
    "due_date" TIMESTAMP(3) NOT NULL,
    "purpose" TEXT NOT NULL,
    "cash_bank_id" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'BELUM_LUNAS',
    "is_confidential" BOOLEAN NOT NULL DEFAULT true,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "internal_owner_debts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "internal_owner_debt_repayments" (
    "id" TEXT NOT NULL,
    "debt_id" TEXT NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "repayment_date" TIMESTAMP(3) NOT NULL,
    "notes" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "internal_owner_debt_repayments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "organization_payables" (
    "id" TEXT NOT NULL,
    "creditor_name" TEXT NOT NULL,
    "category" TEXT NOT NULL DEFAULT 'LAINNYA',
    "reason" TEXT NOT NULL,
    "total_amount" DECIMAL(19,2) NOT NULL,
    "paid_amount" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "remaining_amount" DECIMAL(19,2) NOT NULL,
    "debt_date" TIMESTAMP(3) NOT NULL,
    "due_date" TIMESTAMP(3) NOT NULL,
    "receipt_url" TEXT,
    "status" TEXT NOT NULL DEFAULT 'BELUM_LUNAS',
    "is_public_visible" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "organization_payables_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "organization_payable_installments" (
    "id" TEXT NOT NULL,
    "payable_id" TEXT NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "payment_date" TIMESTAMP(3) NOT NULL,
    "cash_bank_id" TEXT,
    "tx_id" TEXT,
    "receipt_url" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "organization_payable_installments_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "data_change_history" (
    "id" TEXT NOT NULL,
    "target_table" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "change_type" TEXT NOT NULL,
    "before_json" TEXT NOT NULL,
    "after_json" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "actor_user_id" TEXT NOT NULL,
    "changed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "data_change_history_pkey" PRIMARY KEY ("id")
);

-- 4. Members, Savings, Dues
CREATE TABLE IF NOT EXISTS "members" (
    "id" TEXT NOT NULL,
    "member_code" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "phone_number" TEXT NOT NULL,
    "access_pin_hash" TEXT,
    "joined_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "members_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "member_savings_accounts" (
    "id" TEXT NOT NULL,
    "member_id" TEXT NOT NULL,
    "balance" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "member_savings_accounts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "member_savings_transactions" (
    "id" TEXT NOT NULL,
    "savings_id" TEXT NOT NULL,
    "mutation_type" "SavingsMutationType" NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "running_balance" DECIMAL(19,2) NOT NULL,
    "tx_date" TIMESTAMP(3) NOT NULL,
    "cash_bank_id" TEXT,
    "tx_id" TEXT,
    "receipt_url" TEXT,
    "description" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "member_savings_transactions_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "dues_programs" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "nominal_amount" DECIMAL(19,2) NOT NULL,
    "period" TEXT NOT NULL,
    "start_date" TIMESTAMP(3) NOT NULL,
    "due_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "dues_programs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "member_obligations" (
    "id" TEXT NOT NULL,
    "member_id" TEXT NOT NULL,
    "dues_id" TEXT,
    "title" TEXT NOT NULL,
    "period" TEXT NOT NULL DEFAULT '2026',
    "target_amount" DECIMAL(19,2) NOT NULL,
    "paid_amount" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "waiver_amount" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "due_date" TIMESTAMP(3),
    "status" "ObligationStatus" NOT NULL DEFAULT 'BELUM_LUNAS',
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "member_obligations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "dues_payments" (
    "id" TEXT NOT NULL,
    "obligation_id" TEXT NOT NULL,
    "member_id" TEXT NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "payment_date" TIMESTAMP(3) NOT NULL,
    "cash_bank_id" TEXT,
    "tx_id" TEXT,
    "receipt_url" TEXT,
    "notes" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "dues_payments_pkey" PRIMARY KEY ("id")
);

-- 5. Worship Offerings & Financial Plans
CREATE TABLE IF NOT EXISTS "worship_offerings" (
    "id" TEXT NOT NULL,
    "service_date" TIMESTAMP(3) NOT NULL,
    "service_name" TEXT NOT NULL,
    "location" TEXT NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "recorded_by" TEXT NOT NULL,
    "recipient" TEXT,
    "handover_status" "OfferingHandoverStatus" NOT NULL DEFAULT 'BELUM_DISERAHKAN',
    "receipt_url" TEXT,
    "notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "worship_offerings_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "financial_plans" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "purpose" TEXT NOT NULL,
    "activity_date" TIMESTAMP(3),
    "location" TEXT,
    "responsible_name" TEXT,
    "participant_count" INTEGER NOT NULL DEFAULT 0,
    "scenario" TEXT NOT NULL DEFAULT 'NORMAL',
    "estimated_cost" DECIMAL(19,2) NOT NULL,
    "available_funds" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "allocated_funds" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "target_dues" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "target_fundraising" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "breakdown_json" JSONB,
    "ai_notes" TEXT,
    "status" TEXT NOT NULL DEFAULT 'DRAFT',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "financial_plans_pkey" PRIMARY KEY ("id")
);

-- 6. Telegram AI, Notifications, Scheduler, Integrations, Backups
CREATE TABLE IF NOT EXISTS "telegram_updates" (
    "id" TEXT NOT NULL,
    "update_id" BIGINT NOT NULL,
    "sender_id" TEXT,
    "processed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "telegram_updates_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "telegram_drafts" (
    "id" TEXT NOT NULL,
    "update_id" BIGINT,
    "sender_telegram_id" TEXT NOT NULL,
    "sender_name" TEXT NOT NULL,
    "is_owner_sender" BOOLEAN NOT NULL DEFAULT false,
    "tx_type" TEXT NOT NULL DEFAULT 'EXPENSE',
    "tx_date" TIMESTAMP(3),
    "amount" DECIMAL(19,2),
    "category_id" TEXT,
    "category_name" TEXT,
    "cash_bank_id" TEXT,
    "fund_id" TEXT NOT NULL DEFAULT 'FND-GEN',
    "program_id" TEXT,
    "description" TEXT NOT NULL,
    "receipt_url" TEXT,
    "ocr_raw_text" TEXT,
    "ocr_payload_json" JSONB,
    "ai_confidence" DECIMAL(5,2),
    "missing_fields" JSONB,
    "duplicate_warning" TEXT,
    "status" "TelegramDraftStatus" NOT NULL DEFAULT 'PENDING_OWNER',
    "posted_tx_id" TEXT,
    "owner_notes" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "telegram_drafts_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "notifications" (
    "id" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "severity" TEXT NOT NULL DEFAULT 'LOW',
    "category" TEXT NOT NULL DEFAULT 'SYSTEM',
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "related_tx_id" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "notifications_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "schedule_configs" (
    "job_key" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "timezone" TEXT NOT NULL DEFAULT 'Asia/Makassar',
    "day_of_week" TEXT NOT NULL,
    "time_wita" TEXT NOT NULL,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "max_follow_up_reminders" INTEGER NOT NULL DEFAULT 2,
    "last_run_at" TIMESTAMP(3),
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "schedule_configs_pkey" PRIMARY KEY ("job_key")
);

CREATE TABLE IF NOT EXISTS "reminder_logs" (
    "id" TEXT NOT NULL,
    "job_key" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "sent_count" INTEGER NOT NULL DEFAULT 1,
    "max_reminders" INTEGER NOT NULL DEFAULT 2,
    "is_resolved" BOOLEAN NOT NULL DEFAULT false,
    "resolved_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "reminder_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "google_sync_logs" (
    "id" TEXT NOT NULL,
    "target_type" TEXT NOT NULL,
    "target_id" TEXT NOT NULL,
    "sheet_tab" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 1,
    "error_message" TEXT,
    "synced_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "google_sync_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "drive_archives" (
    "id" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "folder_name" TEXT NOT NULL,
    "mime_type" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "drive_file_id" TEXT NOT NULL,
    "storage_mode" TEXT NOT NULL,
    "archived_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "drive_archives_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "backup_logs" (
    "id" TEXT NOT NULL,
    "backup_type" TEXT NOT NULL,
    "file_name" TEXT NOT NULL,
    "sha256" TEXT NOT NULL,
    "size_bytes" INTEGER NOT NULL,
    "record_counts_json" JSONB,
    "integrity_verified" BOOLEAN NOT NULL DEFAULT false,
    "restore_tested_at" TIMESTAMP(3),
    "restore_test_passed" BOOLEAN,
    "drive_file_id" TEXT,
    "retention_days" INTEGER NOT NULL DEFAULT 90,
    "status" TEXT NOT NULL DEFAULT 'CREATED',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "backup_logs_pkey" PRIMARY KEY ("id")
);

CREATE TABLE IF NOT EXISTS "closed_periods" (
    "period_ym" TEXT NOT NULL,
    "closed_by" TEXT NOT NULL,
    "closed_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "closed_periods_pkey" PRIMARY KEY ("period_ym")
);

-- 7. Unique & Performance Indexes
CREATE INDEX IF NOT EXISTS "transactions_tx_date_tx_type_is_reversed_idx" ON "transactions"("tx_date", "tx_type", "is_reversed");
CREATE INDEX IF NOT EXISTS "transactions_member_id_tx_date_idx" ON "transactions"("member_id", "tx_date");
CREATE INDEX IF NOT EXISTS "fundraising_activities_period_idx" ON "fundraising_activities"("period");
CREATE INDEX IF NOT EXISTS "fundraising_activities_status_idx" ON "fundraising_activities"("status");
CREATE INDEX IF NOT EXISTS "fundraising_items_activity_id_idx" ON "fundraising_items"("activity_id");
CREATE INDEX IF NOT EXISTS "fundraising_expenses_activity_id_idx" ON "fundraising_expenses"("activity_id");
CREATE INDEX IF NOT EXISTS "fundraising_item_receivables_activity_id_idx" ON "fundraising_item_receivables"("activity_id");
CREATE INDEX IF NOT EXISTS "fundraising_item_receivables_status_idx" ON "fundraising_item_receivables"("status");
CREATE INDEX IF NOT EXISTS "fundraising_item_receivables_due_date_idx" ON "fundraising_item_receivables"("due_date");
CREATE INDEX IF NOT EXISTS "fundraising_payments_receivable_id_idx" ON "fundraising_payments"("receivable_id");
CREATE INDEX IF NOT EXISTS "internal_owner_debts_status_idx" ON "internal_owner_debts"("status");
CREATE INDEX IF NOT EXISTS "internal_owner_debt_repayments_debt_id_idx" ON "internal_owner_debt_repayments"("debt_id");
CREATE INDEX IF NOT EXISTS "organization_payables_status_idx" ON "organization_payables"("status");
CREATE INDEX IF NOT EXISTS "organization_payables_due_date_idx" ON "organization_payables"("due_date");
CREATE INDEX IF NOT EXISTS "organization_payable_installments_payable_id_idx" ON "organization_payable_installments"("payable_id");
CREATE INDEX IF NOT EXISTS "data_change_history_target_table_target_id_idx" ON "data_change_history"("target_table", "target_id");
CREATE INDEX IF NOT EXISTS "data_change_history_changed_at_idx" ON "data_change_history"("changed_at");
CREATE UNIQUE INDEX IF NOT EXISTS "members_member_code_key" ON "members"("member_code");
CREATE UNIQUE INDEX IF NOT EXISTS "members_phone_number_key" ON "members"("phone_number");
CREATE INDEX IF NOT EXISTS "members_is_active_idx" ON "members"("is_active");
CREATE UNIQUE INDEX IF NOT EXISTS "member_savings_accounts_member_id_key" ON "member_savings_accounts"("member_id");
CREATE INDEX IF NOT EXISTS "member_savings_transactions_savings_id_tx_date_idx" ON "member_savings_transactions"("savings_id", "tx_date");
CREATE INDEX IF NOT EXISTS "dues_programs_period_idx" ON "dues_programs"("period");
CREATE INDEX IF NOT EXISTS "dues_programs_is_active_idx" ON "dues_programs"("is_active");
CREATE INDEX IF NOT EXISTS "member_obligations_member_id_status_idx" ON "member_obligations"("member_id", "status");
CREATE INDEX IF NOT EXISTS "member_obligations_period_idx" ON "member_obligations"("period");
CREATE INDEX IF NOT EXISTS "dues_payments_obligation_id_idx" ON "dues_payments"("obligation_id");
CREATE INDEX IF NOT EXISTS "dues_payments_member_id_payment_date_idx" ON "dues_payments"("member_id", "payment_date");
CREATE INDEX IF NOT EXISTS "worship_offerings_service_date_idx" ON "worship_offerings"("service_date");
CREATE INDEX IF NOT EXISTS "worship_offerings_handover_status_idx" ON "worship_offerings"("handover_status");
CREATE INDEX IF NOT EXISTS "financial_plans_scenario_idx" ON "financial_plans"("scenario");
CREATE UNIQUE INDEX IF NOT EXISTS "telegram_updates_update_id_key" ON "telegram_updates"("update_id");
CREATE INDEX IF NOT EXISTS "telegram_drafts_status_idx" ON "telegram_drafts"("status");
CREATE INDEX IF NOT EXISTS "telegram_drafts_sender_telegram_id_idx" ON "telegram_drafts"("sender_telegram_id");
CREATE INDEX IF NOT EXISTS "telegram_drafts_created_at_idx" ON "telegram_drafts"("created_at");
CREATE INDEX IF NOT EXISTS "notifications_is_read_created_at_idx" ON "notifications"("is_read", "created_at");
CREATE INDEX IF NOT EXISTS "reminder_logs_job_key_is_resolved_idx" ON "reminder_logs"("job_key", "is_resolved");
CREATE INDEX IF NOT EXISTS "google_sync_logs_target_type_target_id_idx" ON "google_sync_logs"("target_type", "target_id");
CREATE INDEX IF NOT EXISTS "google_sync_logs_status_idx" ON "google_sync_logs"("status");
CREATE INDEX IF NOT EXISTS "drive_archives_folder_name_idx" ON "drive_archives"("folder_name");
CREATE INDEX IF NOT EXISTS "backup_logs_created_at_idx" ON "backup_logs"("created_at");

-- 8. Foreign Keys (guarded so re-running is safe)
DO $$ BEGIN
  ALTER TABLE "fundraising_items" ADD CONSTRAINT "fundraising_items_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "fundraising_activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "fundraising_expenses" ADD CONSTRAINT "fundraising_expenses_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "fundraising_activities"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "fundraising_item_receivables" ADD CONSTRAINT "fundraising_item_receivables_activity_id_fkey" FOREIGN KEY ("activity_id") REFERENCES "fundraising_activities"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "fundraising_payments" ADD CONSTRAINT "fundraising_payments_receivable_id_fkey" FOREIGN KEY ("receivable_id") REFERENCES "fundraising_item_receivables"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "internal_owner_debt_repayments" ADD CONSTRAINT "internal_owner_debt_repayments_debt_id_fkey" FOREIGN KEY ("debt_id") REFERENCES "internal_owner_debts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "organization_payable_installments" ADD CONSTRAINT "organization_payable_installments_payable_id_fkey" FOREIGN KEY ("payable_id") REFERENCES "organization_payables"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "member_savings_accounts" ADD CONSTRAINT "member_savings_accounts_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "member_savings_transactions" ADD CONSTRAINT "member_savings_transactions_savings_id_fkey" FOREIGN KEY ("savings_id") REFERENCES "member_savings_accounts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "member_obligations" ADD CONSTRAINT "member_obligations_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "member_obligations" ADD CONSTRAINT "member_obligations_dues_id_fkey" FOREIGN KEY ("dues_id") REFERENCES "dues_programs"("id") ON DELETE SET NULL ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "dues_payments" ADD CONSTRAINT "dues_payments_obligation_id_fkey" FOREIGN KEY ("obligation_id") REFERENCES "member_obligations"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

DO $$ BEGIN
  ALTER TABLE "dues_payments" ADD CONSTRAINT "dues_payments_member_id_fkey" FOREIGN KEY ("member_id") REFERENCES "members"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL; END $$;

-- 9. Supabase Row Level Security (Deny anon/public direct PostgREST access by default;
--    Server-side Prisma uses the privileged DB connection / service role.)
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "data_change_history" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "internal_owner_debts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "internal_owner_debt_repayments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "telegram_drafts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "telegram_updates" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "backup_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "members" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "member_savings_accounts" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "member_savings_transactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "member_obligations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "dues_payments" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "transactions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "transaction_batches" ENABLE ROW LEVEL SECURITY;

