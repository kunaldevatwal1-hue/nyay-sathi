import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pool from "../../src/config/db.js";

const migrationsDirectory = path.dirname(fileURLToPath(import.meta.url));
export async function runMigrations() {
    const files = (await fs.readdir(migrationsDirectory))
        .filter(file => /^\d{3}_.*\.sql$/.test(file))
        .sort();
    await pool.query("CREATE TABLE IF NOT EXISTS schema_migrations (filename TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())");
    const applied = await pool.query("SELECT filename FROM schema_migrations");
    const appliedFiles = new Set(applied.rows.map(row => row.filename));
    const lawyers = await pool.query("SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='lawyers') applied");
    if (lawyers.rows[0].applied && !appliedFiles.has("001_initial.sql")) {
        await pool.query("INSERT INTO schema_migrations(filename) VALUES('001_initial.sql') ON CONFLICT DO NOTHING");
        appliedFiles.add("001_initial.sql");
        console.log("Marked 001_initial.sql applied");
    }
    for (const file of files) {
        if (appliedFiles.has(file)) continue;
        const sql = await fs.readFile(path.join(migrationsDirectory, file), "utf8");
        const client = await pool.connect();
        try {
            await client.query("BEGIN");
            await client.query(sql);
            await client.query("INSERT INTO schema_migrations(filename) VALUES($1)", [file]);
            await client.query("COMMIT");
            console.log(`Applied ${file}`);
        } catch (error) {
            await client.query("ROLLBACK");
            throw error;
        } finally {
            client.release();
        }
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    try {
        await runMigrations();
    } finally {
        await pool.end();
    }
}
