-- Add details JSONB to request_events for extra context (e.g. masterId on assign)
ALTER TABLE request_events
  ADD COLUMN IF NOT EXISTS details JSONB DEFAULT '{}';

COMMENT ON COLUMN request_events.details IS 'Extra data: e.g. {"masterId": 2} for assigned';
