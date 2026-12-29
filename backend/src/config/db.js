
import "dotenv/config";
import pg from "pg";

const { Pool } = pg;
pg.types.setTypeParser(1082, value => value);

export const pool = new Pool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT),
    database: process.env.DB_NAME,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    max: 10,
    connectionTimeoutMillis: 5000
});

export async function connectDB() {
    const result = await pool.query(
        "SELECT current_database();"
    );

    console.log(
        "Connected database:",
        result.rows[0].current_database
    );

    console.log("PostgreSQL connected successfully");
}

export async function withTransaction(work) {
    const client = await pool.connect();
    try {
        await client.query("BEGIN");
        const result = await work(client);
        await client.query("COMMIT");
        return result;
    } catch (error) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
}

export default pool;
