import pool from "../../config/db.js";

async function ownedCase(client, lawyerId, caseId) {
    const result = await client.query(
        "SELECT id FROM cases WHERE id = $1 AND lawyer_id = $2",
        [caseId, lawyerId]
    );
    return result.rows[0] || null;
}

export async function createHearing(lawyerId, caseId, data) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        if (!(await ownedCase(client, lawyerId, caseId))) return null;
        const fields = ["case_id","hearing_date","case_stage","purpose","proceedings","next_hearing_date","lawyer_notes","source","external_reference","status"];
        const columns = ["case_id"];
        const values = [caseId];
        fields.slice(1).forEach(field => {
            if (data[field] !== undefined) { columns.push(field); values.push(data[field]); }
        });
        const placeholders = columns.map((_, i) => `$${i + 1}`);
        const result = await client.query(
            `INSERT INTO hearings (${columns.join(",")}) VALUES (${placeholders.join(",")}) RETURNING *`,
            values
        );
        if (data.next_hearing_date) {
            await client.query(
                "UPDATE cases SET next_hearing_date=$1, current_stage=COALESCE($2,current_stage), updated_at=NOW() WHERE id=$3",
                [data.next_hearing_date, data.case_stage || null, caseId]
            );
        } else if (data.status === "completed") {
            await client.query(
                "UPDATE cases SET current_stage=COALESCE($1,current_stage), updated_at=NOW() WHERE id=$2",
                [data.case_stage || null, caseId]
            );
        }
        await client.query("COMMIT");
        return result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function updateHearing(lawyerId, caseId, hearingId, data) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        if (!(await ownedCase(client, lawyerId, caseId))) return null;
        const allowed = ["hearing_date","case_stage","purpose","proceedings","next_hearing_date","lawyer_notes","status","external_reference"];
        const fields = Object.keys(data).filter(key => allowed.includes(key));
        if (!fields.length) return null;
        const set = fields.map((field,i) => `${field}=$${i+1}`).join(",");
        const values = fields.map(field => data[field]);
        const result = await client.query(
            `UPDATE hearings SET ${set},updated_at=NOW()
             WHERE id=$${values.length+1} AND case_id=$${values.length+2} RETURNING *`,
            [...values, hearingId, caseId]
        );
        if (result.rows[0] && data.next_hearing_date) {
            await client.query(
                "UPDATE cases SET next_hearing_date=$1,current_stage=COALESCE($2,current_stage),updated_at=NOW() WHERE id=$3",
                [data.next_hearing_date, data.case_stage || null, caseId]
            );
        }
        await client.query("COMMIT");
        return result.rows[0] || null;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function history(lawyerId, caseId) {
    const result = await pool.query(
        `SELECT h.* FROM hearings h JOIN cases c ON c.id=h.case_id
         WHERE c.lawyer_id=$1 AND h.case_id=$2 ORDER BY h.hearing_date DESC,h.id DESC`,
        [lawyerId, caseId]
    );
    return result.rows;
}

export async function upcoming(lawyerId, from = null, to = null) {
    const result = await pool.query(
        `SELECT c.id case_id,c.case_number,c.cnr_number,c.court_name,h.*
         FROM hearings h JOIN cases c ON c.id=h.case_id
         WHERE c.lawyer_id=$1 AND h.status='scheduled'
           AND ($2::date IS NULL OR h.hearing_date >= $2)
           AND ($3::date IS NULL OR h.hearing_date <= $3)
         ORDER BY h.hearing_date,c.id`,
        [lawyerId, from, to]
    );
    return result.rows;
}
