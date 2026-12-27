import pool from "../../config/db.js";

export async function findLawyerByEmail(email) {
    const result = await pool.query(
        "SELECT * FROM lawyers WHERE lower(email) = lower($1)",
        [email]
    );
    return result.rows[0] || null;
}

export async function findLawyerById(id) {
    const result = await pool.query(
        `SELECT id, name, email, phone, created_at, updated_at
         FROM lawyers WHERE id = $1`,
        [id]
    );
    return result.rows[0] || null;
}

export async function createLawyer({ name, email, phone, passwordHash }) {
    const result = await pool.query(
        `INSERT INTO lawyers (name, email, phone, password_hash)
         VALUES ($1, $2, $3, $4)
         RETURNING id, name, email, phone, created_at, updated_at`,
        [name, email, phone || null, passwordHash]
    );
    return result.rows[0];
}