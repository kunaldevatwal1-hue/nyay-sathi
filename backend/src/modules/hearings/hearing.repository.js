import pool, { withTransaction } from "../../config/db.js";

async function ownedCase(client, lawyerId, caseId) {
    const result = await client.query(
        "SELECT id FROM cases WHERE id = $1 AND lawyer_id = $2",
        [caseId, lawyerId]
    );
    return result.rows[0] || null;
}

export async function createHearing(lawyerId, caseId, data) {
    return withTransaction(async client => {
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
            if (data.next_hearing_date <= result.rows[0].hearing_date) {
                const error = new Error("next_hearing_date must be after hearing_date");
                error.statusCode = 400;
                throw error;
            }
            await client.query(
                `INSERT INTO hearings(case_id,hearing_date,status,source)
                 VALUES($1,$2,'scheduled','manual')
                 ON CONFLICT (case_id,hearing_date) WHERE status='scheduled' DO NOTHING`,
                [caseId, data.next_hearing_date]
            );
        }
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
        return result.rows[0];
    });
}

export async function updateHearing(lawyerId, caseId, hearingId, data) {
    return withTransaction(async client => {
        if (!(await ownedCase(client, lawyerId, caseId))) return null;
        const allowed = ["hearing_date","case_stage","purpose","proceedings","next_hearing_date","lawyer_notes","status","external_reference"];
        const fields = Object.keys(data).filter(key => allowed.includes(key));
        if (!fields.length) return null;
        const existing = await client.query(
            "SELECT hearing_date FROM hearings WHERE id=$1 AND case_id=$2",
            [hearingId, caseId]
        );
        if (!existing.rows[0]) return null;
        const effectiveHearingDate = data.hearing_date ?? existing.rows[0].hearing_date;
        if (data.next_hearing_date && data.next_hearing_date <= effectiveHearingDate) {
            const error = new Error("next_hearing_date must be after hearing_date");
            error.statusCode = 400;
            throw error;
        }
        const set = fields.map((field,i) => `${field}=$${i+1}`).join(",");
        const values = fields.map(field => data[field]);
        const result = await client.query(
            `UPDATE hearings SET ${set},updated_at=NOW()
             WHERE id=$${values.length+1} AND case_id=$${values.length+2} RETURNING *`,
            [...values, hearingId, caseId]
        );
        if (result.rows[0] && data.next_hearing_date) {
            await client.query(
                `INSERT INTO hearings(case_id,hearing_date,status,source)
                 VALUES($1,$2,'scheduled','manual')
                 ON CONFLICT (case_id,hearing_date) WHERE status='scheduled' DO NOTHING`,
                [caseId, data.next_hearing_date]
            );
        }
        if (result.rows[0] && data.next_hearing_date) {
            await client.query(
                "UPDATE cases SET next_hearing_date=$1,current_stage=COALESCE($2,current_stage),updated_at=NOW() WHERE id=$3",
                [data.next_hearing_date, data.case_stage || null, caseId]
            );
        }
        return result.rows[0] || null;
    });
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
