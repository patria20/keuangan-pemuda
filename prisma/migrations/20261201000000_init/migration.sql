-- Church Finance Intelligence Platform
-- Migration: 20261201000000_init
-- Target: PostgreSQL 16+

-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('SUPER_ADMIN', 'SYSTEM_ADMIN', 'TREASURER', 'DEPUTY_TREASURER', 'AUDITOR', 'PASTOR', 'RECORDER', 'MEMBER');

-- CreateEnum
CREATE TYPE "AccountCategory" AS ENUM ('ASSET', 'LIABILITY', 'EQUITY', 'REVENUE', 'EXPENSE');

-- CreateEnum
CREATE TYPE "NormalBalance" AS ENUM ('DEBIT', 'CREDIT');

-- CreateEnum
CREATE TYPE "FundType" AS ENUM ('UNRESTRICTED', 'RESTRICTED_TEMPORARY', 'RESTRICTED_PERMANENT');

-- CreateEnum
CREATE TYPE "TransactionType" AS ENUM ('INCOME', 'EXPENSE', 'TRANSFER', 'SAVINGS_DEPOSIT', 'SAVINGS_WITHDRAWAL', 'DEBT_REPAYMENT', 'RECEIVABLE_DISBURSE', 'RECEIVABLE_COLLECT');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('DRAFT', 'PENDING_APPROVAL', 'APPROVED', 'AUTO_APPROVED', 'REJECTED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('DRAFT', 'POSTED', 'PENDING_APPROVAL', 'REVERSED');

-- CreateTable
CREATE TABLE "system_configs" (
    "config_key" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "param_name" TEXT NOT NULL,
    "param_value" TEXT NOT NULL,
    "data_type" TEXT NOT NULL,
    "description" TEXT,
    "updated_by" TEXT NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "system_configs_pkey" PRIMARY KEY ("config_key")
);

-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "email" TEXT,
    "password_hash" TEXT NOT NULL,
    "full_name" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'MEMBER',
    "department" TEXT DEFAULT 'UMUM',
    "phone_number" TEXT,
    "telegram_user_id" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "failed_attempts" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sessions" (
    "id" TEXT NOT NULL,
    "user_id" TEXT NOT NULL,
    "session_token" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sessions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_logs" (
    "id" TEXT NOT NULL,
    "timestamp" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actor_user_id" TEXT,
    "actor_telegram_id" TEXT,
    "action_type" TEXT NOT NULL,
    "target_table" TEXT NOT NULL,
    "target_id" TEXT,
    "previous_state" JSONB,
    "new_state" JSONB,
    "execution_status" TEXT NOT NULL,
    "client_ip" TEXT,
    "correlation_id" TEXT,

    CONSTRAINT "audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "accounts" (
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" "AccountCategory" NOT NULL,
    "sub_category" TEXT,
    "normal_balance" "NormalBalance" NOT NULL,
    "initial_balance" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "current_balance" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,

    CONSTRAINT "accounts_pkey" PRIMARY KEY ("code")
);

-- CreateTable
CREATE TABLE "cash_bank_accounts" (
    "id" TEXT NOT NULL,
    "account_code" TEXT NOT NULL,
    "bank_name" TEXT NOT NULL,
    "account_number" TEXT,
    "account_holder" TEXT,
    "opening_balance" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "current_balance" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "last_recon_date" TIMESTAMP(3),
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "cash_bank_accounts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "funds" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "FundType" NOT NULL DEFAULT 'UNRESTRICTED',
    "opening_balance" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "current_balance" DECIMAL(19,2) NOT NULL DEFAULT 0,
    "target_amount" DECIMAL(19,2),
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "funds_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "parent_category_id" TEXT,
    "account_code" TEXT NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transaction_batches" (
    "id" TEXT NOT NULL,
    "batch_date" TIMESTAMP(3) NOT NULL,
    "batch_type" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "total_debit" DECIMAL(19,2) NOT NULL,
    "total_credit" DECIMAL(19,2) NOT NULL,
    "is_balanced" BOOLEAN NOT NULL DEFAULT true,
    "receipt_url" TEXT,
    "idempotency_key" TEXT NOT NULL,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "BatchStatus" NOT NULL DEFAULT 'POSTED',

    CONSTRAINT "transaction_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transactions" (
    "id" TEXT NOT NULL,
    "batch_id" TEXT NOT NULL,
    "line_number" INTEGER NOT NULL DEFAULT 1,
    "tx_date" TIMESTAMP(3) NOT NULL,
    "tx_type" "TransactionType" NOT NULL,
    "debit_account_code" TEXT NOT NULL,
    "credit_account_code" TEXT NOT NULL,
    "cash_bank_id" TEXT,
    "fund_id" TEXT NOT NULL,
    "amount" DECIMAL(19,2) NOT NULL,
    "member_id" TEXT,
    "description" TEXT NOT NULL,
    "receipt_url" TEXT,
    "approval_status" "ApprovalStatus" NOT NULL DEFAULT 'AUTO_APPROVED',
    "created_by" TEXT NOT NULL,
    "approved_by" TEXT,
    "is_reversed" BOOLEAN NOT NULL DEFAULT false,
    "reversal_tx_id" TEXT,
    "reversal_reason" TEXT,
    "department" TEXT DEFAULT 'UMUM',
    "reference_number" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "transactions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "budgets" (
    "id" TEXT NOT NULL,
    "period" TEXT NOT NULL,
    "category_id" TEXT NOT NULL,
    "fund_id" TEXT NOT NULL,
    "planned_amount" DECIMAL(19,2) NOT NULL,
    "approved_amount" DECIMAL(19,2) NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'APPROVED',
    "notes" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "budgets_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_username_key" ON "users"("username");
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");
CREATE UNIQUE INDEX "users_telegram_user_id_key" ON "users"("telegram_user_id");
CREATE UNIQUE INDEX "sessions_session_token_key" ON "sessions"("session_token");
CREATE INDEX "sessions_user_id_idx" ON "sessions"("user_id");
CREATE INDEX "audit_logs_timestamp_idx" ON "audit_logs"("timestamp");
CREATE INDEX "audit_logs_actor_user_id_idx" ON "audit_logs"("actor_user_id");
CREATE INDEX "audit_logs_action_type_idx" ON "audit_logs"("action_type");
CREATE UNIQUE INDEX "transaction_batches_idempotency_key_key" ON "transaction_batches"("idempotency_key");
CREATE INDEX "transactions_tx_date_idx" ON "transactions"("tx_date");
CREATE INDEX "transactions_fund_id_idx" ON "transactions"("fund_id");
CREATE INDEX "transactions_cash_bank_id_idx" ON "transactions"("cash_bank_id");
CREATE INDEX "transactions_approval_status_idx" ON "transactions"("approval_status");
CREATE INDEX "budgets_period_idx" ON "budgets"("period");

-- AddForeignKey
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "audit_logs" ADD CONSTRAINT "audit_logs_actor_user_id_fkey" FOREIGN KEY ("actor_user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "cash_bank_accounts" ADD CONSTRAINT "cash_bank_accounts_account_code_fkey" FOREIGN KEY ("account_code") REFERENCES "accounts"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "categories" ADD CONSTRAINT "categories_account_code_fkey" FOREIGN KEY ("account_code") REFERENCES "accounts"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_batch_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "transaction_batches"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_debit_account_code_fkey" FOREIGN KEY ("debit_account_code") REFERENCES "accounts"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_credit_account_code_fkey" FOREIGN KEY ("credit_account_code") REFERENCES "accounts"("code") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_cash_bank_id_fkey" FOREIGN KEY ("cash_bank_id") REFERENCES "cash_bank_accounts"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_fund_id_fkey" FOREIGN KEY ("fund_id") REFERENCES "funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "categories"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "budgets" ADD CONSTRAINT "budgets_fund_id_fkey" FOREIGN KEY ("fund_id") REFERENCES "funds"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
