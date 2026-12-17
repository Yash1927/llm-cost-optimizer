-- TokenTrim database (Postgres on Neon). Safe to run more than once:
--   psql "$DATABASE_URL" -f db/schema.sql

-- A saved report: the workload and its totals. No personal data lives here, which is what makes the
-- public /r/<id> page safe to share. Results are recalculated from the workload at the saved price date.
create table if not exists reports (
  id text primary key,
  workload jsonb not null,
  prices_as_of date not null,
  current_monthly numeric(14, 2) not null,
  optimised_monthly numeric(14, 2) not null,
  annual_saving numeric(14, 2) not null,
  verdict text not null check (verdict in ('high', 'normal', 'low')),
  created_at timestamptz not null default now()
);

-- People who asked for their report by email or for a price-drop alert. Never shown publicly.
create table if not exists leads (
  id bigserial primary key,
  report_id text references reports (id) on delete set null,
  email text not null,
  company text,
  role text,
  spend_band text,
  intent text not null check (intent in ('report', 'price_alert')),
  wants_call boolean not null default false,
  ip_hash text not null,
  created_at timestamptz not null default now()
);
create index if not exists leads_report_id on leads (report_id);
create index if not exists leads_created_at on leads (created_at);

-- Rate limits and the LLM spend cap. Keys expire; expired rows are swept from time to time.
create table if not exists counters (
  key text primary key,
  value bigint not null,
  expires_at timestamptz not null
);
create index if not exists counters_expires_at on counters (expires_at);
