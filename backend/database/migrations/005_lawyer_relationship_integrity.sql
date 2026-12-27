CREATE OR REPLACE FUNCTION enforce_case_primary_client_lawyer()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.client_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM clients WHERE id=NEW.client_id AND lawyer_id=NEW.lawyer_id
    ) THEN
        RAISE EXCEPTION 'primary client does not belong to case lawyer';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_cases_primary_client_lawyer ON cases;
CREATE TRIGGER trg_cases_primary_client_lawyer
BEFORE INSERT OR UPDATE OF lawyer_id, client_id ON cases
FOR EACH ROW EXECUTE FUNCTION enforce_case_primary_client_lawyer();

CREATE OR REPLACE FUNCTION enforce_case_client_lawyer()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM cases ca JOIN clients cl ON cl.id=NEW.client_id
        WHERE ca.id=NEW.case_id AND ca.lawyer_id=cl.lawyer_id
    ) THEN
        RAISE EXCEPTION 'case client does not belong to case lawyer';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_case_clients_lawyer ON case_clients;
CREATE TRIGGER trg_case_clients_lawyer
BEFORE INSERT OR UPDATE ON case_clients
FOR EACH ROW EXECUTE FUNCTION enforce_case_client_lawyer();

CREATE OR REPLACE FUNCTION enforce_case_party_client_lawyer()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.client_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM cases ca JOIN clients cl ON cl.id=NEW.client_id
        WHERE ca.id=NEW.case_id AND ca.lawyer_id=cl.lawyer_id
    ) THEN
        RAISE EXCEPTION 'party client does not belong to case lawyer';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_case_parties_client_lawyer ON case_parties;
CREATE TRIGGER trg_case_parties_client_lawyer
BEFORE INSERT OR UPDATE OF case_id, client_id ON case_parties
FOR EACH ROW EXECUTE FUNCTION enforce_case_party_client_lawyer();

CREATE OR REPLACE FUNCTION enforce_payment_fee_case()
RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
    IF NEW.fee_id IS NOT NULL AND NOT EXISTS (
        SELECT 1 FROM case_fees WHERE id=NEW.fee_id AND case_id=NEW.case_id
    ) THEN
        RAISE EXCEPTION 'fee does not belong to payment case';
    END IF;
    RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_payments_fee_case ON payments;
CREATE TRIGGER trg_payments_fee_case
BEFORE INSERT OR UPDATE OF case_id, fee_id ON payments
FOR EACH ROW EXECUTE FUNCTION enforce_payment_fee_case();
