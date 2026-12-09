CREATE TABLE IF NOT EXISTS scout_requests (
  id uuid PRIMARY KEY,
  request jsonb NOT NULL,
  status text NOT NULL DEFAULT 'queued'
    CHECK (status IN ('queued', 'ready', 'failed')),
  report jsonb,
  delivery text NOT NULL DEFAULT 'pending'
    CHECK (delivery IN ('pending', 'sending', 'sent', 'unconfirmed')),
  claim uuid,
  claim_until timestamptz
);

CREATE TABLE IF NOT EXISTS scout_report_cache (
  key text PRIMARY KEY,
  value jsonb NOT NULL,
  expires_at timestamptz NOT NULL
);
