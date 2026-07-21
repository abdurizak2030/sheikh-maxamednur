-- =====================================================================
-- Maktabada Sh. Maxamednur Ibrahim — Database Schema
-- Target: Neon PostgreSQL (or any standard PostgreSQL 14+)
-- =====================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto; -- for gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS citext;   -- for case-insensitive unique emails

-- ---------------------------------------------------------------------
-- USERS  (app users + admins + super admin, RBAC via `role`)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS users (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                  TEXT NOT NULL,
  email                 CITEXT NOT NULL UNIQUE,
  phone                 TEXT NOT NULL DEFAULT '',
  password_hash         TEXT NOT NULL,
  role                  TEXT NOT NULL DEFAULT 'user'
                          CHECK (role IN ('user', 'admin', 'super_admin')),
  is_active             BOOLEAN NOT NULL DEFAULT TRUE,
  avatar_url            TEXT NOT NULL DEFAULT '', -- can hold a data: URL (user-uploaded, cropped client-side) or a static path
  favorites             TEXT[] NOT NULL DEFAULT '{}',
  downloads             TEXT[] NOT NULL DEFAULT '{}',
  total_listening_time  INTEGER NOT NULL DEFAULT 0,
  played_items          JSONB NOT NULL DEFAULT '{}',
  completed_books       TEXT[] NOT NULL DEFAULT '{}',
  notify_new_lessons    BOOLEAN NOT NULL DEFAULT TRUE,
  language              TEXT NOT NULL DEFAULT 'so' CHECK (language IN ('so', 'en', 'ar')),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Safe to re-run against a database created before these columns existed.
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_new_lessons BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS language TEXT NOT NULL DEFAULT 'so';

CREATE INDEX IF NOT EXISTS idx_users_role ON users (role);

-- ---------------------------------------------------------------------
-- SCIENCES (Funuun)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS sciences (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL,
  image         TEXT NOT NULL DEFAULT 'indigo',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- BOOKS (Kutub)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS books (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  cover_image   TEXT NOT NULL DEFAULT '',
  science_id    TEXT NOT NULL REFERENCES sciences(id) ON DELETE CASCADE,
  teacher_name  TEXT NOT NULL DEFAULT 'Sh. Maxamednur Ibrahim',
  pdf_url       TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_books_science_id ON books (science_id);

-- ---------------------------------------------------------------------
-- LESSONS (Casharro)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS lessons (
  id              TEXT PRIMARY KEY,
  title           TEXT NOT NULL,
  audio_url       TEXT NOT NULL,
  duration        TEXT NOT NULL DEFAULT '00:00',
  lesson_number   INTEGER NOT NULL DEFAULT 1,
  book_id         TEXT NOT NULL REFERENCES books(id) ON DELETE CASCADE,
  video_url       TEXT,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_lessons_book_id ON lessons (book_id);

-- ---------------------------------------------------------------------
-- The Lectures (Muxaadarooyin) feature has been removed. This drop is
-- idempotent and safe to re-run against databases that still have the
-- old table from a previous version.
-- ---------------------------------------------------------------------
DROP TABLE IF EXISTS lectures CASCADE;

-- ---------------------------------------------------------------------
-- ALBUMS (Sawir Galleries)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS albums (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  cover_image   TEXT NOT NULL DEFAULT '',
  images        TEXT[] NOT NULL DEFAULT '{}',
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ---------------------------------------------------------------------
-- NOTIFICATIONS (Push notification log)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS notifications (
  id            TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  body          TEXT NOT NULL,
  sender_id     UUID REFERENCES users(id) ON DELETE SET NULL,
  sender_name   TEXT NOT NULL DEFAULT 'Admin',
  type          TEXT NOT NULL DEFAULT 'announcement' CHECK (type IN ('announcement', 'new_lesson')),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE notifications ADD COLUMN IF NOT EXISTS type TEXT NOT NULL DEFAULT 'announcement';

-- ---------------------------------------------------------------------
-- CONTACT ADMIN MESSAGES
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS admin_messages (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES users(id) ON DELETE SET NULL,
  user_name     TEXT NOT NULL,
  user_email    TEXT NOT NULL,
  subject       TEXT NOT NULL DEFAULT '',
  body          TEXT NOT NULL,
  status        TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'replied', 'archived')),
  admin_reply   TEXT,
  replied_at    TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_admin_messages_status ON admin_messages (status);

-- ---------------------------------------------------------------------
-- REFRESH TOKENS (for secure session renewal / revocation)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  token_hash    TEXT NOT NULL UNIQUE,
  expires_at    TIMESTAMPTZ NOT NULL,
  revoked       BOOLEAN NOT NULL DEFAULT FALSE,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user_id ON refresh_tokens (user_id);

-- ---------------------------------------------------------------------
-- Auto-update `updated_at` trigger helper
-- ---------------------------------------------------------------------
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOR t IN SELECT unnest(ARRAY['users','sciences','books','lessons','albums'])
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS trg_set_updated_at ON %I', t);
    EXECUTE format(
      'CREATE TRIGGER trg_set_updated_at BEFORE UPDATE ON %I FOR EACH ROW EXECUTE FUNCTION set_updated_at()',
      t
    );
  END LOOP;
END $$;
