ALTER TABLE stripe_webhook_events
    ALTER COLUMN processed_at DROP NOT NULL,
    ADD COLUMN processing_started_at TIMESTAMPTZ;

CREATE INDEX stripe_webhook_events_stale_claim_idx
    ON stripe_webhook_events (processing_started_at)
    WHERE processed_at IS NULL;
