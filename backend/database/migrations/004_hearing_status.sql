ALTER TABLE hearings
    ADD COLUMN IF NOT EXISTS status VARCHAR(20) NOT NULL DEFAULT 'completed';

ALTER TABLE hearings DROP CONSTRAINT IF EXISTS hearings_status_check;
ALTER TABLE hearings ADD CONSTRAINT hearings_status_check
    CHECK (status IN ('scheduled', 'completed', 'cancelled'));

DROP INDEX IF EXISTS uq_scheduled_hearing;
CREATE UNIQUE INDEX IF NOT EXISTS uq_scheduled_hearing
    ON hearings(case_id, hearing_date)
    WHERE status = 'scheduled';

