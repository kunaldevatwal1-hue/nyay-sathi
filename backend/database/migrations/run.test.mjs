import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";

const envPath = path.resolve(".env.test");
if (!fs.existsSync(envPath)) {
    throw new Error("backend/.env.test is required; copy .env.test.example and set local test credentials");
}

for (const [key, value] of Object.entries(dotenv.parse(fs.readFileSync(envPath)))) {
    process.env[key] = value;
}
if (process.env.DB_NAME !== "nyay_sathi_test") {
    throw new Error("Refusing test migration: DB_NAME must be nyay_sathi_test");
}

const { default: pool } = await import("../../src/config/db.js");
const migrationsDirectory = path.dirname(new URL(import.meta.url).pathname);
const tables = await pool.query(
    "SELECT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema='public' AND table_name='lawyers') applied"
);
const files = tables.rows[0].applied
    ? ["002_lawyer_and_client_foundation.sql", "003_phase2_domain.sql", "004_hearing_status.sql", "005_lawyer_relationship_integrity.sql"]
    : ["001_initial.sql", "002_lawyer_and_client_foundation.sql", "003_phase2_domain.sql", "004_hearing_status.sql", "005_lawyer_relationship_integrity.sql"];

try {
    for (const file of files) {
        await pool.query(fs.readFileSync(path.join(migrationsDirectory, file), "utf8"));
        console.log(`Applied ${file}`);
    }
} finally {
    await pool.end();
}
