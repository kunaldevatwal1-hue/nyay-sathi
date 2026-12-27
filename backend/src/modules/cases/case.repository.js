import pool from "../../config/db.js";

export async function createCase(lawyerId, data) {
    if (data.client_id) {
        const client = await pool.query(
            "SELECT id FROM clients WHERE id = $1 AND lawyer_id = $2",
            [data.client_id, lawyerId]
        );
        if (!client.rows[0]) return null;
    }
    const fields = [
        "lawyer_id", "client_id", "cnr_number", "case_number", "case_type", "case_year",
        "filing_number", "filing_date", "registration_number", "registration_date",
        "case_title", "court_name", "court_complex", "judge_name", "state", "district",
        "case_status", "current_stage", "next_hearing_date", "disposal_date",
        "description", "source"
    ];
    const values = [lawyerId];
    const columns = ["lawyer_id"];
    fields.slice(1).forEach(field => {
        if (data[field] !== undefined) {
            columns.push(field);
            values.push(data[field]);
        }
    });
    const placeholders = columns.map((_, index) => `$${index + 1}`);
    const result = await pool.query(
        `INSERT INTO cases (${columns.join(", ")})
         VALUES (${placeholders.join(", ")}) RETURNING *`,
        values
    );
    return result.rows[0];
}

export async function getCase(lawyerId, id) {
    const result = await pool.query(
        "SELECT * FROM cases WHERE id = $1 AND lawyer_id = $2",
        [id, lawyerId]
    );
    return result.rows[0] || null;
}

export async function listCases(lawyerId, { search = "", court = "", status = "", limit = 20, offset = 0 }) {
    const result = await pool.query(
        `SELECT * FROM cases
         WHERE lawyer_id = $1
           AND ($2 = '' OR case_number ILIKE '%' || $2 || '%' OR cnr_number ILIKE '%' || $2 || '%' OR case_title ILIKE '%' || $2 || '%')
           AND ($3 = '' OR court_name ILIKE '%' || $3 || '%')
           AND ($4 = '' OR case_status ILIKE '%' || $4 || '%')
         ORDER BY id DESC LIMIT $5 OFFSET $6`,
        [lawyerId, search, court, status, limit, offset]
    );
    return result.rows;
}

export async function updateCase(lawyerId, id, data) {
    const allowed = [
        "client_id", "cnr_number", "case_number", "case_type", "case_year",
        "filing_number", "filing_date", "registration_number", "registration_date",
        "case_title", "court_name", "court_complex", "judge_name", "state", "district",
        "case_status", "current_stage", "next_hearing_date", "disposal_date",
        "description"
    ];
    const fields = Object.keys(data).filter(key => allowed.includes(key));
    if (!fields.length) return null;
    if (data.client_id) {
        const client = await pool.query(
            "SELECT id FROM clients WHERE id = $1 AND lawyer_id = $2",
            [data.client_id, lawyerId]
        );
        if (!client.rows[0]) return null;
    }
    const set = fields.map((field, index) => `${field} = $${index + 1}`).join(", ");
    const values = fields.map(field => data[field]);
    const result = await pool.query(
        `UPDATE cases SET ${set}, updated_at = NOW()
         WHERE id = $${values.length + 1} AND lawyer_id = $${values.length + 2} RETURNING *`,
        [...values, id, lawyerId]
    );
    return result.rows[0] || null;
}

export async function deleteCase(lawyerId, id) {
    const result = await pool.query(
        "DELETE FROM cases WHERE id = $1 AND lawyer_id = $2 RETURNING id",
        [id, lawyerId]
    );
    return result.rows[0] || null;
}

export async function addCaseClient(lawyerId, caseId, clientId) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const owned = await client.query(
            `SELECT ca.id FROM cases ca
             JOIN clients cl ON cl.id=$2 AND cl.lawyer_id=$1
             WHERE ca.id=$3 AND ca.lawyer_id=$1`,
            [lawyerId, clientId, caseId]
        );
        if (!owned.rows[0]) return null;
        const result = await client.query(
            `INSERT INTO case_clients(case_id, client_id) VALUES($1,$2)
             ON CONFLICT DO NOTHING RETURNING *`,
            [caseId, clientId]
        );
        await client.query("COMMIT");
        return result.rows[0] || { case_id: caseId, client_id: clientId };
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function listCaseClients(lawyerId, caseId) {
    const result = await pool.query(
        `SELECT cl.* FROM case_clients cc
         JOIN cases ca ON ca.id=cc.case_id
         JOIN clients cl ON cl.id=cc.client_id
         WHERE ca.lawyer_id=$1 AND cc.case_id=$2`,
        [lawyerId, caseId]
    );
    return result.rows;
}

export async function addCaseParty(lawyerId, caseId, data) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const owned = await client.query(
            "SELECT id FROM cases WHERE id=$1 AND lawyer_id=$2",
            [caseId, lawyerId]
        );
        if (!owned.rows[0]) return null;
        if (data.client_id) {
            const partyClient = await client.query(
                "SELECT id FROM clients WHERE id=$1 AND lawyer_id=$2",
                [data.client_id, lawyerId]
            );
            if (!partyClient.rows[0]) return null;
        }
        const result = await client.query(
            `INSERT INTO case_parties(case_id,client_id,party_name,party_type,advocate_name,address)
             VALUES($1,$2,$3,$4,$5,$6) RETURNING *`,
            [caseId, data.client_id || null, data.party_name, data.party_type, data.advocate_name || null, data.address || null]
        );
        await client.query("COMMIT");
        return result.rows[0];
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export async function listCaseParties(lawyerId, caseId) {
    const result = await pool.query(
        `SELECT cp.* FROM case_parties cp JOIN cases ca ON ca.id=cp.case_id
         WHERE ca.lawyer_id=$1 AND cp.case_id=$2 ORDER BY cp.id`,
        [lawyerId, caseId]
    );
    return result.rows;
}
