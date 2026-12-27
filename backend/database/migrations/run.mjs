import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pool from "../../src/config/db.js";

const migrationsDirectory = path.dirname(fileURLToPath(import.meta.url));
const files = (await fs.readdir(migrationsDirectory))
    .filter(file => /^00[2-9].*\.sql$/.test(file))
    .sort();

try {
    for (const file of files) {
        const sql = await fs.readFile(path.join(migrationsDirectory, file), "utf8");
        await pool.query(sql);
        console.log(`Applied ${file}`);
    }
} finally {
    await pool.end();
}
