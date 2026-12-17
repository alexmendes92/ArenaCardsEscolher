CREATE TABLE IF NOT EXISTS ac_identity (
  singleton boolean PRIMARY KEY CHECK(singleton), signature text NOT NULL
);
CREATE TABLE IF NOT EXISTS ac_batch (
  digest text PRIMARY KEY, imported_at timestamptz NOT NULL DEFAULT now(), rows integer NOT NULL
);
-- Private CRM candidates, never identities. Source values and address are sealed.
CREATE TABLE IF NOT EXISTS ac_customer (
  id text PRIMARY KEY, payload text NOT NULL, phone_hint text, fingerprint text NOT NULL,
  batch text NOT NULL REFERENCES ac_batch(digest)
);
CREATE INDEX IF NOT EXISTS ac_customer_phone ON ac_customer(phone_hint);
CREATE TABLE IF NOT EXISTS ac_account (
  id uuid PRIMARY KEY, phone_key text NOT NULL UNIQUE, customer_id text UNIQUE REFERENCES ac_customer(id),
  generation uuid NOT NULL, approved_customer text
);
CREATE TABLE IF NOT EXISTS ac_grant (
  digest text PRIMARY KEY, phone_key text UNIQUE NOT NULL, customer_id text REFERENCES ac_customer(id),
  expected_account uuid REFERENCES ac_account(id), expected_generation uuid, approved_customer text,
  valid_until timestamptz NOT NULL
);
CREATE TABLE IF NOT EXISTS ac_session (
  digest text PRIMARY KEY, account_id uuid NOT NULL REFERENCES ac_account(id), expires timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS ac_session_account ON ac_session(account_id);
CREATE TABLE IF NOT EXISTS ac_address (
  id uuid PRIMARY KEY, account_id uuid NOT NULL REFERENCES ac_account(id), payload text NOT NULL
);
CREATE INDEX IF NOT EXISTS ac_address_account ON ac_address(account_id);
CREATE TABLE IF NOT EXISTS ac_request (
  phone_key text PRIMARY KEY, phone text NOT NULL, requested_at timestamptz NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS ac_review (
  id uuid PRIMARY KEY, action text NOT NULL, phone_key text NOT NULL, evidence text NOT NULL,
  at timestamptz NOT NULL DEFAULT now()
);

-- Indícios para a equipe, não autorização nem fusão de cadastros.
CREATE OR REPLACE VIEW ac_possible_match AS
  WITH shared_phones AS (
    SELECT array_agg(id ORDER BY id) AS ids FROM ac_customer
    WHERE phone_hint IS NOT NULL GROUP BY phone_hint HAVING count(*)>1
  )
  SELECT a.id AS first_id, b.id AS second_id, 'telefone' AS reason
  FROM shared_phones s CROSS JOIN LATERAL unnest(s.ids) a(id)
    CROSS JOIN LATERAL unnest(s.ids) b(id) WHERE a.id<b.id
  UNION ALL
  SELECT a.id, b.id, 'id de origem'
  FROM ac_customer a JOIN ac_customer b ON b.id='operacional:' || a.id
  UNION ALL
  SELECT a.id, b.id, 'id de contato'
  FROM ac_customer a JOIN ac_customer b ON b.id='operacional:contato:' || a.id;
CREATE INDEX IF NOT EXISTS ac_request_time ON ac_request(requested_at);
