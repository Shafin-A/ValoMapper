DROP INDEX IF EXISTS stripe_webhook_events_stale_claim_idx;

UPDATE stripe_webhook_events
SET processed_at = COALESCE(processed_at, processing_started_at, NOW())
WHERE processed_at IS NULL;

ALTER TABLE stripe_webhook_events
    ALTER COLUMN processed_at SET NOT NULL,
    DROP COLUMN processing_started_at;
