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
const { runMigrations } = await import("./run.mjs");
try {
    await runMigrations();
} finally {
    await pool.end();
}
