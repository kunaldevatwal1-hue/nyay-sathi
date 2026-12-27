ALTER TABLE lawyers
    ADD COLUMN IF NOT EXISTS phone VARCHAR(20),
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE clients
    ADD COLUMN IF NOT EXISTS notes TEXT,
    ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW();

ALTER TABLE lawyers
    DROP CONSTRAINT IF EXISTS lawyers_phone_check;

ALTER TABLE lawyers
    ADD CONSTRAINT lawyers_phone_check
    CHECK (phone IS NULL OR phone ~ '^[0-9+() -]{7,20}$');

CREATE INDEX IF NOT EXISTS idx_lawyers_email ON lawyers(email);
CREATE INDEX IF NOT EXISTS idx_clients_lawyer_name ON clients(lawyer_id, name);
CREATE INDEX IF NOT EXISTS idx_clients_lawyer_phone ON clients(lawyer_id, phone);

