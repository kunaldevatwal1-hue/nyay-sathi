INSERT INTO hearings(case_id, hearing_date, source, status)
SELECT c.id, c.next_hearing_date, 'manual', 'scheduled'
FROM cases c
WHERE c.next_hearing_date >= CURRENT_DATE
  AND NOT EXISTS (
      SELECT 1 FROM hearings h
      WHERE h.case_id=c.id
        AND h.hearing_date=c.next_hearing_date
        AND h.status='scheduled'
  );
