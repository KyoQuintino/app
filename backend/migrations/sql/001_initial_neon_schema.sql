-- AVKI application schema for Neon PostgreSQL.
-- Apply only to the isolated avki-migration-dev branch.
-- MongoDB remains authoritative until data reconciliation and application tests pass.

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE IF NOT EXISTS status_checks (
  id text PRIMARY KEY,
  client_name text NOT NULL,
  timestamp timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS ebooks (
  id text PRIMARY KEY,
  title text NOT NULL,
  author text NOT NULL DEFAULT 'E-book para toda família',
  category text NOT NULL,
  age_range text NOT NULL DEFAULT '',
  synopsis text NOT NULL DEFAULT '',
  description text NOT NULL DEFAULT '',
  pages integer NOT NULL DEFAULT 32 CHECK (pages > 0),
  file_format text NOT NULL DEFAULT 'PDF + ePub',
  price numeric(12,2) NOT NULL CHECK (price >= 0),
  cover_url text NOT NULL DEFAULT '',
  hotmart_url text NOT NULL DEFAULT '',
  featured boolean NOT NULL DEFAULT false,
  on_sale boolean NOT NULL DEFAULT false,
  sale_price numeric(12,2) CHECK (sale_price IS NULL OR sale_price >= 0),
  views bigint NOT NULL DEFAULT 0 CHECK (views >= 0),
  clicks bigint NOT NULL DEFAULT 0 CHECK (clicks >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS ebooks_category_created_idx ON ebooks(category, created_at DESC);
CREATE INDEX IF NOT EXISTS ebooks_featured_created_idx ON ebooks(featured, created_at DESC);
CREATE INDEX IF NOT EXISTS ebooks_created_idx ON ebooks(created_at DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  id text PRIMARY KEY DEFAULT 'site',
  banner_enabled boolean NOT NULL DEFAULT true,
  banner_text text NOT NULL DEFAULT 'Acesso imediato: seus e-books chegam por e-mail em segundos.',
  whatsapp text NOT NULL DEFAULT '',
  email text NOT NULL DEFAULT 'contato@ebookparatodafamilia.com.br',
  instagram text NOT NULL DEFAULT '',
  spreadsheet_url text NOT NULL DEFAULT '',
  videos jsonb NOT NULL DEFAULT '[]'::jsonb,
  site_content jsonb NOT NULL DEFAULT '{}'::jsonb,
  site_brand jsonb NOT NULL DEFAULT '{}'::jsonb,
  site_theme jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS contact_messages (
  id text PRIMARY KEY,
  name text NOT NULL,
  email text NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  read boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS contact_messages_created_idx ON contact_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS contact_messages_read_idx ON contact_messages(read);

CREATE TABLE IF NOT EXISTS testimonials (
  id text PRIMARY KEY,
  name text NOT NULL,
  role text NOT NULL DEFAULT '',
  city text NOT NULL DEFAULT '',
  rating integer NOT NULL DEFAULT 5 CHECK (rating BETWEEN 1 AND 5),
  text text NOT NULL,
  verified boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS testimonials_created_idx ON testimonials(created_at DESC);

CREATE TABLE IF NOT EXISTS chat_sessions (
  id text PRIMARY KEY,
  messages jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS chat_sessions_updated_idx ON chat_sessions(updated_at DESC);

CREATE TABLE IF NOT EXISTS users (
  user_id text PRIMARY KEY,
  email text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'member',
  env text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS users_email_idx ON users(email);

CREATE TABLE IF NOT EXISTS admin_credentials (
  id text PRIMARY KEY DEFAULT 'primary',
  email text NOT NULL,
  password_hash text NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS admin_password_resets (
  id text PRIMARY KEY,
  email text NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS admin_password_resets_email_expiry_idx ON admin_password_resets(email, expires_at DESC);

-- Supports one-time migration reconciliation without copying source documents into logs.
CREATE TABLE IF NOT EXISTS migration_audit (
  id bigserial PRIMARY KEY,
  source_collection text NOT NULL,
  source_count bigint NOT NULL,
  target_count bigint NOT NULL,
  checked_at timestamptz NOT NULL DEFAULT now(),
  notes text
);
