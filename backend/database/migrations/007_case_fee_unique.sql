DO $$
DECLARE
    duplicate_case_ids TEXT;
BEGIN
    SELECT string_agg(case_id::TEXT, ', ' ORDER BY case_id)
    INTO duplicate_case_ids
    FROM (
        SELECT case_id
        FROM case_fees
        GROUP BY case_id
        HAVING COUNT(*) > 1
    ) duplicates;
    IF duplicate_case_ids IS NOT NULL THEN
        RAISE EXCEPTION 'Duplicate case fee rows for case_ids: %', duplicate_case_ids;
    END IF;
END $$;

ALTER TABLE case_fees
    ADD CONSTRAINT uq_case_fees_case UNIQUE(case_id);
