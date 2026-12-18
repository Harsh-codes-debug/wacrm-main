-- ============================================================
-- 061_advanced_automations_integrations.sql
-- El Colonia CRM — Visual Workflow Engine & Marketplace Integrations
-- Idempotent migration (safe to re-run).
-- ============================================================

-- 1. Visual Workflows
CREATE TABLE IF NOT EXISTS ec_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  category TEXT NOT NULL DEFAULT 'operations'
    CHECK (category IN ('acquisition', 'orders', 'recovery', 'retention', 'operations')),
  status TEXT NOT NULL DEFAULT 'draft'
    CHECK (status IN ('draft', 'active', 'paused', 'disabled')),
  trigger_type TEXT NOT NULL,
  trigger_config JSONB NOT NULL DEFAULT '{}'::jsonb,
  graph_json JSONB NOT NULL DEFAULT '{"nodes":[],"edges":[]}'::jsonb,
  retry_policy JSONB NOT NULL DEFAULT '{"maxRetries":2,"backoffSeconds":30}'::jsonb,
  requires_opt_in BOOLEAN NOT NULL DEFAULT true,
  schedule_cron TEXT,
  next_run_at TIMESTAMPTZ,
  webhook_secret_enc TEXT,
  execution_count INTEGER NOT NULL DEFAULT 0,
  success_count INTEGER NOT NULL DEFAULT 0,
  failed_count INTEGER NOT NULL DEFAULT 0,
  last_run_at TIMESTAMPTZ,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ec_workflows_account_status ON ec_workflows(account_id, status);
CREATE INDEX IF NOT EXISTS idx_ec_workflows_trigger ON ec_workflows(account_id, trigger_type)
  WHERE status = 'active';
CREATE INDEX IF NOT EXISTS idx_ec_workflows_next_run ON ec_workflows(next_run_at)
  WHERE status = 'active' AND next_run_at IS NOT NULL;

ALTER TABLE ec_workflows ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members can read ec_workflows" ON ec_workflows;
DROP POLICY IF EXISTS "Agents can write ec_workflows" ON ec_workflows;
CREATE POLICY "Members can read ec_workflows" ON ec_workflows
  FOR SELECT USING (is_account_member(account_id, 'viewer'));
CREATE POLICY "Agents can write ec_workflows" ON ec_workflows
  FOR ALL USING (is_account_member(account_id, 'agent'))
  WITH CHECK (is_account_member(account_id, 'agent'));

-- 2. Workflow Execution History (with idempotency protection)
CREATE TABLE IF NOT EXISTS ec_workflow_runs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  workflow_id UUID NOT NULL REFERENCES ec_workflows(id) ON DELETE CASCADE,
  idempotency_key TEXT NOT NULL,
  trigger_type TEXT NOT NULL,
  mode TEXT NOT NULL DEFAULT 'live' CHECK (mode IN ('live', 'demo')),
  status TEXT NOT NULL
    CHECK (status IN ('success', 'simulated', 'failed', 'partial', 'skipped_consent')),
  attempt_count INTEGER NOT NULL DEFAULT 1,
  trigger_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  step_logs JSONB NOT NULL DEFAULT '[]'::jsonb,
  error_message TEXT,
  duration_ms INTEGER NOT NULL DEFAULT 0,
  triggered_by TEXT,
  started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(account_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_ec_workflow_runs_wf ON ec_workflow_runs(workflow_id, started_at DESC);

ALTER TABLE ec_workflow_runs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Members can read ec_workflow_runs" ON ec_workflow_runs;
DROP POLICY IF EXISTS "Agents can insert ec_workflow_runs" ON ec_workflow_runs;
CREATE POLICY "Members can read ec_workflow_runs" ON ec_workflow_runs
  FOR SELECT USING (is_account_member(account_id, 'viewer'));
CREATE POLICY "Agents can insert ec_workflow_runs" ON ec_workflow_runs
  FOR INSERT WITH CHECK (is_account_member(account_id, 'agent'));

-- 3. Persistent Delayed / Scheduled Jobs Queue
CREATE TABLE IF NOT EXISTS ec_workflow_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  workflow_id UUID NOT NULL REFERENCES ec_workflows(id) ON DELETE CASCADE,
  run_id UUID REFERENCES ec_workflow_runs(id) ON DELETE CASCADE,
  resume_node_id TEXT,
  payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  run_at TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'processing', 'completed', 'failed', 'cancelled')),
  attempts INTEGER NOT NULL DEFAULT 0,
  max_attempts INTEGER NOT NULL DEFAULT 3,
  last_error TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ec_workflow_jobs_due ON ec_workflow_jobs(run_at)
  WHERE status = 'pending';

ALTER TABLE ec_workflow_jobs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read ec_workflow_jobs" ON ec_workflow_jobs;
CREATE POLICY "Admins can read ec_workflow_jobs" ON ec_workflow_jobs
  FOR SELECT USING (is_account_member(account_id, 'admin'));

-- 4. Persistent Rate-Limit Buckets (webhook & manual trigger protection)
CREATE TABLE IF NOT EXISTS ec_rate_limit_buckets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  account_id UUID NOT NULL REFERENCES accounts(id) ON DELETE CASCADE,
  bucket_key TEXT NOT NULL,
  window_start TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  count INTEGER NOT NULL DEFAULT 1,
  UNIQUE(account_id, bucket_key)
);

ALTER TABLE ec_rate_limit_buckets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins can read ec_rate_limit_buckets" ON ec_rate_limit_buckets;
CREATE POLICY "Admins can read ec_rate_limit_buckets" ON ec_rate_limit_buckets
  FOR SELECT USING (is_account_member(account_id, 'admin'));

-- 5. Expand ec_integration_configs to support all Marketplace providers
ALTER TABLE ec_integration_configs
  ALTER COLUMN store_url DROP NOT NULL,
  ALTER COLUMN consumer_key_enc DROP NOT NULL,
  ALTER COLUMN consumer_secret_enc DROP NOT NULL,
  ALTER COLUMN webhook_secret_enc DROP NOT NULL;

ALTER TABLE ec_integration_configs
  ADD COLUMN IF NOT EXISTS credentials_enc TEXT,
  ADD COLUMN IF NOT EXISTS public_metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS last_error TEXT;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'ec_integration_configs_provider_check'
  ) THEN
    ALTER TABLE ec_integration_configs DROP CONSTRAINT ec_integration_configs_provider_check;
  END IF;
END $$;

ALTER TABLE ec_integration_configs
  ADD CONSTRAINT ec_integration_configs_provider_check
  CHECK (char_length(provider) BETWEEN 2 AND 64);

-- Triggers for updated_at
DROP TRIGGER IF EXISTS set_updated_at ON ec_workflows;
DROP TRIGGER IF EXISTS set_updated_at ON ec_workflow_jobs;
CREATE TRIGGER set_updated_at BEFORE UPDATE ON ec_workflows
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER set_updated_at BEFORE UPDATE ON ec_workflow_jobs
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- 6. Extend redeem_invitation data guard for all new account-scoped tables
CREATE OR REPLACE FUNCTION public.redeem_invitation(
  p_token_hash TEXT
) RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_caller_id UUID := auth.uid();
  v_inv account_invitations%ROWTYPE;
  v_old_account_id UUID;
  v_old_account_owner UUID;
  v_has_other_members BOOLEAN;
  v_has_data BOOLEAN;
BEGIN
  IF v_caller_id IS NULL THEN
    RAISE EXCEPTION 'Unauthorized' USING ERRCODE = '42501';
  END IF;

  SELECT * INTO v_inv
  FROM account_invitations
  WHERE token_hash = p_token_hash
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Invitation not found' USING ERRCODE = '22023';
  END IF;
  IF v_inv.accepted_at IS NOT NULL THEN
    RAISE EXCEPTION 'Invitation has already been redeemed'
      USING ERRCODE = '22023';
  END IF;
  IF v_inv.expires_at <= NOW() THEN
    RAISE EXCEPTION 'Invitation has expired' USING ERRCODE = '22023';
  END IF;

  SELECT p.account_id, a.owner_user_id
  INTO v_old_account_id, v_old_account_owner
  FROM profiles p
  JOIN accounts a ON a.id = p.account_id
  WHERE p.user_id = v_caller_id
  FOR UPDATE OF p, a;

  IF v_old_account_id IS NULL THEN
    RAISE EXCEPTION 'Caller has no profile' USING ERRCODE = '42501';
  END IF;

  IF v_old_account_id = v_inv.account_id THEN
    RAISE EXCEPTION 'You are already a member of this account'
      USING ERRCODE = '23505';
  END IF;

  IF v_old_account_owner <> v_caller_id THEN
    RAISE EXCEPTION 'You are already in a shared account; sign up with a different email to join this one'
      USING ERRCODE = '23505';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE account_id = v_old_account_id
      AND user_id <> v_caller_id
  ) INTO v_has_other_members;

  IF v_has_other_members THEN
    RAISE EXCEPTION 'Your account has other members; remove them or transfer ownership before joining another account'
      USING ERRCODE = '23505';
  END IF;

  SELECT EXISTS (
    SELECT 1 FROM contacts WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM conversations WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM broadcasts WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automations WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automation_logs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM automation_pending_executions WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM flows WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM flow_runs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM pipelines WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM deals WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM message_templates WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM tags WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM custom_fields WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM contact_notes WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM whatsapp_config WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM api_keys WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM webhook_endpoints WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM quick_replies WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM notifications WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_configs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_knowledge_documents WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_knowledge_chunks WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ai_usage_log WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_products WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_orders WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_abandoned_carts WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_integration_configs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_webhook_events WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_sync_logs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_audit_logs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_workflows WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_workflow_runs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_workflow_jobs WHERE account_id = v_old_account_id
    UNION ALL SELECT 1 FROM ec_rate_limit_buckets WHERE account_id = v_old_account_id
    LIMIT 1
  ) INTO v_has_data;

  IF v_has_data THEN
    RAISE EXCEPTION 'Your account already contains data; sign up with a different email to join this one'
      USING ERRCODE = '23505';
  END IF;

  UPDATE profiles
  SET account_id = v_inv.account_id,
      account_role = v_inv.role
  WHERE user_id = v_caller_id;

  UPDATE account_invitations
  SET accepted_at = NOW(),
      accepted_by_user_id = v_caller_id
  WHERE id = v_inv.id;

  DELETE FROM accounts WHERE id = v_old_account_id;

  RETURN v_inv.account_id;
END;
$$;

ALTER FUNCTION public.redeem_invitation(TEXT) OWNER TO postgres;
REVOKE ALL ON FUNCTION public.redeem_invitation(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.redeem_invitation(TEXT) TO authenticated;
