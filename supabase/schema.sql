-- ============================================================================
-- WIDE ÉPARGNE ET PRÊT - Schéma Supabase (PostgreSQL + Temps Réel)
-- À exécuter dans le SQL Editor de votre projet Supabase
-- ============================================================================

-- 1. Utilisateurs (Authentification multi-appareils par nom d'utilisateur + mot de passe)
CREATE TABLE IF NOT EXISTS public.users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'ADMIN',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  security_question TEXT NOT NULL,
  security_answer_hash TEXT NOT NULL
);

-- 2. Membres
CREATE TABLE IF NOT EXISTS public.members (
  id TEXT PRIMARY KEY,
  member_number TEXT UNIQUE NOT NULL,
  full_name TEXT NOT NULL,
  photo TEXT,
  gender TEXT NOT NULL,
  birth_date TEXT NOT NULL,
  address TEXT DEFAULT '',
  whatsapp TEXT NOT NULL,
  join_date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'ACTIF',
  archive_at TIMESTAMPTZ
);

-- 3. Dépôts d'épargne
CREATE TABLE IF NOT EXISTS public.deposits (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  member_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'CDF')),
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'ACTIF',
  cancelled_at TIMESTAMPTZ,
  cancel_reason TEXT
);

-- 4. Prêts
CREATE TABLE IF NOT EXISTS public.loans (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  member_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  principal BIGINT NOT NULL,
  interest_rate DOUBLE PRECISION NOT NULL DEFAULT 10,
  interest_amount BIGINT NOT NULL DEFAULT 0,
  total_due BIGINT NOT NULL DEFAULT 0,
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'CDF')),
  date_granted TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  due_date TIMESTAMPTZ NOT NULL,
  duration_days INTEGER NOT NULL DEFAULT 30,
  status TEXT NOT NULL DEFAULT 'EN_COURS',
  comments TEXT DEFAULT '',
  closed_at TIMESTAMPTZ
);

-- 5. Remboursements
CREATE TABLE IF NOT EXISTS public.repayments (
  id TEXT PRIMARY KEY,
  code TEXT UNIQUE NOT NULL,
  loan_id TEXT NOT NULL REFERENCES public.loans(id) ON DELETE CASCADE,
  amount BIGINT NOT NULL,
  currency TEXT NOT NULL CHECK (currency IN ('USD', 'CDF')),
  date TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  notes TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'ACTIF',
  cancelled_at TIMESTAMPTZ,
  cancel_reason TEXT
);

-- 6. Notifications WhatsApp
CREATE TABLE IF NOT EXISTS public.notifications (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  type TEXT NOT NULL,
  message TEXT NOT NULL,
  sent_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  status TEXT NOT NULL DEFAULT 'SUCCES',
  channel TEXT NOT NULL DEFAULT 'WHATSAPP'
);

-- 7. Journaux d'audit
CREATE TABLE IF NOT EXISTS public.audit_logs (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  table_name TEXT NOT NULL,
  operation TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  old_val JSONB,
  new_val JSONB
);

-- 8. Journaux de connexion
CREATE TABLE IF NOT EXISTS public.connection_logs (
  id TEXT PRIMARY KEY,
  username TEXT NOT NULL,
  timestamp TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  ip TEXT NOT NULL DEFAULT '127.0.0.1',
  status TEXT NOT NULL
);

-- ============================================================================
-- ACTIVATION DE LA SYNCHRONISATION TEMPS RÉEL (SUPABASE REALTIME)
-- ============================================================================
ALTER PUBLICATION supabase_realtime ADD TABLE public.users;
ALTER PUBLICATION supabase_realtime ADD TABLE public.members;
ALTER PUBLICATION supabase_realtime ADD TABLE public.deposits;
ALTER PUBLICATION supabase_realtime ADD TABLE public.loans;
ALTER PUBLICATION supabase_realtime ADD TABLE public.repayments;
ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
ALTER PUBLICATION supabase_realtime ADD TABLE public.audit_logs;
ALTER PUBLICATION supabase_realtime ADD TABLE public.connection_logs;

-- ============================================================================
-- POLITIQUES RLS (Accès application desktop Wide épargne et prêt)
-- ============================================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.deposits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.loans ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.repayments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.connection_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "wide_access_users" ON public.users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "wide_access_members" ON public.members FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "wide_access_deposits" ON public.deposits FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "wide_access_loans" ON public.loans FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "wide_access_repayments" ON public.repayments FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "wide_access_notifications" ON public.notifications FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "wide_access_audit_logs" ON public.audit_logs FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "wide_access_connection_logs" ON public.connection_logs FOR ALL USING (true) WITH CHECK (true);
