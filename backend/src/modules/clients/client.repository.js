
import pool from "../../config/db.js";

export async function createClient(lawyerId, data) {
    const result = await pool.query(
        `INSERT INTO clients (lawyer_id, name, phone, village, district, address, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
        [lawyerId, data.name, data.phone, data.village, data.district, data.address, data.notes]
    );
    return result.rows[0];
}

export async function getClientById(lawyerId, id) {
    const result = await pool.query(
        "SELECT * FROM clients WHERE id = $1 AND lawyer_id = $2",
        [id, lawyerId]
    );
    return result.rows[0] || null;
}

export async function getAllClients(lawyerId, { search = "", limit = 10, offset = 0 } = {}) {
    const result = await pool.query(
        `SELECT * FROM clients
         WHERE lawyer_id = $1
           AND ($2 = '' OR name ILIKE '%' || $2 || '%' OR phone ILIKE '%' || $2 || '%' OR village ILIKE '%' || $2 || '%')
         ORDER BY id DESC LIMIT $3 OFFSET $4`,
        [lawyerId, search, limit, offset]
    );
    return result.rows;
}

export async function deleteClient(lawyerId, id) {
    const result = await pool.query(
        "DELETE FROM clients WHERE id = $1 AND lawyer_id = $2 RETURNING *",
        [id, lawyerId]
    );
    return result.rows[0] || null;
}

export async function updateClient(lawyerId, id, data) {
    const allowed = ["name", "phone", "village", "district", "address", "notes"];
    const fields = Object.keys(data).filter(key => allowed.includes(key));
    if (!fields.length) throw Object.assign(new Error("No fields to update"), { statusCode: 400 });
    const set = fields.map((field, index) => `${field} = $${index + 1}`).join(", ");
    const values = fields.map(field => data[field]);
    const result = await pool.query(
        `UPDATE clients SET ${set}, updated_at = NOW()
         WHERE id = $${values.length + 1} AND lawyer_id = $${values.length + 2} RETURNING *`,
        [...values, id, lawyerId]
    );
    return result.rows[0] || null;
}
