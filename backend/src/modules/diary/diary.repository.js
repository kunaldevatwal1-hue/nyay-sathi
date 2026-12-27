import pool from "../../config/db.js";

export async function diary(lawyerId,{date,from,to,court="",upcoming=false,historical=false}={}) {
    const params=[lawyerId,date||null,from||null,to||null,court];
    const r=await pool.query(`
      WITH diary_hearings AS (
        SELECT c.id case_id,c.lawyer_id,c.case_number,c.cnr_number,c.court_name,
               h.id hearing_id,h.hearing_date,h.next_hearing_date,h.case_stage,h.lawyer_notes,h.status,
               CASE WHEN h.status='scheduled' THEN h.hearing_date ELSE h.next_hearing_date END target_date
        FROM cases c JOIN hearings h ON h.case_id=c.id
        WHERE c.lawyer_id=$1
          AND (
            ($2::date IS NOT NULL AND (h.hearing_date=$2 OR h.next_hearing_date=$2))
            OR ($3::date IS NOT NULL AND $4::date IS NOT NULL AND
                (h.hearing_date BETWEEN $3 AND $4 OR h.next_hearing_date BETWEEN $3 AND $4))
            OR ($2::date IS NULL AND ($3::date IS NULL OR $4::date IS NULL) AND $5<>'' AND c.court_name ILIKE '%'||$5||'%')
          )
      )
      SELECT dh.*, (
        SELECT MAX(h2.hearing_date) FROM hearings h2
        WHERE h2.case_id=dh.case_id AND h2.hearing_date < COALESCE(dh.target_date,dh.hearing_date)
      ) previous_hearing_date,
      COALESCE(dh.target_date,dh.hearing_date) hearing_date,
      (SELECT string_agg(cp.party_name, ', ' ORDER BY cp.id) FROM case_parties cp WHERE cp.case_id=dh.case_id) party_names
      FROM diary_hearings dh
      WHERE ($5='' OR dh.court_name ILIKE '%'||$5||'%')
      ORDER BY COALESCE(dh.target_date,dh.hearing_date),dh.case_id`,
    params);
    return r.rows;
}

