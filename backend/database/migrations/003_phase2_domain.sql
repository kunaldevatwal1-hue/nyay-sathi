CREATE TABLE IF NOT EXISTS cases (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    lawyer_id INTEGER NOT NULL REFERENCES lawyers(id) ON DELETE CASCADE,
    client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    cnr_number VARCHAR(16),
    case_number VARCHAR(100),
    case_type VARCHAR(100),
    case_year INTEGER,
    filing_number VARCHAR(100),
    filing_date DATE,
    registration_number VARCHAR(100),
    registration_date DATE,
    case_title TEXT,
    court_name VARCHAR(255),
    court_complex VARCHAR(255),
    judge_name VARCHAR(255),
    state VARCHAR(100),
    district VARCHAR(100),
    case_status VARCHAR(100),
    current_stage VARCHAR(255),
    next_hearing_date DATE,
    disposal_date DATE,
    description TEXT,
    source VARCHAR(20) NOT NULL DEFAULT 'manual',
    last_synced_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT cases_cnr_check CHECK (
        cnr_number IS NULL OR (
            cnr_number = BTRIM(cnr_number)
            AND cnr_number ~ '^[A-Za-z0-9]{16}$'
        )
    ),
    CONSTRAINT cases_source_check CHECK (source IN ('manual', 'ecourts')),
    CONSTRAINT cases_client_lawyer_check CHECK (
        NOT (client_id IS NOT NULL AND lawyer_id IS NULL)
    )
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_cases_lawyer_cnr
    ON cases(lawyer_id, cnr_number)
    WHERE cnr_number IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_cases_lawyer_next_hearing
    ON cases(lawyer_id, next_hearing_date);
CREATE INDEX IF NOT EXISTS idx_cases_lawyer_number
    ON cases(lawyer_id, case_number);
CREATE INDEX IF NOT EXISTS idx_cases_lawyer_status
    ON cases(lawyer_id, case_status);

CREATE TABLE IF NOT EXISTS case_parties (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
    party_name VARCHAR(255) NOT NULL,
    party_type VARCHAR(100) NOT NULL,
    advocate_name VARCHAR(255),
    address TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_case_parties_case ON case_parties(case_id);
CREATE INDEX IF NOT EXISTS idx_case_parties_name ON case_parties(party_name);

CREATE TABLE IF NOT EXISTS case_clients (
    case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    client_id INTEGER NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (case_id, client_id)
);

CREATE TABLE IF NOT EXISTS hearings (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    hearing_date DATE NOT NULL,
    case_stage VARCHAR(255),
    purpose TEXT,
    proceedings TEXT,
    next_hearing_date DATE,
    lawyer_notes TEXT,
    source VARCHAR(20) NOT NULL DEFAULT 'manual',
    external_reference VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT hearings_source_check CHECK (source IN ('manual', 'ecourts'))
);

CREATE INDEX IF NOT EXISTS idx_hearings_case_date ON hearings(case_id, hearing_date);
CREATE INDEX IF NOT EXISTS idx_hearings_next_date ON hearings(next_hearing_date);
CREATE UNIQUE INDEX IF NOT EXISTS uq_hearings_external
    ON hearings(case_id, external_reference)
    WHERE external_reference IS NOT NULL;

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    order_date DATE,
    order_title VARCHAR(255),
    order_type VARCHAR(100),
    order_summary TEXT,
    document_url TEXT,
    source VARCHAR(20) NOT NULL DEFAULT 'manual',
    external_reference VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT orders_source_check CHECK (source IN ('manual', 'ecourts'))
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_orders_external
    ON orders(case_id, external_reference)
    WHERE external_reference IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_orders_case_date ON orders(case_id, order_date);

CREATE TABLE IF NOT EXISTS case_fees (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    agreed_amount NUMERIC(14,2) NOT NULL CHECK (agreed_amount >= 0),
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    fee_id INTEGER REFERENCES case_fees(id) ON DELETE SET NULL,
    amount NUMERIC(14,2) NOT NULL CHECK (amount >= 0),
    payment_date DATE NOT NULL,
    payment_method VARCHAR(100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_case_fees_case ON case_fees(case_id);
CREATE INDEX IF NOT EXISTS idx_payments_case_date ON payments(case_id, payment_date);

CREATE TABLE IF NOT EXISTS case_sync_logs (
    id INTEGER GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id INTEGER NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    sync_status VARCHAR(20) NOT NULL,
    started_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    error_message TEXT,
    CONSTRAINT case_sync_logs_status_check
        CHECK (sync_status IN ('started', 'succeeded', 'failed'))
);

CREATE INDEX IF NOT EXISTS idx_case_sync_logs_case ON case_sync_logs(case_id, started_at DESC);

